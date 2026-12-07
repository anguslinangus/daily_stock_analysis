# -*- coding: utf-8 -*-
"""Tests for the Miaoxiang (妙想 MX_API) supplementary data provider."""

from __future__ import annotations

from typing import Any, Dict, List

import pytest

from data_provider.base import DataFetchError, DataFetcherManager
from data_provider.miaoxiang_fetcher import (
    MiaoxiangFetcher,
    _parse_money_yuan,
    _parse_number,
    _parse_ratio,
)


def _make_table(head: List[str], indicators: Dict[str, List[str]], name_map: Dict[str, str]) -> Dict[str, Any]:
    table: Dict[str, Any] = {"headName": head}
    table.update(indicators)
    return {"table": table, "nameMap": name_map, "entityName": "test"}


def _make_response(tables: List[Dict[str, Any]]) -> Dict[str, Any]:
    return {
        "status": 0,
        "message": "",
        "data": {"data": {"searchDataResultDTO": {"dataTableDTOList": tables}}},
    }


class _FakeResponse:
    def __init__(self, payload: Dict[str, Any]):
        self._payload = payload
        self.status_code = 200

    def json(self) -> Dict[str, Any]:
        return self._payload

    def raise_for_status(self) -> None:
        return None


def _fetcher_with_response(monkeypatch, payload: Dict[str, Any]) -> MiaoxiangFetcher:
    fetcher = MiaoxiangFetcher(api_key="test-key", cache_ttl=0)

    def fake_post(url, headers=None, json=None, timeout=None):
        return _FakeResponse(payload)

    monkeypatch.setattr("data_provider.miaoxiang_fetcher.requests.post", fake_post)
    return fetcher


class TestParsers:
    def test_parse_number(self):
        assert _parse_number("13.91") == 13.91
        assert _parse_number("14.03元") == 14.03
        assert _parse_number("1,234.5") == 1234.5
        assert _parse_number("无数据") is None

    def test_parse_money_yuan(self):
        assert _parse_money_yuan("-93.64万元") == pytest.approx(-936400.0)
        assert _parse_money_yuan("1.2亿") == pytest.approx(1.2e8)
        assert _parse_money_yuan("-493.5万") == pytest.approx(-4935000.0)

    def test_parse_ratio(self):
        assert _parse_ratio("83.24%") == pytest.approx(0.8324)
        assert _parse_ratio("0.83") == pytest.approx(0.83)
        assert _parse_ratio(None) is None


class TestChipDistribution:

    def test_non_cn_codes_return_none(self, monkeypatch):
        fetcher = _fetcher_with_response(monkeypatch, _make_response([]))
        assert fetcher.get_chip_distribution("AAPL") is None
        assert fetcher.get_chip_distribution("00700") is None


class TestCapitalFlow:

    def test_empty_response_returns_not_supported(self, monkeypatch):
        fetcher = _fetcher_with_response(monkeypatch, _make_response([]))
        flow = fetcher.get_capital_flow("001205")
        assert flow["status"] == "not_supported"
        assert flow["stock_flow"] == {}


class TestDailyNotSupported:
    def test_daily_raises_quickly(self):
        fetcher = MiaoxiangFetcher(api_key="test-key")
        from data_provider.base import DataFetchError

        with pytest.raises(DataFetchError):
            fetcher._fetch_raw_data("001205", "2026-01-01", "2026-01-31")


