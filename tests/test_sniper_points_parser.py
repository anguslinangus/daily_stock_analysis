# -*- coding: utf-8 -*-
"""Sniper price parsing for prefix currency notations (usd-base-currency)."""

import pytest

from src.utils.sniper_points import parse_sniper_value


@pytest.mark.parametrize(
    "value,expected",
    [
        ("理想买入点：$185.20（在MA5附近）", 185.20),
        ("HK$320.40", 320.40),
        ("止损位：NT$598（跌破MA20）", 598),
        ("₩71,500", 71500),
        ("理想买入点：18.50元（在MA5附近）", 18.50),
        ("JP¥3,250（前高）", 3250),
        ("HK$320.40（MA5附近）", 320.40),
        ("$185.20 (near MA5)", 185.20),
    ],
)
def test_prefix_notations(value, expected):
    assert parse_sniper_value(value) == pytest.approx(expected)


@pytest.mark.parametrize("value", [None, "", "N/A", "-", "—"])
def test_empty_values(value):
    assert parse_sniper_value(value) is None
