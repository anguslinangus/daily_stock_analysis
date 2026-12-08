# -*- coding: utf-8 -*-
"""Mainland A-share gate: classification, error shape, and entry points."""

from __future__ import annotations

import pytest

from data_provider.base import DataFetchError
from src.core.trading_calendar import get_market_for_stock
from src.services.market_symbol_utils import (
    UNSUPPORTED_MARKET_CN_ERROR_CODE,
    UnsupportedMarketError,
    ensure_not_mainland_a_share,
    is_hk_stock_code,
    is_mainland_a_share_code,
)


REJECTED_CODES = [
    "600519",
    "SH600519",
    "600519.SH",
    "000001.SZ",
    "688981",
    "830799.BJ",
    "920001",
    "006208",
    "sh600519",
    "SZ.000001",
    "600519.SS",
    "csi000300",
    "000300.CSI",
]

ACCEPTED_CODES = [
    ("AAPL", "us"),
    ("HK00700", "hk"),
    ("00700.HK", "hk"),
    ("2330.TW", "tw"),
    ("7203.T", "jp"),
    ("005930.KS", "kr"),
    # Prefix lookalikes that are real US tickers must not be caught.
    ("SHOP", "us"),
    ("BJ", "us"),
]


class TestClassification:
    @pytest.mark.parametrize("code", REJECTED_CODES)
    def test_a_share_forms_are_rejected(self, code):
        assert is_mainland_a_share_code(code) is True
        with pytest.raises(UnsupportedMarketError) as exc_info:
            ensure_not_mainland_a_share(code)
        assert exc_info.value.error_code == UNSUPPORTED_MARKET_CN_ERROR_CODE
        assert code.strip() in str(exc_info.value)

    @pytest.mark.parametrize("code,market", ACCEPTED_CODES)
    def test_supported_markets_are_accepted(self, code, market):
        assert is_mainland_a_share_code(code) is False
        ensure_not_mainland_a_share(code)
        assert get_market_for_stock(code) == market

    @pytest.mark.parametrize("code", ["", None, "   "])
    def test_empty_input_is_not_an_a_share_code(self, code):
        assert is_mainland_a_share_code(code) is False

    def test_error_is_data_fetch_error_subclass(self):
        assert issubclass(UnsupportedMarketError, DataFetchError)

    def test_taiwan_bare_code_message_suggests_tw_suffix(self):
        err = UnsupportedMarketError("006208")
        message = str(err)
        assert "006208.TW" in message
        assert ".TWO" in message
        assert err.market_hint == "cn"


class TestMovedHelpers:
    def test_hk_helper_reexported_from_data_provider(self):
        import data_provider

        assert data_provider.is_hk_stock_code is is_hk_stock_code
        assert data_provider.is_hk_stock_code("HK00700") is True
        assert data_provider.is_hk_stock_code("600519") is False


# ---------------------------------------------------------------------------
# 1.2: every write entry point applies the gate
# ---------------------------------------------------------------------------

from types import SimpleNamespace  # noqa: E402
from unittest.mock import MagicMock, patch  # noqa: E402


class TestDataFetcherManagerGate:
    @pytest.mark.parametrize("code", ["600519", "SH600519", "000001.SZ", "sh000016"])
    def test_daily_and_realtime_reject_before_any_fetcher(self, code):
        from data_provider.base import DataFetcherManager

        fetcher = MagicMock()
        fetcher.name = "SpyFetcher"
        fetcher.priority = 0
        manager = DataFetcherManager(fetchers=[fetcher])
        with patch.object(manager, "_get_fetchers_snapshot", wraps=manager._get_fetchers_snapshot) as snapshot:
            with pytest.raises(UnsupportedMarketError) as daily_exc:
                manager.get_daily_data(code)
            with pytest.raises(UnsupportedMarketError):
                manager.get_realtime_quote(code)
        assert daily_exc.value.error_code == "unsupported_market_cn"
        snapshot.assert_not_called()
        assert fetcher.method_calls == []