class TestCapitalFlowBudgetContract:
    """资金流补充必须受剩余阶段预算硬约束（PR #2247 评审 blocker）。"""

    def _manager_with_slow_supplement(self, sleep_seconds: float):
        import threading
        import time as _time

        from data_provider.base import DataFetcherManager

        manager = DataFetcherManager.__new__(DataFetcherManager)
        manager._fetchers = []
        manager._fetchers_lock = threading.RLock()
        manager._fetchers_by_name = {}
        manager._fetcher_call_locks = {}
        manager._fetcher_call_locks_lock = manager._fetchers_lock
        manager._stock_name_cache = {}
        manager._stock_name_cache_lock = manager._fetchers_lock
        manager._priority_override_names = set()
        manager._fundamental_timeout_worker_limit = 8
        manager._fundamental_timeout_slots = __import__("threading").BoundedSemaphore(8)

        class _SlowSupplementFetcher:
            name = "SlowSupplementFetcher"
            priority = 90
            capital_flow_markets = {"cn"}
            calls = 0

            def get_capital_flow(self, stock_code):
                _SlowSupplementFetcher.calls += 1
                _time.sleep(sleep_seconds)
                return {"stock_flow": {"main_net_inflow": 1.0}, "source_chain": []}

        manager._fetchers = [_SlowSupplementFetcher()]
        return manager, _SlowSupplementFetcher


    def test_default_request_timeout_is_budget_friendly(self):
        """妙想请求默认超时必须与基本面阶段预算同量级（≤10s）。"""
        fetcher = MiaoxiangFetcher(api_key="test-key")
        assert fetcher.timeout <= 10


class TestPayloadContract:
    """MX query 响应契约:公开文档形态与实测形态都必须可用(评审 blocker)。"""

    PUBLIC_SHAPE = {
        "status": 0,
        "message": "",
        "data": {
            "dataTableDTOList": [
                {
                    "table": {"headName": ["2026-08-21"], "f1": ["13.91"], "f2": ["83.24%"]},
                    "nameMap": {"f1": "平均成本", "f2": "获利比例"},
                    "entityName": "测试股份",
                }
            ]
        },
    }

    LIVE_SHAPE = {
        "status": 0,
        "message": "",
        "data": {"data": {"searchDataResultDTO": {"dataTableDTOList": [
            {
                "table": {"headName": ["2026-08-21"], "f1": ["13.91"], "f2": ["83.24%"]},
                "nameMap": {"f1": "平均成本", "f2": "获利比例"},
                "entityName": "测试股份",
            }
        ]}}},
    }


class TestSupplementMarketDetection:
    """补充源探测必须按市场能力收窄:仅 Futu OpenD(港股)时不得削减 A 股主预算(评审 blocker)。"""

    @staticmethod
    def _bare_manager(fetchers):
        import threading

        manager = DataFetcherManager.__new__(DataFetcherManager)
        manager._fetchers = list(fetchers)
        manager._fetchers_lock = threading.RLock()
        manager._fetchers_by_name = {f.name: f for f in fetchers}
        manager._fetcher_call_locks = {}
        manager._fetcher_call_locks_lock = manager._fetchers_lock
        manager._stock_name_cache = {}
        manager._stock_name_cache_lock = manager._fetchers_lock
        manager._priority_override_names = set()
        manager._fundamental_timeout_worker_limit = 8
        manager._fundamental_timeout_slots = threading.BoundedSemaphore(8)
        return manager

    @staticmethod
    def _captured_budgets(manager, budgets):
        def fake_run_with_retry(task, timeout_seconds, task_name, *, quarantine_key=None):
            budgets.append((task_name, float(timeout_seconds)))
            return {"stock_flow": {}, "sector_rankings": {"top": [], "bottom": []},
                    "source_chain": [], "errors": [], "status": "not_supported"}, None, int(timeout_seconds * 1000)

        manager._run_with_retry = fake_run_with_retry
        return manager


    def test_supplement_loop_skips_non_market_fetchers(self):
        class _FutuLike:
            name = "FutuFetcher"
            priority = 10
            calls = 0

            def get_capital_flow(self, stock_code):
                _FutuLike.calls += 1
                return None

        payload = {"stock_flow": {}, "sector_rankings": {"top": [], "bottom": []},
                   "source_chain": [], "errors": []}
        manager = self._bare_manager([_FutuLike()])
        manager._supplement_capital_flow_from_fetchers("001205", payload, budget_seconds=5.0)
        assert _FutuLike.calls == 0  # 未声明 cn 能力,循环不调用


