# -*- coding: utf-8 -*-
"""Base currency equivalents for report-like outputs (reports, screening, key levels).

Everything here is presentation-time only: model output is never rewritten or stored
with equivalents.
"""

from __future__ import annotations

import logging
from datetime import date
from typing import Any, Dict, Optional

from src.services.fx_service import FxService

logger = logging.getLogger(__name__)


def get_base_currency() -> str:
    """Configured BASE_CURRENCY (CNY when unset, invalid or config is unavailable)."""
    from src.utils.currency import resolve_base_currency as _resolve

    return _resolve() or "CNY"


def build_currency_context(
    native_currency: str,
    *,
    as_of: Optional[date] = None,
    allow_fetch: bool = False,
    fx_service: Optional[FxService] = None,
    base_currency: Optional[str] = None,
) -> Dict[str, Any]:
    """Native → base rate context shared by screening results and report meta.

    Shape: ``{"native_currency", "base_currency", "rate", "fx_status", "rate_date"}``.
    Same currency → rate 1.0 / fresh; missing → rate None / missing.
    """
    native = (native_currency or "CNY").upper()
    base = (base_currency or get_base_currency()).upper()
    as_of_date = as_of or date.today()
    if native == base:
        return {
            "native_currency": native,
            "base_currency": base,
            "rate": 1.0,
            "fx_status": "fresh",
            "rate_date": as_of_date.isoformat(),
        }
    service = fx_service or FxService()
    quote = service.get_quote(native, base, as_of=as_of_date, allow_fetch=allow_fetch)
    return {
        "native_currency": native,
        "base_currency": base,
        "rate": quote.rate,
        "fx_status": quote.status,
        "rate_date": quote.rate_date.isoformat() if quote.rate_date else None,
    }


_EMPTY_SNIPER_TEXT = {"", "-", "—", "N/A", "None"}


def resolve_base_currency(config: Any = None) -> Optional[str]:
    """Supported base currency from a config object (None when unavailable/invalid,
    which turns report annotation off)."""
    from src.utils.currency import resolve_base_currency as _resolve

    return _resolve(config, default=None)


class SniperAnnotator:
    """Append base currency equivalents to cleaned sniper values of one stock.

    The FX quote is looked up lazily once per annotator (one stock / report), so a
    four-row sniper table costs at most one cache lookup and one online fetch.
    """

    def __init__(
        self,
        *,
        stock_code: Optional[str],
        report_language: Optional[str] = "zh",
        as_of: Optional[date] = None,
        quote_currency: Optional[str] = None,
        base_currency: Optional[str] = None,
        fx_service: Optional[FxService] = None,
    ) -> None:
        from src.utils.currency import currency_for_stock, normalize_currency

        self.native = currency_for_stock(stock_code, quote_currency)
        self.base = normalize_currency(base_currency) if isinstance(base_currency, str) else None
        self.report_language = report_language or "zh"
        self.as_of = as_of or date.today()
        self._fx_service = fx_service
        self._quote: Any = None

    @property
    def active(self) -> bool:
        return bool(self.base) and self.native != self.base

    def _get_quote(self) -> Any:
        if self._quote is None:
            try:
                service = self._fx_service or FxService()
                self._quote = service.get_quote(
                    self.native,
                    self.base,
                    as_of=self.as_of,
                    allow_fetch=self.as_of == date.today(),
                )
            except Exception as exc:
                logger.warning("FX quote for report equivalents failed (%s/%s): %s", self.native, self.base, exc)
                from src.services.fx_service import FxQuote

                self._quote = FxQuote(self.native, self.base or "", None, "missing")
        return self._quote

    def __call__(self, cleaned_value: Any) -> Any:
        if not self.active or not isinstance(cleaned_value, str):
            return cleaned_value
        text = cleaned_value.strip()
        if text in _EMPTY_SNIPER_TEXT:
            return cleaned_value
        from src.utils.currency import format_with_equivalent
        from src.utils.sniper_points import parse_sniper_value

        price = parse_sniper_value(text)
        if price is None:
            return cleaned_value
        quote = self._get_quote()
        base_amount = price * quote.rate if quote.rate is not None else None
        return format_with_equivalent(cleaned_value, base_amount, quote, self.base, self.report_language)


def annotate_sniper_value(
    value: Any,
    *,
    stock_code: Optional[str],
    report_language: Optional[str] = "zh",
    as_of: Optional[date] = None,
    quote_currency: Optional[str] = None,
    base_currency: Optional[str] = None,
    fx_service: Optional[FxService] = None,
) -> Any:
    """Append ``（≈ $2.56）`` (or stale / missing marker) to an already prefix-cleaned
    sniper value when the stock's native currency differs from the base currency.
    Unparseable values and same-currency stocks are returned unchanged."""
    return SniperAnnotator(
        stock_code=stock_code,
        report_language=report_language,
        as_of=as_of,
        quote_currency=quote_currency,
        base_currency=base_currency,
        fx_service=fx_service,
    )(value)


def _as_of_from_created_at(created_at: Any) -> date:
    """Report date from a datetime / date / ISO string; today when unknown."""
    from datetime import datetime

    if isinstance(created_at, datetime):
        return created_at.date()
    if isinstance(created_at, date):
        return created_at
    if isinstance(created_at, str) and created_at.strip():
        try:
            return datetime.fromisoformat(created_at.strip().replace("Z", "+00:00")).date()
        except ValueError:
            try:
                return date.fromisoformat(created_at.strip()[:10])
            except ValueError:
                pass
    return date.today()


def report_meta_currency_context(
    stock_code: Optional[str],
    *,
    created_at: Any = None,
    asset_type: Optional[str] = None,
    fx_service: Optional[FxService] = None,
) -> Optional[Dict[str, Any]]:
    """``ReportMeta.currency_context`` for one stock report (None on any failure).

    The report date is the as-of date; an online fetch is allowed only for today's
    reports. Index reports carry no money, so they get the identity context.
    """
    try:
        from src.utils.currency import currency_for_stock

        base = get_base_currency()
        native = base if asset_type == "index" else currency_for_stock(stock_code)
        as_of = _as_of_from_created_at(created_at)
        context = build_currency_context(
            native,
            as_of=as_of,
            allow_fetch=as_of == date.today(),
            fx_service=fx_service,
            base_currency=base,
        )
        rate = context.get("rate")
        if (
            context.get("fx_status") not in ("fresh", "stale", "missing")
            or (rate is not None and not isinstance(rate, (int, float)))
            or not isinstance(context.get("rate_date"), (str, type(None)))
        ):
            logger.warning("Report currency context malformed for %s; omitted", stock_code)
            return None
        return context
    except Exception as exc:
        logger.warning("Report currency context failed for %s: %s", stock_code, exc)
        return None