@pytest.fixture
def api_client(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient

    import src.auth as auth
    from api.app import create_app
    from src.config import Config
    from src.storage import DatabaseManager

    env_path = tmp_path / ".env"
    db_path = tmp_path / "a_share_gate.db"
    env_path.write_text(
        f"STOCK_LIST=AAPL\nADMIN_AUTH_ENABLED=false\nDATABASE_PATH={db_path}\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("ENV_FILE", str(env_path))
    monkeypatch.setenv("DATABASE_PATH", str(db_path))
    auth._auth_enabled = None
    Config.reset_instance()
    DatabaseManager.reset_instance()
    client = TestClient(create_app(static_dir=tmp_path / "empty-static"))
    yield client
    DatabaseManager.reset_instance()
    Config.reset_instance()
    auth._auth_enabled = None


def _assert_rejected(response, code):
    assert response.status_code == 400, response.text
    body = response.json()
    assert body["error_code"] == "unsupported_market_cn"
    assert body["error"] == "unsupported_market_cn"
    assert code in body["message"]


class TestApiGate:
    @pytest.mark.parametrize(
        "code",
        ["600519", "SH600519", "600519.SH", "000001.SZ", "688981", "830799.BJ", "920001"],
    )
    def test_analyze_rejects_a_share_and_queues_nothing(self, api_client, code):
        with patch("api.v1.endpoints.analysis._handle_async_analysis_batch") as batch, patch(
            "api.v1.endpoints.analysis._handle_sync_analysis"
        ) as sync:
            response = api_client.post("/api/v1/analysis/analyze", json={"stock_code": code, "async_mode": True})
        _assert_rejected(response, code)
        batch.assert_not_called()
        sync.assert_not_called()

    @pytest.mark.parametrize("code", ["sh000016", "SH000016", "csi000300", "000300.CSI", "sz399001"])
    def test_analyze_rejects_retired_mainland_index_codes(self, api_client, code):
        """Without the index registry, mainland index forms hit the same
        ``unsupported_market_cn`` gate as A-share stocks; nothing is queued."""
        with patch("api.v1.endpoints.analysis._handle_async_analysis_batch") as batch, patch(
            "api.v1.endpoints.analysis._handle_sync_analysis"
        ) as sync:
            response = api_client.post("/api/v1/analysis/analyze", json={"stock_code": code, "async_mode": True})
        _assert_rejected(response, code)
        batch.assert_not_called()
        sync.assert_not_called()

    def test_analyze_rejects_mixed_batch(self, api_client):
        with patch("api.v1.endpoints.analysis._handle_async_analysis_batch") as batch:
            response = api_client.post(
                "/api/v1/analysis/analyze",
                json={"stock_codes": ["AAPL", "600519"], "async_mode": True},
            )
        _assert_rejected(response, "600519")
        batch.assert_not_called()

    def test_analyze_rejects_name_resolving_to_a_share(self, api_client):
        with patch("api.v1.endpoints.analysis.resolve_name_to_code", return_value="600519"), patch(
            "api.v1.endpoints.analysis._handle_async_analysis_batch"
        ) as batch:
            response = api_client.post(
                "/api/v1/analysis/analyze", json={"stock_code": "贵州茅台", "async_mode": True}
            )
        _assert_rejected(response, "600519")
        batch.assert_not_called()

    def test_analyze_accepts_supported_markets(self, api_client):
        from fastapi.responses import JSONResponse

        with patch(
            "api.v1.endpoints.analysis._handle_async_analysis_batch",
            return_value=JSONResponse({"ok": True}, status_code=202),
        ) as batch:
            response = api_client.post(
                "/api/v1/analysis/analyze",
                json={"stock_codes": ["AAPL", "HK00700", "2330.TW"], "async_mode": True},
            )
        assert response.status_code == 202, response.text
        batch.assert_called_once()
        assert batch.call_args.args[0] == ["AAPL", "HK00700", "2330.TW"]

    def test_watchlist_add_rejects_a_share(self, api_client):
        _assert_rejected(api_client.post("/api/v1/stocks/watchlist/add", json={"stock_code": "600519"}), "600519")

    def test_alert_rule_create_rejects_a_share(self, api_client):
        response = api_client.post(
            "/api/v1/alerts/rules",
            json={"target_scope": "single_symbol", "target": "SH600519", "alert_type": "price_cross"},
        )
        _assert_rejected(response, "SH600519")

    def test_alert_rule_update_rejects_a_share(self, api_client):
        _assert_rejected(api_client.patch("/api/v1/alerts/rules/1", json={"target": "000001.SZ"}), "000001.SZ")

    def test_portfolio_trade_rejects_a_share(self, api_client):
        response = api_client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": 1,
                "symbol": "600519",
                "trade_date": "2026-12-01",
                "side": "buy",
                "quantity": 1,
                "price": 1,
            },
        )
        _assert_rejected(response, "600519")

    def test_portfolio_position_analysis_rejects_a_share(self, api_client):
        _assert_rejected(api_client.post("/api/v1/portfolio/positions/600519/analysis", json={}), "600519")

    def test_decision_signal_create_rejects_a_share(self, api_client):
        response = api_client.post(
            "/api/v1/decision-signals",
            json={
                "stock_code": "600519",
                "market": "hk",
                "source_type": "manual",
                "trigger_source": "manual",
                "action": "buy",
            },
        )
        _assert_rejected(response, "600519")

    def test_agent_chat_and_research_reject_a_share_stock_context(self, api_client):
        _assert_rejected(
            api_client.post("/api/v1/agent/chat", json={"message": "hi", "context": {"stock_code": "600519"}}),
            "600519",
        )
        _assert_rejected(
            api_client.post("/api/v1/agent/chat/stream", json={"message": "hi", "context": {"stock_code": "600519"}}),
            "600519",
        )
        _assert_rejected(
            api_client.post("/api/v1/agent/research", json={"question": "q", "stock_code": "600519"}),
            "600519",
        )


