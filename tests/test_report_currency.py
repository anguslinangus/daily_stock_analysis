# -*- coding: utf-8 -*-
"""Tests for src.services.report_currency (presentation-time base currency equivalents).

No network: FxService is always a fake or receives a fake repo / fetcher.
"""

from dataclasses import dataclass
from datetime import date
from types import SimpleNamespace
from unittest import mock

import pytest

from src.analyzer import AnalysisResult
from src.services import fx_service, report_currency
from src.services.fx_service import FxQuote, FxService
from src.services.history_service import HistoryService
from src.services.report_currency import annotate_sniper_value, build_currency_context

AS_OF = date(2026, 11, 19)


@pytest.fixture(autouse=True)
def _reset_memo():
    fx_service.reset_fetch_memo()
    yield
    fx_service.reset_fetch_memo()


@dataclass
class _Row:
    rate: float
    rate_date: date
    is_stale: bool = False
    source: str = "test"


class _Repo:
    def __init__(self, rows=None):
        self.rows = rows or {}

    def get_latest_fx_rate(self, *, from_currency, to_currency, as_of):
        return self.rows.get((from_currency, to_currency))

    def save_fx_rate(self, **_kwargs):
        raise AssertionError("must not save")


def _no_fetch(**_kwargs):
    raise AssertionError("must not fetch online")


class _FakeFx:
    """Stand-in for FxService returning a preset quote and counting calls."""

    def __init__(self, status, rate=None):
        self.status = status
        self.rate = rate
        self.calls = []

    def get_quote(self, from_currency, to_currency, *, as_of=None, allow_fetch=False):
        self.calls.append((from_currency, to_currency, as_of, allow_fetch))
        return FxQuote(from_currency, to_currency, self.rate, self.status, AS_OF)


# ---------------------------------------------------------------- build_currency_context


def test_context_same_currency_is_identity():
    ctx = build_currency_context("usd", as_of=AS_OF, base_currency="USD", fx_service=_FakeFx("missing"))
    assert ctx == {
        "native_currency": "USD",
        "base_currency": "USD",
        "rate": 1.0,
        "fx_status": "fresh",
        "rate_date": "2026-11-19",
    }


def test_context_fresh_rate_from_cache():
    service = FxService(repo=_Repo({("HKD", "USD"): _Row(0.1282, AS_OF)}), fetcher=_no_fetch)
    ctx = build_currency_context("HKD", as_of=AS_OF, base_currency="USD", fx_service=service)
    assert ctx["rate"] == pytest.approx(0.1282)
    assert ctx["fx_status"] == "fresh"
    assert ctx["rate_date"] == "2026-11-19"


def test_context_missing_rate():
    service = FxService(repo=_Repo(), fetcher=_no_fetch)
    ctx = build_currency_context("HKD", as_of=AS_OF, base_currency="USD", fx_service=service)
    assert ctx["rate"] is None
    assert ctx["fx_status"] == "missing"
    assert ctx["rate_date"] is None


# ---------------------------------------------------------------- annotate_sniper_value


@pytest.mark.parametrize(
    "code,raw,status,rate,expected",
    [
        ("hk00700", "HK$320.40（在MA5附近）", "fresh", 0.1282, "HK$320.40（在MA5附近）（≈ $41.08）"),
        ("hk00700", "HK$320.40", "stale", 0.1282, "HK$320.40（≈ $41.08，汇率过期）"),
        ("hk00700", "HK$320.40", "missing", None, "HK$320.40（无汇率）"),
        ("AAPL", "$185.20", "fresh", 1.0, "$185.20"),
        ("hk00700", "N/A", "fresh", 0.1282, "N/A"),
    ],
)
def test_sniper_rendering_table(code, raw, status, rate, expected):
    fake = _FakeFx(status, rate)
    out = annotate_sniper_value(
        raw, stock_code=code, report_language="zh", as_of=AS_OF, base_currency="USD", fx_service=fake
    )
    assert out == expected
    if code == "AAPL" or raw == "N/A":
        assert fake.calls == []


def test_english_forms():
    fake = _FakeFx("stale", 0.1282)
    out = annotate_sniper_value(
        "320.40", stock_code="hk00700", report_language="en", as_of=AS_OF, base_currency="USD", fx_service=fake
    )
    assert out == "320.40 (≈ $41.08, stale FX)"


def test_online_fetch_only_for_today():
    fake = _FakeFx("fresh", 0.1282)
    annotate_sniper_value("HK$320.40", stock_code="hk00700", as_of=AS_OF, base_currency="USD", fx_service=fake)
    annotate_sniper_value("HK$320.40", stock_code="hk00700", as_of=date.today(), base_currency="USD", fx_service=fake)
    assert [call[3] for call in fake.calls] == [AS_OF == date.today(), True]


def test_default_usd_base_leaves_us_report_unchanged():
    fake = _FakeFx("fresh", 1.0)
    out = annotate_sniper_value("$185.20（在MA5附近）", stock_code="AAPL", base_currency="USD", fx_service=fake)
    assert out == "$185.20（在MA5附近）"
    assert fake.calls == []


def test_invalid_base_currency_is_noop():
    out = annotate_sniper_value("HK$320.40", stock_code="hk00700", base_currency=mock.MagicMock())
    assert out == "HK$320.40"


def test_fx_error_degrades_to_missing():
    class _Boom:
        def get_quote(self, *args, **kwargs):
            raise RuntimeError("db down")

    out = annotate_sniper_value("HK$320.40", stock_code="hk00700", as_of=AS_OF, base_currency="USD", fx_service=_Boom())
    assert out == "HK$320.40（无汇率）"


# ---------------------------------------------------------------- history full-report markdown


def test_history_markdown_appends_usd_equivalent():
    result = AnalysisResult(
        code="hk00700",
        name="腾讯控股",
        sentiment_score=60,
        trend_prediction="震荡",
        operation_advice="持有",
        dashboard={"battle_plan": {"sniper_points": {"ideal_buy": "理想买入点：HK$320.40（在MA5附近）", "stop_loss": "N/A"}}},
    )
    record = SimpleNamespace(created_at=None)
    usd_config = SimpleNamespace(base_currency="USD")
    with mock.patch("src.services.history_service.get_config", return_value=usd_config), mock.patch.object(
        report_currency, "FxService", lambda *a, **k: _FakeFx("fresh", 0.1282)
    ):
        markdown = HistoryService.__new__(HistoryService)._generate_single_stock_markdown(result, record)
    assert "HK$320.40（在MA5附近）（≈ $41.08）" in markdown


def test_history_markdown_default_base_unchanged():
    result = AnalysisResult(
        code="AAPL",
        name="Apple",
        sentiment_score=60,
        trend_prediction="震荡",
        operation_advice="持有",
        dashboard={"battle_plan": {"sniper_points": {"ideal_buy": "理想买入点：$185.20（在MA5附近）"}}},
    )
    with mock.patch(
        "src.services.history_service.get_config", return_value=SimpleNamespace(base_currency="USD")
    ), mock.patch.object(report_currency, "FxService", side_effect=AssertionError("no FX")):
        markdown = HistoryService.__new__(HistoryService)._generate_single_stock_markdown(
            result, SimpleNamespace(created_at=None)
        )
    assert "| 理想买入点：$185.20（在MA5附近） |" in markdown
    assert "≈" not in markdown
