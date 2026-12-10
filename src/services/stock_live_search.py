# -*- coding: utf-8 -*-
"""Live stock search fallback backed by ``yfinance.Search``.

The Web autocomplete reads a frozen static index (``stocks.index.json``), so
newly listed tickers are missing until the index is regenerated. This module
asks Yahoo's search endpoint instead and maps the quotes onto the same
canonical code shapes the index uses:

- US: bare ticker (``SPCX``; Yahoo class-share dashes become dots, ``BRK.B``)
- HK: ``00700.HK`` (5-digit base, display ``00700``)
- JP / KR / TW: Yahoo suffix form (``7203.T`` / ``005930.KS`` / ``2330.TW``)

Mainland A-shares (``.SS``/``.SZ``/``.BJ`` or bare 6-digit codes) are dropped,
as are futures, crypto, indices, mutual funds and other venues.

The call is bounded by a hard timeout and fails open: any provider error or
timeout yields an empty list, never an exception. Successful results are kept
in a small in-process TTL cache keyed by the normalised query.
"""

from __future__ import annotations

import logging
import threading
import time
from collections import OrderedDict
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FutureTimeoutError
from typing import Any, Callable, Optional

from data_provider.us_index_mapping import is_us_stock_code
from src.services.market_symbol_utils import (
    get_suffix_market,
    is_mainland_a_share_code,
    split_suffix_symbol,
)

logger = logging.getLogger(__name__)

LIVE_SEARCH_TIMEOUT_SECONDS = 3.0
LIVE_SEARCH_CACHE_TTL_SECONDS = 600.0
LIVE_SEARCH_CACHE_MAX_ENTRIES = 256
LIVE_SEARCH_MAX_QUERY_LENGTH = 64
LIVE_SEARCH_MAX_LIMIT = 10
LIVE_SEARCH_DEFAULT_LIMIT = 8
# Yahoo counts filtered quote types (futures, crypto, foreign listings) towards
# max_results, so ask for more than we return.
_PROVIDER_MAX_RESULTS = 15

# Yahoo exchange codes for US listings (Nasdaq tiers, NYSE, NYSE American,
# NYSE Arca, Cboe BZX, OTC markets). The static index also carries OTC tickers.
US_EXCHANGES = frozenset({
    "NMS", "NGM", "NCM", "NAS",
    "NYQ", "NYS",
    "ASE",
    "PCX",
    "BTS",
    "PNK", "OQB", "OQX", "OEM", "OBB",
})

_ASSET_TYPES = {"EQUITY": "stock", "ETF": "etf"}
_SUFFIX_MARKETS = {"jp": "JP", "kr": "KR", "tw": "TW"}

QuoteFetcher = Callable[[str, int], Any]

_cache: "OrderedDict[str, tuple[float, list[dict]]]" = OrderedDict()
_cache_lock = threading.Lock()
_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="stock-live-search")


def _now() -> float:
    return time.monotonic()


def normalize_search_query(query: Optional[str]) -> str:
    """Trim, collapse whitespace and casefold so cache keys are stable."""
    return " ".join((query or "").split()).casefold()


def map_yahoo_quote(quote: Any) -> Optional[dict]:
    """Map one Yahoo search quote onto the index row shape, or ``None``."""
    if not isinstance(quote, dict):
        return None
    asset_type = _ASSET_TYPES.get(str(quote.get("quoteType") or "").upper())
    if asset_type is None:
        return None
    symbol = str(quote.get("symbol") or "").strip().upper()
    if not symbol or is_mainland_a_share_code(symbol):
        return None
    exchange = str(quote.get("exchange") or "").strip().upper()

    market: Optional[str] = None
    canonical = display = symbol
    parts = split_suffix_symbol(symbol)
    if parts is not None and parts[1] == "HK":
        base = parts[0]
        if not (base.isdigit() and 1 <= len(base) <= 5):
            return None
        display = base.zfill(5)
        canonical = f"{display}.HK"
        market = "HK"
    elif parts is not None and get_suffix_market(symbol) in _SUFFIX_MARKETS:
        market = _SUFFIX_MARKETS[get_suffix_market(symbol)]
    elif exchange in US_EXCHANGES:
        candidate = symbol.replace("-", ".")
        if not is_us_stock_code(candidate):
            return None
        canonical = display = candidate
        market = "US"
    if market is None:
        return None

    name = str(quote.get("longname") or quote.get("shortname") or "").strip() or canonical
    return {
        "canonical_code": canonical,
        "display_code": display,
        "name": name,
        "market": market,
        "asset_type": asset_type,
        "exchange": exchange,
    }


def _fetch_yahoo_quotes(query: str, max_results: int) -> list:
    """Call ``yfinance.Search`` for quotes only (no news / lists / research)."""
    import yfinance as yf

    search = yf.Search(
        query,
        max_results=max_results,
        news_count=0,
        lists_count=0,
        include_cb=False,
        recommended=0,
        enable_fuzzy_query=False,
        timeout=LIVE_SEARCH_TIMEOUT_SECONDS,
        raise_errors=True,
    )
    return search.quotes


def _cache_get(key: str) -> Optional[list[dict]]:
    with _cache_lock:
        entry = _cache.get(key)
        if entry is None:
            return None
        expires_at, items = entry
        if _now() >= expires_at:
            _cache.pop(key, None)
            return None
        _cache.move_to_end(key)
        return items


def _cache_put(key: str, items: list[dict]) -> None:
    with _cache_lock:
        _cache[key] = (_now() + LIVE_SEARCH_CACHE_TTL_SECONDS, items)
        _cache.move_to_end(key)
        while len(_cache) > LIVE_SEARCH_CACHE_MAX_ENTRIES:
            _cache.popitem(last=False)


def clear_live_search_cache() -> None:
    with _cache_lock:
        _cache.clear()


def search_live_stocks(
    query: str,
    limit: int = LIVE_SEARCH_DEFAULT_LIMIT,
    *,
    fetcher: Optional[QuoteFetcher] = None,
) -> list[dict]:
    """Return up to ``limit`` supported listings for ``query``; never raises."""
    key = normalize_search_query(query)
    if not key:
        return []
    limit = max(1, min(int(limit), LIVE_SEARCH_MAX_LIMIT))

    cached = _cache_get(key)
    if cached is not None:
        return [dict(item) for item in cached[:limit]]

    fetch = fetcher or _fetch_yahoo_quotes
    try:
        future = _executor.submit(fetch, key, _PROVIDER_MAX_RESULTS)
        quotes = future.result(timeout=LIVE_SEARCH_TIMEOUT_SECONDS)
    except FutureTimeoutError:
        logger.warning("Live stock search timed out after %.1fs", LIVE_SEARCH_TIMEOUT_SECONDS)
        return []
    except Exception as exc:  # fail open: the index results still render
        logger.warning("Live stock search failed: %s", type(exc).__name__)
        return []
    if not isinstance(quotes, list):
        return []

    items: list[dict] = []
    seen: set[str] = set()
    for quote in quotes:
        mapped = map_yahoo_quote(quote)
        if mapped is None or mapped["canonical_code"] in seen:
            continue
        seen.add(mapped["canonical_code"])
        items.append(mapped)
        if len(items) >= LIVE_SEARCH_MAX_LIMIT:
            break

    _cache_put(key, items)
    return [dict(item) for item in items[:limit]]
