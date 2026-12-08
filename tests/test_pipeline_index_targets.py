# -*- coding: utf-8 -*-
"""Story 1.5 — focused Pipeline/CLI analysis-target integration tests.

The mainland index registry (and its index capability matrix) was retired, so
only the stock/unsupported target cases remain:
- V2  Unsupported boundary (reject before provider calls, batch continues)
- V4  Market/date propagation for stock targets
- V7  Search semantics for stock targets
- V11 Stock results keep their own data-source attribution
"""

from __future__ import annotations

import unittest
from datetime import date
from unittest.mock import MagicMock, patch

from data_provider.base import DataFetcherManager
from src.analyzer import AnalysisResult
from src.config import Config
from src.core.pipeline import StockAnalysisPipeline
from src.enums import ReportType
from src.notification import NotificationService
from src.services.stock_list_parser import (
    AnalysisTarget,
    ParseStatus,
    parse_analysis_target,
)


def _stock_target(raw: str) -> AnalysisTarget:
    target = parse_analysis_target(raw)
    assert target.asset_type == ParseStatus.STOCK, f"{raw} should be stock"
    return target


def _analysis_result(
    code: str, name: str, data_sources: str | None
) -> AnalysisResult:
    result = AnalysisResult(
        code=code,
        name=name,
        sentiment_score=60,
        trend_prediction="震荡",
        operation_advice="观望",
        data_sources=data_sources or "",
    )
    if data_sources is None:
        setattr(result, "data_sources", None)
    return result


def _render_aggregate_report(
    result: AnalysisResult,
    report_type: ReportType = ReportType.SIMPLE,
) -> str:
    with patch(
        "src.notification.get_config",
        return_value=Config(stock_list=[], report_renderer_enabled=False),
    ):
        service = NotificationService()
        pipeline = StockAnalysisPipeline.__new__(StockAnalysisPipeline)
        pipeline.notifier = service
        return pipeline._generate_aggregate_report([result], report_type)


def _analysis_pipeline(
    code: str,
    name: str,
    *,
    enable_search: bool = False,
    realtime_name: str | None = None,
) -> StockAnalysisPipeline:
    pipeline = StockAnalysisPipeline.__new__(StockAnalysisPipeline)
    pipeline.fetcher_manager = MagicMock()
    pipeline.fetcher_manager.build_not_supported_fundamental_context.return_value = {
        "status": "not_supported",
        "coverage": {},
        "source_chain": [],
        "belong_boards": [],
    }
    pipeline.db = MagicMock()
    pipeline.config = MagicMock()
    pipeline.config.enable_realtime_quote = realtime_name is not None
    pipeline.config.agent_mode = False
    pipeline.config.agent_skills = []
    pipeline.config.report_language = "zh"
    pipeline.config.fundamental_stage_timeout_seconds = 5.0
    pipeline.config.market_review_enabled = False
    pipeline.config.daily_market_context_enabled = False
    pipeline.config.report_type = "simple"
    pipeline.search_service = MagicMock() if enable_search else None
    if pipeline.search_service is not None:
        pipeline.search_service.is_available = True
        pipeline.search_service.search_comprehensive_intel.return_value = {}
    pipeline.social_sentiment_service = None
    pipeline.trend_analyzer = MagicMock()
    pipeline.analyzer = MagicMock()
    pipeline.analysis_skills = None
    pipeline.query_source = "cli"
    pipeline.save_context_snapshot = False
    pipeline.progress_callback = None
    pipeline.portfolio_context = None
    pipeline.analysis_phase = "auto"
    pipeline._emit_progress = MagicMock()
    pipeline._load_daily_market_context = MagicMock(return_value=None)
    pipeline._build_market_structure_context = MagicMock(return_value=None)
    pipeline._load_persisted_intelligence_context = MagicMock(return_value=None)
    pipeline._get_analysis_context_with_market_fallback = MagicMock(
        return_value={"code": code, "stock_name": name}
    )
    pipeline._enhance_context = MagicMock(
        return_value={"code": code, "stock_name": name}
    )
    pipeline._build_analysis_context_pack_outputs = MagicMock(
        return_value=("", None)
    )
    pipeline._build_legacy_analysis_artifacts = MagicMock()
    pipeline._refresh_decision_action_for_final_result = MagicMock()
    pipeline._build_query_context = MagicMock(return_value={})
    pipeline._build_context_snapshot = MagicMock(return_value={})
    pipeline._extract_decision_signal_after_history_save = MagicMock()
    pipeline.db.save_analysis_history.return_value = 1
    pipeline.db.save_fundamental_snapshot = MagicMock()
    pipeline.db.get_data_range.return_value = []
    pipeline.db.get_analysis_context.return_value = None
    pipeline.analyzer.analyze.return_value = MagicMock(
        success=True,
        code=code,
        name=name,
        sentiment_score=60,
        operation_advice="观望",
        decision_type="hold",
        confidence_level="中",
        report_language="zh",
        dashboard={},
    )
    if realtime_name is not None:
        realtime_quote = MagicMock()
        realtime_quote.name = realtime_name
        realtime_quote.price = 3000.0
        realtime_quote.volume_ratio = 1.0
        realtime_quote.turnover_rate = 0.0
        realtime_quote.pe_ratio = None
        realtime_quote.pb_ratio = None
        realtime_quote.total_mv = None
        realtime_quote.circ_mv = None
        pipeline.fetcher_manager.get_realtime_quote.return_value = realtime_quote
    return pipeline


