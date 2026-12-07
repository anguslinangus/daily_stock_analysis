# -*- coding: utf-8 -*-
"""Pure currency helpers: market → native currency, native notation, compact amounts,
and "native（≈ base）" equivalents. No I/O; FX lookups live in ``src.services.fx_service``.
"""

from __future__ import annotations

from typing import Any, Optional

SUPPORTED_CURRENCIES = ("USD", "CNY", "HKD", "TWD", "JPY", "KRW")
DEFAULT_BASE_CURRENCY = "USD"

_MARKET_CURRENCY = {
    # Legacy: kept only so stored cn accounts and reports keep converting.
    "cn": "CNY",
    "hk": "HKD",
    "us": "USD",
    "jp": "JPY",
    "kr": "KRW",
    "tw": "TWD",
}

# Prefix symbols for non-Chinese CNY notation and every non-CNY currency.
_PREFIX_SYMBOL = {
    "USD": "$",
    "HKD": "HK$",
    "TWD": "NT$",
    "JPY": "JP¥",
    "KRW": "₩",
    "CNY": "¥",
}

# Chinese unit words used after 亿 / 万 in Chinese report amounts.
_ZH_AMOUNT_UNIT = {
    "CNY": "元",
    "HKD": "港元",
    "TWD": "新台币",
    "JPY": "日元",
    "KRW": "韩元",
}


def normalize_currency(value: Optional[str]) -> Optional[str]:
    """Upper-case a currency code; ``None`` for empty or unsupported values."""
    code = (value or "").strip().upper()
    return code if code in SUPPORTED_CURRENCIES else None


def resolve_base_currency(config: Any = None, *, default: Optional[str] = DEFAULT_BASE_CURRENCY) -> Optional[str]:
    """The configured BASE_CURRENCY, validated against ``SUPPORTED_CURRENCIES``.

    ``config`` defaults to ``get_config()``; a missing, non-string or unsupported value
    (or a config that cannot load) yields ``default``. Every base-currency consumer uses
    this one resolver.
    """
    if config is None:
        try:
            from src.config import get_config

            config = get_config()
        except Exception:  # pragma: no cover - config load failure keeps the default
            return default
    value = getattr(config, "base_currency", None)
    return normalize_currency(value if isinstance(value, str) else None) or default


def currency_for_market(market: Optional[str]) -> str:
    """Native currency of a market code (hk/us/jp/kr/tw, legacy cn → CNY); unknown → USD."""
    return _MARKET_CURRENCY.get((market or "").strip().lower(), DEFAULT_BASE_CURRENCY)


def currency_for_stock(code: Optional[str], quote_currency: Optional[str] = None) -> str:
    """Native currency of a stock: the quote currency when known, else from its market."""
    normalized = normalize_currency(quote_currency)
    if normalized:
        return normalized
    from src.market_context import detect_market
    from src.services.market_symbol_utils import is_mainland_a_share_code

    if is_mainland_a_share_code(code):
        # Legacy A-share records (stored reports) keep rendering in CNY.
        return currency_for_market("cn")
    return currency_for_market(detect_market(code))


def _is_english(language: Optional[str]) -> bool:
    return (language or "zh").strip().lower() in ("en", "ko")


def currency_symbol(currency: str) -> str:
    return _PREFIX_SYMBOL.get((currency or "").upper(), f"{(currency or '').upper()} ")


def _price_number(value: Any, decimals: Optional[int]) -> str:
    if isinstance(value, (int, float)) and not isinstance(value, bool) and decimals is not None:
        return f"{float(value):.{decimals}f}"
    return str(value)


