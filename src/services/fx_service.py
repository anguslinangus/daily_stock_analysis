# -*- coding: utf-8 -*-
"""Shared FX quote service.

One place for currency conversion across portfolio, reports, screening and market
review. Rates come from the existing ``portfolio_fx_rates`` cache (direct pair first,
then the inverse pair), optionally refreshed online from yfinance at most once per
process for a given (pair, as-of date). Every quote carries an explicit status:
``fresh`` / ``stale`` / ``missing`` — a missing rate is never silently treated as 1:1.
"""

from __future__ import annotations

import logging
import threading
from dataclasses import dataclass
from datetime import date, timedelta
from typing import Any, Callable, Dict, Literal, Optional, Tuple

try:  # pragma: no cover - optional dependency in some environments
    import yfinance as yf
except Exception:  # pragma: no cover
    yf = None

logger = logging.getLogger(__name__)

FxStatus = Literal["fresh", "stale", "missing"]


@dataclass(frozen=True)
class FxQuote:
    from_currency: str
    to_currency: str
    rate: Optional[float]
    status: FxStatus
    rate_date: Optional[date] = None
    source: Optional[str] = None
    inverse: bool = False

    @property
    def pair(self) -> str:
        return f"{self.from_currency}/{self.to_currency}"


def fetch_rate_from_yfinance(
    *,
    from_currency: str,
    to_currency: str,
    as_of_date: date,
) -> Optional[float]:
    """Fetch latest available FX close rate (``{FROM}{TO}=X``) within 7 days of as_of."""
    if yf is None:
        return None
    symbol = f"{from_currency}{to_currency}=X"
    ticker = yf.Ticker(symbol)
    history = ticker.history(
        start=(as_of_date - timedelta(days=7)).isoformat(),
        end=(as_of_date + timedelta(days=1)).isoformat(),
        interval="1d",
        auto_adjust=False,
    )
    if history is None or history.empty or "Close" not in history:
        return None
    close = history["Close"].dropna()
    if close.empty:
        return None
    value = float(close.iloc[-1])
    if value <= 0:
        return None
    return value


# A cached rate older than this many days before ``as_of`` is reported as stale even
# when no online fetch is attempted (3 days covers a Friday close read on Monday).
MAX_RATE_AGE_DAYS = 3


class _FetchAttempt:
    """One online fetch per (FROM, TO, as_of); other threads wait for its outcome."""

    __slots__ = ("done", "ok")

    def __init__(self) -> None:
        self.done = threading.Event()
        self.ok = False


# (FROM, TO, as_of) → in-flight or finished online fetch in this process.
_FETCH_ATTEMPTS: Dict[Tuple[str, str, date], _FetchAttempt] = {}
_FETCH_LOCK = threading.Lock()
_FETCH_WAIT_SECONDS = 30.0


def reset_fetch_memo() -> None:
    """Forget online fetch attempts (tests)."""
    with _FETCH_LOCK:
        _FETCH_ATTEMPTS.clear()


def _norm(code: Optional[str]) -> str:
    return (code or "").strip().upper()