class PipelineIndexTargetsTestCase(unittest.TestCase):
    """V1 — CLI target construction produces expected type + canonical identity."""


    def test_v2_unregistered_csi_is_unsupported(self) -> None:
        target = parse_analysis_target("930956.CSI")
        self.assertEqual(target.asset_type, ParseStatus.UNSUPPORTED)
        self.assertIsNotNone(target.unsupported_reason)


class PipelineMarketDatePropagationTestCase(unittest.TestCase):
    """V4 — stock targets derive market/date semantics from the code."""

    def _pipeline(self) -> StockAnalysisPipeline:
        pipeline = StockAnalysisPipeline.__new__(StockAnalysisPipeline)
        pipeline.fetcher_manager = MagicMock()
        pipeline.db = MagicMock()
        return pipeline


    def test_v4_stock_still_uses_market_for_stock(self) -> None:
        with patch(
            "src.core.pipeline.get_effective_trading_date",
            return_value=date(2026, 8, 26),
        ), patch(
            "src.core.pipeline.get_market_for_stock", return_value="us"
        ) as mock_market:
            StockAnalysisPipeline._resolve_resume_target_date("NVDA")
        mock_market.assert_called_once_with("NVDA")


class PipelineDailySourceAttributionTestCase(unittest.TestCase):
    """V10 — persisted daily providers reach history and existing reports."""



    def test_v11_stock_result_does_not_gain_index_daily_attribution(self) -> None:
        pipeline = _analysis_pipeline("NVDA", "英伟达")
        pipeline._get_analysis_context_with_market_fallback.return_value = {
            "today": {"data_source": "AkshareFetcher"}
        }
        pipeline.analyzer.analyze.return_value = _analysis_result(
            "NVDA", "英伟达", "analysis:litellm"
        )

        result = pipeline.analyze_stock(
            "NVDA",
            ReportType.SIMPLE,
            "q-stock-daily-source",
            analysis_target=_stock_target("NVDA"),
        )

        self.assertIsNotNone(result)
        self.assertEqual(result.data_sources, "analysis:litellm")


