# -*- coding: utf-8 -*-
"""Shared market-symbol helpers for suffix-only offshore markets.

Keep this module dependency-light so it can be used by data providers, market
context, trading calendars, stock-index loading, and API input normalization
without introducing import cycles.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional


@dataclass(frozen=True)
class SuffixMarketSpec:
    """A suffix-only Yahoo Finance market rule.

    ``digit_lengths`` accepts pure-numeric bases. ``alphanumeric`` additionally
    accepts any alphanumeric base of those lengths (ASX codes are pure letters).
    ``alnum_lengths`` accepts alphanumeric bases that contain at least one digit
    (e.g. Tokyo ``130A``); pure-letter bases are never accepted there, so US
    class shares such as ``ABCD.T`` stay out of the JP rule.
    """

    market: str
    suffixes: tuple[str, ...]
    digit_lengths: tuple[int, ...]
    alphanumeric: bool = False
    alnum_lengths: tuple[int, ...] = ()


_SUFFIX_MARKET_SPECS: tuple[SuffixMarketSpec, ...] = (
    SuffixMarketSpec("jp", ("T",), (4, 5), alnum_lengths=(4, 5)),
    SuffixMarketSpec("kr", ("KS", "KQ"), (6,)),
    # Taiwan support mirrors the same suffix-only pattern; keep it here so the
    # shared helpers stay complete for all yfinance-only offshore markets.
    SuffixMarketSpec("tw", ("TW", "TWO"), (4, 5, 6)),
)

_MARKET_TO_SPEC = {spec.market: spec for spec in _SUFFIX_MARKET_SPECS}
_SUFFIX_TO_SPEC = {
    suffix: spec
    for spec in _SUFFIX_MARKET_SPECS
    for suffix in spec.suffixes
}


def split_suffix_symbol(stock_code: str) -> tuple[str, str] | None:
    """Return ``(base, suffix)`` for dotted symbols, upper-cased and stripped."""

    code = (stock_code or "").strip().upper()
    if "." not in code:
        return None
    base, suffix = code.rsplit(".", 1)
    if not base or not suffix:
        return None
    return base, suffix


def base_matches_suffix_spec(base: str, spec: SuffixMarketSpec) -> bool:
    """Return whether a symbol base matches one suffix-market spec.

    Pure-numeric bases are governed by ``digit_lengths``. ``alphanumeric``
    markets accept any alphanumeric base of those lengths (ASX codes are pure
    letters). ``alnum_lengths`` accepts alphanumeric bases that contain at least
    one digit (Tokyo ``130A``) — excluding pure-letter bases so US class shares
    such as ``ABCD.T`` stay out of the JP rule.
    """
    if not base.isascii() or not base.isalnum():
        return False
    if base.isdigit():
        return len(base) in spec.digit_lengths
    if spec.alphanumeric:
        return len(base) in spec.digit_lengths
    if spec.alnum_lengths and len(base) in spec.alnum_lengths:
        return any(ch.isdigit() for ch in base)
    return False


def get_suffix_market(stock_code: str) -> Optional[str]:
    """Return jp/kr/tw for supported suffix-only Yahoo symbols, else None."""

    parts = split_suffix_symbol(stock_code)
    if parts is None:
        return None
    base, suffix = parts
    spec = _SUFFIX_TO_SPEC.get(suffix)
    if spec is None:
        return None
    if not base_matches_suffix_spec(base, spec):
        return None
    return spec.market


def is_suffix_market_symbol(stock_code: str, market: Optional[str] = None) -> bool:
    """Return whether a stock code is a supported suffix-only Yahoo symbol."""

    detected = get_suffix_market(stock_code)
    if market is None:
        return detected is not None
    return detected == (market or "").strip().lower()


def is_jp_suffix_symbol(stock_code: str) -> bool:
    return is_suffix_market_symbol(stock_code, "jp")


def is_kr_suffix_symbol(stock_code: str) -> bool:
    return is_suffix_market_symbol(stock_code, "kr")


def is_tw_suffix_symbol(stock_code: str) -> bool:
    return is_suffix_market_symbol(stock_code, "tw")


def normalize_suffix_market_symbol(stock_code: str) -> Optional[str]:
    """Normalize supported suffix-only symbols to upper-case Yahoo form."""

    parts = split_suffix_symbol(stock_code)
    if parts is None:
        return None
    base, suffix = parts
    if get_suffix_market(f"{base}.{suffix}") is None:
        return None
    return f"{base}.{suffix}"


def suffix_base_lookup_allowed(canonical_code: str) -> bool:
    """Return True when a suffix-market code may be resolved from its bare base.

    JP/KR intentionally allow stock-index-backed bare-code lookup to support the
    existing MVP behavior. TW remains strict suffix-only for now because its
    follow-up index work is not part of this issue.
    """

    return get_suffix_market(canonical_code) in {"jp", "kr"}


def market_suffixes(market: str) -> tuple[str, ...]:
    spec = _MARKET_TO_SPEC.get((market or "").strip().lower())
    return spec.suffixes if spec else ()


# ---------------------------------------------------------------------------
# Shared market-code helpers (moved from data_provider.akshare_fetcher so the
# routing layer no longer depends on an A-share data source module).
# ---------------------------------------------------------------------------


def is_hk_stock_code(stock_code: str) -> bool:
    """Return whether a stock code is a Hong Kong stock.

    Accepted forms: ``HK00700`` / ``hk1810`` (prefix + 1-5 digits),
    ``00700.HK`` (suffix), or a bare 4-5 digit code. The bare-digit range
    matches ``data_provider.base._is_hk_market`` and the YFinance / Longbridge
    converters so routing and fetchers agree.
    """
    code = (stock_code or "").strip().lower()
    if code.endswith(".hk"):
        numeric_part = code[:-3]
        return numeric_part.isdigit() and 1 <= len(numeric_part) <= 5
    if code.startswith("hk"):
        numeric_part = code[2:]
        return numeric_part.isdigit() and 1 <= len(numeric_part) <= 5
    return code.isdigit() and 4 <= len(code) <= 5


def _is_us_code(stock_code: str) -> bool:
    """Return whether a code is a US stock symbol (US indices excluded)."""
    # Imported lazily: data_provider/__init__ imports data_provider.base, which
    # imports this module, so a top-level import would create a cycle.
    from data_provider.us_index_mapping import is_us_stock_code

    return is_us_stock_code(stock_code)


# ---------------------------------------------------------------------------
# Mainland China A-share gate
# ---------------------------------------------------------------------------

UNSUPPORTED_MARKET_CN_ERROR_CODE = "unsupported_market_cn"

_A_SHARE_PREFIXES = ("SH", "SZ", "SS", "BJ")
_A_SHARE_SUFFIXES = ("SH", "SZ", "SS", "BJ")


class DataFetchError(Exception):
    """数据获取异常基类（``data_provider.base`` re-exports this class）."""


class UnsupportedMarketError(DataFetchError):
    """Raised when a code belongs to a market this system no longer supports."""

    def __init__(self, code: str, market_hint: str = "cn"):
        self.code = (code or "").strip()
        self.market_hint = market_hint
        self.error_code = UNSUPPORTED_MARKET_CN_ERROR_CODE
        super().__init__(mainland_a_share_rejection_message(self.code))


def is_mainland_a_share_code(stock_code: Optional[str]) -> bool:
    """Return whether a code is a mainland China (SH/SZ/BJ) A-share code.

    Matches ``SH``/``SZ``/``SS``/``BJ`` prefixes (optionally dotted) followed by
    six digits, six-digit bases with an ``.SH``/``.SZ``/``.SS``/``.BJ`` suffix,
    ``CSI`` index codes (``csi000300`` / ``000300.CSI``), and bare six-digit
    codes. Taiwan codes must carry ``.TW``/``.TWO`` and Korea codes
    ``.KS``/``.KQ``, so those suffixed forms are never matched.
    """
    code = (stock_code or "").strip().upper()
    if not code:
        return False
    if code.isdigit():
        return len(code) == 6
    for prefix in _A_SHARE_PREFIXES:
        if code.startswith(prefix):
            rest = code[len(prefix):]
            if rest.startswith("."):
                rest = rest[1:]
            if rest.isdigit() and len(rest) == 6:
                return True
    if code.startswith("CSI") and code[3:].isdigit() and len(code[3:]) == 6:
        return True
    parts = split_suffix_symbol(code)
    if parts is not None:
        base, suffix = parts
        if suffix in _A_SHARE_SUFFIXES + ("CSI",) and base.isdigit() and len(base) == 6:
            return True
    return False


def mainland_a_share_rejection_message(code: str) -> str:
    """Bilingual rejection message; bare digits get a ``.TW`` example."""
    text = (code or "").strip()
    tw_hint = f"，例如 {text}.TW" if text.isdigit() else ""
    tw_hint_en = f", e.g. {text}.TW" if text.isdigit() else ""
    return (
        f"已不再支持陆股（沪深京）代码：{text}。台股请加 .TW 或 .TWO 后缀{tw_hint}。"
        f" Mainland China A-share codes are no longer supported: {text}."
        f" For Taiwan stocks add the .TW or .TWO suffix{tw_hint_en}."
    )


def ensure_not_mainland_a_share(stock_code: Optional[str]) -> None:
    """Raise :class:`UnsupportedMarketError` for mainland A-share codes."""
    if is_mainland_a_share_code(stock_code):
        raise UnsupportedMarketError(stock_code or "")