class TestFlowWindowCompletenessContract:
    """5日/10日窗口字段必须具备完整交易日数据才输出(评审 blocker OR-COR-mx-partial-window-sums-mislabelled)。"""

    @staticmethod
    def _fetcher_with_rows(monkeypatch, rows):
        series = {
            "table": {
                "headName": [f"2026-08-{20 - i:02d}(日)" for i in range(len(rows))],
                "f1": [f"{v}万" for v in rows],
            },
            "nameMap": {"f1": "主力净流入资金"},
            "entityName": "测试",
        }
        return _fetcher_with_response(monkeypatch, _make_response([series]))


class TestMarketGatingContract:
    """市场门禁必须使用仓库权威判定:所有非 A 股形态都不得触发妙想请求(评审 blocker OR-COR-mx-bare-hk-short-code-misrouted 及同类)。"""

    NON_CN_CODES = [
        "1810",            # 4位裸港股短码(stock_list_parser 归类为 HK)
        "0001",            # 4位裸港股短码
        "00700",           # 5位裸港股
        "00700.HK",        # 后缀形式
        "HK00700",         # 前缀形式
        "AAPL",            # 美股裸码
        "BRK.B",           # 美股带点
        "AAPL.US",         # 美股后缀
        "6758.T",          # 日股
    ]

    ETF_CODES = ["510300", "159915"]

    def test_chip_skips_all_non_cn_without_http(self, monkeypatch):
        calls = []
        import data_provider.miaoxiang_fetcher as mx_mod

        def spy_post(*a, **k):
            calls.append(a)
            raise AssertionError("非 A 股代码不得发起妙想请求")

        monkeypatch.setattr(mx_mod.requests, "post", spy_post)
        fetcher = mx_mod.MiaoxiangFetcher(api_key="test-key")
        for code in self.NON_CN_CODES + self.ETF_CODES:
            assert fetcher.get_chip_distribution(code) is None, code
        assert calls == []

    def test_capital_flow_skips_all_non_cn_without_http(self, monkeypatch):
        import data_provider.miaoxiang_fetcher as mx_mod

        monkeypatch.setattr(
            mx_mod.requests, "post",
            lambda *a, **k: (_ for _ in ()).throw(AssertionError("非 A 股代码不得发起妙想请求")),
        )
        fetcher = mx_mod.MiaoxiangFetcher(api_key="test-key")
        for code in self.NON_CN_CODES + self.ETF_CODES:
            flow = fetcher.get_capital_flow(code)
            assert flow["status"] == "not_supported" and flow["stock_flow"] == {}, code


class TestManagerLevelMarketGate:
    """manager 级:非 A 股(含 .US 后缀)不得进入 cn 补充循环(评审建议的 manager 级回归)。"""

    def test_bare_hk_short_code_returns_none_at_manager_level(self, monkeypatch):
        import threading

        import data_provider.miaoxiang_fetcher as mx_mod

        monkeypatch.setattr(
            mx_mod.requests, "post",
            lambda *a, **k: (_ for _ in ()).throw(AssertionError("港股短码不得触发妙想请求")),
        )
        manager = DataFetcherManager.__new__(DataFetcherManager)
        manager._fetchers = [mx_mod.MiaoxiangFetcher(api_key="test-key")]
        manager._fetchers_lock = threading.RLock()
        manager._fetchers_by_name = {"MiaoxiangFetcher": manager._fetchers[0]}
        manager._fetcher_call_locks = {}
        manager._fetcher_call_locks_lock = manager._fetchers_lock
        manager._stock_name_cache = {}
        manager._stock_name_cache_lock = manager._fetchers_lock
        manager._priority_override_names = set()
        # 港股短码走 manager 筹码链路:妙想被跳过,最终所有源失败返回 None
        assert manager.get_chip_distribution("1810") is None

    def test_us_suffix_never_enters_cn_supplement(self):
        import threading

        manager = DataFetcherManager.__new__(DataFetcherManager)
        manager._fetchers = [MiaoxiangFetcher(api_key="test-key")]
        manager._fetchers_lock = threading.RLock()
        manager._fetchers_by_name = {"MiaoxiangFetcher": manager._fetchers[0]}
        manager._fetcher_call_locks = {}
        manager._fetcher_call_locks_lock = manager._fetchers_lock
        manager._stock_name_cache = {}
        manager._stock_name_cache_lock = manager._fetchers_lock
        manager._priority_override_names = set()

        payload = {"stock_flow": {}, "sector_rankings": {"top": [], "bottom": []},
                   "source_chain": [], "errors": []}
        # 即使外层误判市场,补充循环也不得为美股后缀代码调用妙想
        manager._supplement_capital_flow_from_fetchers("AAPL.US", payload, budget_seconds=5.0)
        assert payload["stock_flow"] == {}