class PipelineFundamentalQuoteReuseTestCase(unittest.TestCase):
    def test_pipeline_passes_quote_or_attempted_none_to_fundamentals(self) -> None:
        for outcome in ("success", "missing", "error", "disabled"):
            with self.subTest(outcome=outcome):
                pipeline = _analysis_pipeline("NVDA", "英伟达", realtime_name="英伟达")
                quote = pipeline.fetcher_manager.get_realtime_quote.return_value
                expected = quote if outcome == "success" else None
                if outcome == "missing":
                    pipeline.fetcher_manager.get_realtime_quote.return_value = None
                elif outcome == "error":
                    pipeline.fetcher_manager.get_realtime_quote.side_effect = RuntimeError("quote unavailable")
                elif outcome == "disabled":
                    pipeline.config.enable_realtime_quote = False
                result = pipeline.analyze_stock("NVDA", ReportType.SIMPLE, "quote-reuse")
                self.assertIsNotNone(result)
                pipeline.fetcher_manager.get_fundamental_context.assert_called_once_with(
                    "NVDA", realtime_quote=expected, budget_seconds=5.0,
                )
                self.assertEqual(
                    pipeline.fetcher_manager.get_realtime_quote.call_count,
                    0 if outcome == "disabled" else 1,
                )


class PipelineSearchSemanticsTestCase(unittest.TestCase):
    """V7 — stock search keeps the stock code as query subject."""


    def test_v7_stock_search_keeps_code(self) -> None:
        pipeline = _analysis_pipeline("NVDA", "英伟达", enable_search=True)

        pipeline.analyze_stock("NVDA", MagicMock(), "q1")

        call_kwargs = pipeline.search_service.search_comprehensive_intel.call_args.kwargs
        self.assertEqual(call_kwargs["stock_code"], "NVDA")

class PipelineBatchFailureIsolationTestCase(unittest.TestCase):
    """V2/V10 — unsupported targets rejected before provider calls; batch continues."""

    def test_v2_run_filters_unsupported_before_prefetch(self) -> None:
        pipeline = StockAnalysisPipeline.__new__(StockAnalysisPipeline)
        pipeline.config = MagicMock()
        pipeline.config.refresh_stock_list = MagicMock()
        pipeline.config.stock_list = []
        pipeline.config.single_stock_notify = False
        pipeline.config.report_type = "simple"
        pipeline.config.analysis_delay = 0
        pipeline.max_workers = 2
        pipeline.fetcher_manager = MagicMock()
        pipeline.db = MagicMock()
        pipeline._save_local_report = MagicMock()
        pipeline._send_notifications = MagicMock()
        pipeline._send_single_stock_notification = MagicMock()
        pipeline._resolve_resume_target_date = MagicMock(
            return_value=date(2026, 8, 26)
        )
        pipeline.process_single_stock = MagicMock(return_value=None)

        unsupported = parse_analysis_target("930956.CSI")
        supported = [
            _stock_target("NVDA"),
            _stock_target("MSFT"),
            _stock_target("AAPL"),
            _stock_target("TSLA"),
            _stock_target("hk00700"),
        ]
        codes = ["930956.CSI", *[target.canonical_id for target in supported]]
        targets = [unsupported, *supported]

        with patch.object(
            StockAnalysisPipeline, "process_single_stock", pipeline.process_single_stock
        ):
            results = pipeline.run(
                stock_codes=codes,
                analysis_targets=targets,
                send_notification=False,
                dry_run=False,
            )

        # The batch name prefetch proves the unsupported target was removed from
        # every provider request first (the A-share-only daily/realtime batch
        # prefetch hooks were removed with the mainland data sources).
        supported_codes = codes[1:]
        self.assertFalse(hasattr(DataFetcherManager, "prefetch_daily_klines"))
        self.assertFalse(hasattr(DataFetcherManager, "prefetch_realtime_quotes"))
        pipeline.fetcher_manager.prefetch_stock_names.assert_called_once_with(
            supported_codes, use_bulk=False
        )
        self.assertEqual(pipeline.process_single_stock.call_count, 5)
        submitted_codes = {
            call.args[0] for call in pipeline.process_single_stock.call_args_list
        }
        self.assertEqual(submitted_codes, set(supported_codes))
        self.assertEqual(results, [])



if __name__ == "__main__":
    unittest.main()