def format_native_price(value: Any, currency: str, language: Optional[str] = "zh", *, decimals: Optional[int] = 2) -> str:
    """Price in its native notation.

    Chinese reports keep ``18.50 元`` for CNY; every other currency (and CNY in
    English/Korean) uses a prefix symbol: ``$185.20``, ``HK$320.40``, ``NT$612.00``,
    ``JP¥…``, ``₩…``, ``¥18.50``. Strings are inserted as-is; numbers use ``decimals``
    (``None`` keeps ``str(value)`` so existing raw-value output stays byte-identical).
    """
    code = (currency or "CNY").upper()
    number = _price_number(value, decimals)
    if code == "CNY" and not _is_english(language):
        return f"{number} 元"
    return f"{currency_symbol(code)}{number}"


_EN_UNITS = ((1.0, ""), (1e3, "K"), (1e6, "M"), (1e9, "B"), (1e12, "T"))
_ZH_UNITS = ((1.0, ""), (1e4, "万"), (1e8, "亿"))


def _scale(magnitude: float, units: tuple, decimals_for) -> tuple:
    """Pick the unit for ``magnitude`` and roll over when rounding reaches the next unit
    (999,950 → 1.0M, not 1000.0K; 9,999.996 元 → 1.00 万元)."""
    index = 0
    for i, (threshold, _unit) in enumerate(units):
        if magnitude >= threshold:
            index = i
    while True:
        threshold, unit = units[index]
        decimals = decimals_for(unit)
        text = f"{magnitude / threshold:.{decimals}f}"
        if index + 1 < len(units) and float(text) * threshold >= units[index + 1][0]:
            index += 1
            continue
        return text, unit


def format_money_compact(amount: Optional[float], currency: str, language: Optional[str] = "zh") -> str:
    """Compact money text for reports.

    - USD (any language): ``$12.3B`` / ``$950.0K`` / ``$1.5T``; below 1000 ``$512.30``;
      negatives put the sign before the symbol (``-$1.0K``).
    - Chinese, non-USD: ``1.23 亿元`` / ``3.40 亿港元`` / ``5.00 万元`` / ``512 元``.
    - English/Korean, non-USD: symbol + K/M/B/T with one decimal (``¥123.5M``).
    Rounding that reaches the next unit rolls over to it.
    """
    if amount is None:
        return "N/A"
    code = (currency or "CNY").upper()
    value = float(amount)
    sign = "-" if value < 0 else ""
    magnitude = abs(value)
    if code == "USD" or _is_english(language):
        text, unit = _scale(magnitude, _EN_UNITS, lambda u: 2 if not u else 1)
        return f"{sign}{currency_symbol(code)}{text}{unit}"
    word = _ZH_AMOUNT_UNIT.get(code, code)
    text, unit = _scale(magnitude, _ZH_UNITS, lambda u: 0 if not u else 2)
    return f"{sign}{text} {unit}{word}"


def format_with_equivalent(
    native_text: str,
    base_amount: Optional[float],
    quote: Any,
    base_currency: str,
    language: Optional[str] = "zh",
    *,
    compact: bool = False,
) -> str:
    """Append the base currency equivalent to an already formatted native value.

    ``quote`` is an ``FxQuote`` (or anything with ``status``). Forms:
    fresh ``native（≈ $2.56）``, stale ``native（≈ $2.56，汇率过期）``, missing
    ``native（无汇率）``; English/Korean use ``native (≈ $2.56)``, ``(≈ $2.56, stale FX)``,
    ``(FX unavailable)``. ``compact`` formats the equivalent with ``format_money_compact``.
    """
    english = _is_english(language)
    status = getattr(quote, "status", None) or "missing"
    if status == "missing" or base_amount is None:
        return f"{native_text} (FX unavailable)" if english else f"{native_text}（无汇率）"
    if compact:
        base_text = format_money_compact(base_amount, base_currency, language)
    else:
        base_text = format_native_price(base_amount, base_currency, language)
    if status == "stale":
        return f"{native_text} (≈ {base_text}, stale FX)" if english else f"{native_text}（≈ {base_text}，汇率过期）"
    return f"{native_text} (≈ {base_text})" if english else f"{native_text}（≈ {base_text}）"
