# -*- coding: utf-8 -*-
"""Tests for src.utils.currency (pure currency helpers)."""

from datetime import date

import pytest

from src.services.fx_service import FxQuote
from src.utils.currency import (
    SUPPORTED_CURRENCIES,
    currency_for_market,
    currency_for_stock,
    format_money_compact,
    format_native_price,
    format_with_equivalent,
)


def test_supported_currencies():
    assert SUPPORTED_CURRENCIES == ("USD", "CNY", "HKD", "TWD", "JPY", "KRW")


@pytest.mark.parametrize(
    "market,expected",
    [("cn", "CNY"), ("hk", "HKD"), ("us", "USD"), ("jp", "JPY"), ("kr", "KRW"), ("tw", "TWD"), ("xx", "USD"), (None, "USD")],
)
def test_currency_for_market(market, expected):
    assert currency_for_market(market) == expected


@pytest.mark.parametrize(
    "code,quote_currency,expected",
    [("600519", None, "CNY"), ("AAPL", None, "USD"), ("hk00700", None, "HKD"), ("2330.TW", None, "TWD"), ("AAPL", "usd", "USD"), ("600519", "HKD", "HKD")],
)
def test_currency_for_stock(code, quote_currency, expected):
    assert currency_for_stock(code, quote_currency) == expected


@pytest.mark.parametrize(
    "value,currency,language,expected",
    [
        (1850.0, "CNY", "zh", "1850.00 元"),
        (185.2, "USD", "zh", "$185.20"),
        (320.4, "HKD", "zh", "HK$320.40"),
        (612, "TWD", "zh", "NT$612.00"),
        (18.5, "CNY", "en", "¥18.50"),
        ("XX", "USD", "zh", "$XX"),
    ],
)
def test_format_native_price(value, currency, language, expected):
    assert format_native_price(value, currency, language) == expected


def test_format_native_price_raw_value_keeps_text():
    assert format_native_price(1850.0, "CNY", "zh", decimals=None) == "1850.0 元"


@pytest.mark.parametrize(
    "amount,currency,language,expected",
    [
        (12_300_000_000, "USD", "zh", "$12.3B"),
        (950_000, "USD", "en", "$950.0K"),
        (1_500_000_000_000, "USD", "zh", "$1.5T"),
        (512.3, "USD", "en", "$512.30"),
        (123_000_000, "CNY", "zh", "1.23 亿元"),
        (340_000_000, "HKD", "zh", "3.40 亿港元"),
        (50_000, "CNY", "zh", "5.00 万元"),
        (512, "CNY", "zh", "512 元"),
        (123_456_789, "CNY", "en", "¥123.5M"),
    ],
)
def test_format_money_compact(amount, currency, language, expected):
    assert format_money_compact(amount, currency, language) == expected


def _quote(status, rate=0.1384):
    return FxQuote("CNY", "USD", rate if status != "missing" else None, status, date(2026, 11, 19))


@pytest.mark.parametrize(
    "status,language,expected",
    [
        ("fresh", "zh", "18.50元（≈ $2.56）"),
        ("stale", "zh", "18.50元（≈ $2.56，汇率过期）"),
        ("missing", "zh", "18.50元（无汇率）"),
        ("fresh", "en", "18.50元 (≈ $2.56)"),
        ("stale", "en", "18.50元 (≈ $2.56, stale FX)"),
        ("missing", "en", "18.50元 (FX unavailable)"),
    ],
)
def test_format_with_equivalent(status, language, expected):
    base = None if status == "missing" else 18.5 * 0.1384
    assert format_with_equivalent("18.50元", base, _quote(status), "USD", language) == expected


def test_format_with_equivalent_compact():
    quote = _quote("fresh", 0.1389)
    assert format_with_equivalent("12345 亿", 12345e8 * 0.1389, quote, "USD", "zh", compact=True) == "12345 亿（≈ $171.5B）"


@pytest.mark.parametrize(
    "amount,currency,language,expected",
    [
        (999_950, "USD", "en", "$1.0M"),
        (999_999_999, "USD", "zh", "$1.0B"),
        (999.996, "USD", "en", "$1.0K"),
        (999.94, "USD", "en", "$999.94"),
        (-1_000, "USD", "en", "-$1.0K"),
        (-512.3, "USD", "zh", "-$512.30"),
        (9_999.6, "CNY", "zh", "1.00 万元"),
        (99_999_999.6, "CNY", "zh", "1.00 亿元"),
        (-123_000_000, "CNY", "zh", "-1.23 亿元"),
        (999_950, "CNY", "en", "¥1.0M"),
    ],
)
def test_format_money_compact_rollover_and_sign(amount, currency, language, expected):
    assert format_money_compact(amount, currency, language) == expected