class TestCliGate:
    def test_stock_list_skips_a_share_with_one_warning(self, caplog):
        import main

        with caplog.at_level("WARNING"):
            codes, targets = main._drop_mainland_a_share_codes(["600519", "AAPL", "SZ000001"])
        assert codes == ["AAPL"]
        assert targets is None
        warnings = [r.getMessage() for r in caplog.records if "skipped_a_share_codes=" in r.getMessage()]
        assert warnings == [warnings[0]]
        assert "skipped_a_share_codes=600519,SZ000001" in warnings[0]

    def test_stock_list_keeps_targets_aligned(self):
        import main

        codes, targets = main._drop_mainland_a_share_codes(["600519", "AAPL"], ["t-cn", "t-us"])
        assert codes == ["AAPL"]
        assert targets == ["t-us"]

    def test_no_warning_without_a_share(self, caplog):
        import main

        with caplog.at_level("WARNING"):
            codes, _ = main._drop_mainland_a_share_codes(["AAPL", "HK00700"])
        assert codes == ["AAPL", "HK00700"]
        assert not [r for r in caplog.records if "skipped_a_share_codes" in r.getMessage()]

    def test_explicit_stocks_with_a_share_exit_1(self, caplog):
        import main

        args = SimpleNamespace(debug=False, stocks="600519,AAPL", portfolio=None, check_notify=False)
        config = SimpleNamespace(log_dir="unused")
        with patch("main.parse_arguments", return_value=args), patch(
            "main._setup_bootstrap_logging"
        ), patch("main.get_config", return_value=config), patch(
            "main._setup_runtime_logging"
        ), patch("main._startup_config_warnings", return_value=[]), patch(
            "main._skips_stock_entry", return_value=False
        ), patch(
            "main._classify_stock_list_tokens"
        ) as classify, patch("main.run_full_analysis") as run_full_analysis:
            with caplog.at_level("ERROR"):
                exit_code = main.main()
        assert exit_code == 1
        classify.assert_not_called()
        run_full_analysis.assert_not_called()
        messages = "\n".join(r.getMessage() for r in caplog.records)
        assert "unsupported_market_cn" in messages
        assert "600519" in messages