class FxService:
    """FX quotes from the ``portfolio_fx_rates`` cache with optional online refresh."""

    def __init__(
        self,
        repo: Any = None,
        fetcher: Optional[Callable[..., Optional[float]]] = None,
    ) -> None:
        if repo is None:
            from src.repositories.portfolio_repo import PortfolioRepository

            repo = PortfolioRepository()
        self.repo = repo
        self._fetcher = fetcher

    def _fetch(self, from_currency: str, to_currency: str, as_of: date) -> Optional[float]:
        fetcher = self._fetcher or fetch_rate_from_yfinance
        return fetcher(from_currency=from_currency, to_currency=to_currency, as_of_date=as_of)

    def _lookup(self, from_currency: str, to_currency: str, as_of: date) -> Optional[Tuple[float, Any, bool]]:
        """Best cached quote across the direct and inverse pairs.

        Prefers a non-stale row, then the later ``rate_date``, then the direct pair, so an
        expired direct quote never shadows a fresher inverse one (upstream #2775).
        """
        candidates = []
        direct = self.repo.get_latest_fx_rate(from_currency=from_currency, to_currency=to_currency, as_of=as_of)
        if direct is not None and float(direct.rate or 0.0) > 0:
            candidates.append(((direct, 1), float(direct.rate), False))
        inverse = self.repo.get_latest_fx_rate(from_currency=to_currency, to_currency=from_currency, as_of=as_of)
        if inverse is not None and float(inverse.rate or 0.0) > 0:
            candidates.append(((inverse, 0), 1.0 / float(inverse.rate), True))
        if not candidates:
            return None

        def _rank(item: Any) -> Tuple[bool, date, int]:
            (row, direct_bonus), _, _ = item
            row_date = getattr(row, "rate_date", None)
            return (
                not bool(getattr(row, "is_stale", False)),
                row_date if isinstance(row_date, date) else date.min,
                direct_bonus,
            )

        (row, _), rate, inverse_flag = max(candidates, key=_rank)
        return rate, row, inverse_flag

    def _try_online(self, from_currency: str, to_currency: str, as_of: date) -> bool:
        """Fetch once per process for (pair, as_of); concurrent callers wait for that fetch.

        Returns True when the fetch saved a rate, False when it failed (or timed out while
        waiting on another thread's fetch).
        """
        key = (from_currency, to_currency, as_of)
        with _FETCH_LOCK:
            attempt = _FETCH_ATTEMPTS.get(key)
            owner = attempt is None
            if owner:
                attempt = _FetchAttempt()
                _FETCH_ATTEMPTS[key] = attempt
        if not owner:
            if not attempt.done.wait(_FETCH_WAIT_SECONDS):
                return False
            return attempt.ok
        ok = False
        try:
            rate = self._fetch(from_currency, to_currency, as_of)
            if rate is not None and rate > 0:
                self.repo.save_fx_rate(
                    from_currency=from_currency,
                    to_currency=to_currency,
                    rate_date=as_of,
                    rate=float(rate),
                    source="yfinance",
                    is_stale=False,
                )
                ok = True
        except Exception as exc:  # network / provider errors never propagate
            logger.warning("FX online fetch failed for %s/%s on %s: %s", from_currency, to_currency, as_of, exc)
        finally:
            attempt.ok = ok
            attempt.done.set()
        return ok

    def get_quote(
        self,
        from_currency: str,
        to_currency: str,
        *,
        as_of: Optional[date] = None,
        allow_fetch: bool = False,
    ) -> FxQuote:
        src = _norm(from_currency)
        dst = _norm(to_currency)
        as_of_date = as_of or date.today()
        if src == dst:
            return FxQuote(src, dst, 1.0, "fresh", as_of_date, "identity")

        fetch_failed = False
        if allow_fetch:
            try:
                cached = self._lookup(src, dst, as_of_date)
            except Exception as exc:
                logger.warning("FX cache lookup failed for %s/%s: %s", src, dst, exc)
                cached = None
            has_today = cached is not None and getattr(cached[1], "rate_date", None) == as_of_date
            if not has_today:
                fetch_failed = self._try_online(src, dst, as_of_date) is False

        try:
            found = self._lookup(src, dst, as_of_date)
        except Exception as exc:
            logger.warning("FX cache lookup failed for %s/%s: %s", src, dst, exc)
            found = None
        if found is None:
            return FxQuote(src, dst, None, "missing")
        rate, row, inverse = found
        row_date = getattr(row, "rate_date", None)
        too_old = isinstance(row_date, date) and (as_of_date - row_date).days > MAX_RATE_AGE_DAYS
        stale = (
            bool(getattr(row, "is_stale", False))
            or too_old
            or (fetch_failed and row_date != as_of_date)
        )
        return FxQuote(
            src, dst, rate, "stale" if stale else "fresh", row_date, getattr(row, "source", None), inverse
        )

    def convert(
        self,
        amount: Optional[float],
        from_currency: str,
        to_currency: str,
        *,
        as_of: Optional[date] = None,
        allow_fetch: bool = False,
    ) -> Tuple[Optional[float], FxQuote]:
        quote = self.get_quote(from_currency, to_currency, as_of=as_of, allow_fetch=allow_fetch)
        if amount is None or quote.rate is None:
            return None, quote
        return float(amount) * quote.rate, quote