class TestUnifiedBudgetProbeGate:
    """外层预算探测必须与补充循环同口径:.US 请求不得被切走预算(评审 blocker OR-COR-mx-us-suffix-budget-probe-misclassified)。"""

    def test_us_suffix_short_circuits_to_not_supported(self):
        budgets = []
        manager = TestSupplementMarketDetection._bare_manager([MiaoxiangFetcher(api_key="test-key")])

        def fake_run_with_retry(task, timeout_seconds, task_name, *, quarantine_key=None):
            budgets.append((task_name, float(timeout_seconds)))
            return {"stock_flow": {}, "sector_rankings": {"top": [], "bottom": []},
                    "source_chain": [], "errors": [], "status": "not_supported"}, None, int(timeout_seconds * 1000)

        manager._run_with_retry = fake_run_with_retry
        block = manager.get_capital_flow_context("AAPL.US", budget_seconds=10.0)
        # .US 美股后缀:首层门禁直接 not_supported,不进入 CN 适配器,也不分配预算
        assert budgets == []
        assert block.get("status") == "not_supported"


class TestConfigSchemaContract:
    """system-config schema 回归:MX 设置项的字段类型与敏感属性(评审建议)。"""

    def test_mx_apikey_is_sensitive_password_field(self):
        from src.core.config_registry import get_field_definition

        field = get_field_definition("MX_APIKEY")
        assert field.get("data_type") == "string"
        assert field.get("ui_control") == "password"
        assert field.get("is_sensitive") is True
        assert field.get("category") == "data_source"

    def test_mx_priority_is_integer_field(self):
        from src.core.config_registry import get_field_definition

        field = get_field_definition("MX_PRIORITY")
        assert field.get("data_type") == "integer"
        assert field.get("is_sensitive") is False
        assert field.get("validation", {}).get("min") == 0


class TestCapitalFlowColumnSelection:

    @pytest.mark.parametrize("ratio", ["3.5%", "3.5％"])
    def test_percentage_is_not_a_money_value_even_under_amount_label(self, monkeypatch, ratio):
        table = _make_table(["2026-08-21"], {"f1": [ratio]}, {"f1": "主力净流入资金"})
        flow = _fetcher_with_response(monkeypatch, _make_response([table])).get_capital_flow("001205")
        assert flow["stock_flow"] == {}


    def test_ratio_only_table_does_not_become_currency(self, monkeypatch):
        table = _make_table(["2026-08-21"], {"f1": ["3.5%"]}, {"f1": "主力净流入占比"})
        flow = _fetcher_with_response(monkeypatch, _make_response([table])).get_capital_flow("001205")
        assert flow["status"] == "not_supported"
        assert flow["stock_flow"] == {}

    def test_missing_amount_never_falls_back_to_closing_price(self, monkeypatch):
        table = _make_table(["2026-08-21"], {"f1": ["13.91"], "f2": [None]},
                            {"f1": "收盘价", "f2": "主力净流入资金"})
        flow = _fetcher_with_response(monkeypatch, _make_response([table])).get_capital_flow("001205")
        assert flow["status"] == "not_supported"
        assert flow["stock_flow"] == {}