class TestBotGate:
    def _message(self, text):
        from bot.models import BotMessage, ChatType

        return BotMessage(
            platform="test",
            message_id="m1",
            user_id="u1",
            user_name="tester",
            chat_id="c1",
            chat_type=ChatType.PRIVATE,
            content=text,
        )

    def test_analyze_rejects_without_task(self):
        from bot.commands.analyze import AnalyzeCommand

        with patch("src.services.task_service.get_task_service") as get_service:
            response = AnalyzeCommand().execute(self._message("/analyze 600519"), ["600519"])
        get_service.assert_not_called()
        assert "600519" in response.text
        assert ".TW" in response.text

    def test_ask_validate_rejects(self):
        from bot.commands.ask import AskCommand

        error = AskCommand().validate_args(["600519"])
        assert error is not None and "600519" in error

    def test_research_rejects(self):
        from bot.commands.research import ResearchCommand

        with patch("bot.commands.research.get_config", return_value=SimpleNamespace(agent_mode=True)):
            response = ResearchCommand().execute(self._message("/research 600519"), ["600519"])
        assert "600519" in response.text
        assert "已不再支持" in response.text


# ---------------------------------------------------------------------------
# 1.3: market detection without a cn fallback
# ---------------------------------------------------------------------------


class TestMarketDetectionWithoutCn:
    @pytest.mark.parametrize("value", ["", None])
    def test_empty_input_has_no_market(self, value):
        from src.market_context import detect_market

        assert detect_market(value) is None
        assert get_market_for_stock(value) is None

    @pytest.mark.parametrize("code", ["600519", "000001", "830799", "006208"])
    def test_detection_helpers_never_return_cn(self, code):
        from data_provider.base import _market_tag
        from src.market_context import detect_market

        assert detect_market(code) is None
        assert _market_tag(code) is None
        assert get_market_for_stock(code) is None

    def test_prompt_and_review_defaults_fall_back_to_us(self):
        from src.core.market_profile import US_PROFILE, get_profile
        from src.core.market_strategy import US_BLUEPRINT, get_market_strategy_blueprint
        from src.market_context import get_market_guidelines, get_market_role

        assert get_profile("cn") is US_PROFILE
        assert get_profile("unknown") is US_PROFILE
        assert get_market_strategy_blueprint("cn") is US_BLUEPRINT
        assert get_market_role("", "en") == "US stock"
        assert get_market_role("600519", "zh") == "美股"
        assert "US stock" in get_market_guidelines(None, "en")
        assert "A 股**" not in get_market_guidelines("600519", "zh")


class TestPipelineGate:
    """StockAnalysisPipeline drops legacy A-share codes before any fetch/LLM work."""

    @staticmethod
    def _build_pipeline(stock_list=None):
        from src.core.pipeline import StockAnalysisPipeline

        pipeline = StockAnalysisPipeline.__new__(StockAnalysisPipeline)
        pipeline.max_workers = 1
        pipeline.fetcher_manager = MagicMock()
        pipeline.db = MagicMock()
        pipeline.process_single_stock = MagicMock(
            side_effect=lambda code, **_: SimpleNamespace(code=code, success=True)
        )
        pipeline._save_local_report = MagicMock()
        pipeline._send_notifications = MagicMock()
        pipeline.config = SimpleNamespace(
            stock_list=list(stock_list or []),
            refresh_stock_list=lambda: None,
            single_stock_notify=False,
            report_type="simple",
            analysis_delay=0,
        )
        return pipeline

    def test_run_drops_a_share_codes_with_one_warning(self, caplog):
        pipeline = self._build_pipeline()

        with caplog.at_level("WARNING"):
            results = pipeline.run(stock_codes=["600519", "AAPL"], send_notification=False)

        assert [r.code for r in results] == ["AAPL"]
        assert [c.args[0] for c in pipeline.process_single_stock.call_args_list] == ["AAPL"]
        pipeline.fetcher_manager.prefetch_stock_names.assert_called_once_with(["AAPL"], use_bulk=False)
        assert any("skipped_a_share_codes=600519" in r.getMessage() for r in caplog.records)

    def test_run_filters_config_stock_list(self):
        pipeline = self._build_pipeline(stock_list=["SH600519", "NVDA"])

        results = pipeline.run(send_notification=False)

        assert [r.code for r in results] == ["NVDA"]

    def test_run_with_only_a_share_codes_does_nothing(self):
        pipeline = self._build_pipeline()

        assert pipeline.run(stock_codes=["600519", "000001.SZ"], send_notification=True) == []
        pipeline.process_single_stock.assert_not_called()
        pipeline._send_notifications.assert_not_called()

    @staticmethod
    def _build_single_stock_pipeline():
        from src.core.pipeline import StockAnalysisPipeline

        pipeline = StockAnalysisPipeline.__new__(StockAnalysisPipeline)
        pipeline.fetcher_manager = MagicMock()
        pipeline.db = MagicMock()
        pipeline.db.has_today_data.return_value = False
        pipeline._resolve_resume_target_date = MagicMock(return_value=None)
        pipeline._emit_progress = MagicMock()
        pipeline.analyze_stock = MagicMock()
        return pipeline

    def test_process_single_stock_rejects_a_share_without_llm(self):
        pipeline = self._build_single_stock_pipeline()

        assert pipeline.process_single_stock("600519") is None
        pipeline.analyze_stock.assert_not_called()
        pipeline.fetcher_manager.get_daily_data.assert_not_called()

    def test_process_single_stock_stops_on_unsupported_market_from_fetch(self):
        from datetime import date as _date

        pipeline = self._build_single_stock_pipeline()
        pipeline._resolve_resume_target_date = MagicMock(return_value=_date(2026, 1, 2))
        pipeline.fetcher_manager.get_daily_data.side_effect = UnsupportedMarketError("XYZ")

        assert pipeline.process_single_stock("XYZ") is None
        pipeline.analyze_stock.assert_not_called()


class TestBotBatchGate:
    def test_batch_with_legacy_stock_list_analyses_only_supported_codes(self):
        import main
        from bot.commands.batch import BatchCommand
        from bot.models import BotMessage

        built = []

        def _factory(**_kwargs):
            pipeline = TestPipelineGate._build_pipeline()
            built.append(pipeline)
            return pipeline

        class _SyncThread:
            def __init__(self, target, args=(), daemon=None):
                self._target, self._args = target, args

            def start(self):
                self._target(*self._args)

        config = SimpleNamespace(
            stock_list=["600519", "AAPL"],
            refresh_stock_list=lambda: None,
        )
        message = MagicMock(spec=BotMessage)
        with patch("src.config.get_config", return_value=config), \
                patch("bot.commands.batch.threading", SimpleNamespace(Thread=_SyncThread)), \
                patch.object(main, "StockAnalysisPipeline", _factory, create=True):
            response = BatchCommand().execute(message, [])

        assert len(built) == 1
        pipeline = built[0]
        assert [c.args[0] for c in pipeline.process_single_stock.call_args_list] == ["AAPL"]
        sent_results = pipeline._send_notifications.call_args.args[0]
        assert [r.code for r in sent_results] == ["AAPL"]
        assert "600519" not in response.text
