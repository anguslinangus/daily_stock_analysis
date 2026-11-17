# -*- coding: utf-8 -*-
"""Tests for the zh-TW (Taiwan Traditional) report output variant."""

from __future__ import annotations

import json
import logging
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

try:
    import litellm  # noqa: F401
except ModuleNotFoundError:
    from tests.litellm_stub import ensure_litellm_stub

    ensure_litellm_stub()

from src import report_language as rl
from src.analyzer import AnalysisResult, GeminiAnalyzer
from src.report_language import (
    get_report_script,
    get_signal_level,
    infer_decision_type_from_advice,
    is_supported_report_language_value,
    localize_confidence_level,
    localize_operation_advice,
    localize_trend_prediction,
    normalize_report_language,
    normalize_report_locale,
    to_report_script,
)
from src.report_language_zh_tw import ZH_TW_TERM_OVERRIDES

_ZH_TW_VALUES = ("zh-TW", "zh_tw", "ZH-TW", "zh-hant", "zh_hant", "Zh-Hant", "tw", "TW", " zh-tw ")


class ZhTwLanguageNormalizationTestCase(unittest.TestCase):
    def test_aliases_normalize_to_zh(self) -> None:
        for value in _ZH_TW_VALUES:
            with self.subTest(value=value):
                self.assertEqual(normalize_report_language(value), "zh")
                self.assertTrue(is_supported_report_language_value(value))
                self.assertEqual(normalize_report_locale(value), "zh-TW")

    def test_report_script(self) -> None:
        for value in _ZH_TW_VALUES:
            with self.subTest(value=value):
                self.assertEqual(get_report_script(value), "hant-tw")
        for value in ("zh", "zh-CN", "zh-hans", "en", "ko", "", None, "fr", 123):
            with self.subTest(value=value):
                self.assertEqual(get_report_script(value), "hans")

    def test_normalize_report_locale_keeps_other_languages(self) -> None:
        self.assertEqual(normalize_report_locale("zh"), "zh")
        self.assertEqual(normalize_report_locale("en-US"), "en")
        self.assertEqual(normalize_report_locale("ko"), "ko")
        self.assertEqual(normalize_report_locale(None, default=""), "")


class ZhTwConfigTestCase(unittest.TestCase):
    def test_config_keeps_zh_language_and_zh_tw_locale(self) -> None:
        from src.config import Config

        for raw, language, locale in (
            ("zh-TW", "zh", "zh-TW"),
            ("tw", "zh", "zh-TW"),
            ("zh", "zh", "zh"),
            ("en", "en", "en"),
            ("ko", "ko", "ko"),
        ):
            with self.subTest(raw=raw), tempfile.TemporaryDirectory() as temp_dir:
                env_path = Path(temp_dir) / ".env"
                env_path.write_text(f"REPORT_LANGUAGE={raw}\n", encoding="utf-8")
                with patch("src.config.setup_env"), \
                        patch.object(Config, "_parse_litellm_yaml", return_value=[]), \
                        patch.dict(os.environ, {"ENV_FILE": str(env_path)}, clear=True):
                    config = Config._load_from_env()
                self.assertEqual(config.report_language, language)
                self.assertEqual(config.report_locale, locale)


class ZhTwConversionTestCase(unittest.TestCase):
    def setUp(self) -> None:
        rl._reset_opencc_converters()

    def tearDown(self) -> None:
        rl._reset_opencc_converters()

    def test_s2twp_conversion_with_overrides(self) -> None:
        self.assertEqual(to_report_script("资金流数据不可用", "zh-TW"), "資金流資料不可用")
        self.assertEqual(to_report_script("软件与内存", "zh-TW"), "軟體與記憶體")
        for source, target in ZH_TW_TERM_OVERRIDES.items():
            with self.subTest(source=source):
                self.assertIn(target, to_report_script(f"建议{source}", "zh-TW"))

    def test_representative_financial_terms(self) -> None:
        # 與前端 apps/dsa-web/src/i18n/__tests__/zhTw.test.ts 的 SHARED_FINANCE_TERMS 內容相同（task 4.6）
        expected = {
            "止损": "停損",
            "止盈": "停利",
            "市盈率": "本益比",
            "市净率": "股價淨值比",
            "筹码": "籌碼",
            "做多": "作多",
            "做空": "放空",
            "空仓": "空手",
            "仓位": "部位",
            "加仓": "加碼",
            "减仓": "減碼",
            "换手率": "週轉率",
            "主力资金": "主力資金",
            "利好": "利多",
        }
        for source, target in expected.items():
            with self.subTest(source=source):
                self.assertEqual(to_report_script(source, "zh-TW"), target)

    def test_overrides_also_fix_traditional_llm_output(self) -> None:
        self.assertEqual(to_report_script("止損價 12.5，市盈率偏高", "zh-TW"), "停損價 12.5，本益比偏高")

    def test_review_term_uses_taiwan_form(self) -> None:
        # OpenCC s2twp 產生「覆盤」，覆寫表需同時修正簡體原文與已轉換形式。
        self.assertEqual(to_report_script("大盘复盘", "zh-TW"), "大盤復盤")
        self.assertEqual(to_report_script("大盤覆盤", "zh-TW"), "大盤復盤")
        self.assertEqual(to_report_script("大盘复盘", "zh"), "大盘复盘")

    def test_conversion_is_idempotent(self) -> None:
        text = "止损价位 10 元，空仓者观望，主力资金净流入，换手率 3%"
        once = to_report_script(text, "zh-TW")
        self.assertEqual(to_report_script(once, "zh-TW"), once)

    def test_other_languages_unchanged(self) -> None:
        text = "资金流数据不可用，止损价 10"
        for language in ("zh", "en", "ko", None, ""):
            with self.subTest(language=language):
                self.assertIs(to_report_script(text, language), text)
        self.assertIsNone(to_report_script(None, "zh-TW"))
        self.assertEqual(to_report_script("", "zh-TW"), "")

    def test_import_failure_logs_warning_once_and_returns_original(self) -> None:
        with patch.dict(sys.modules, {"opencc": None}):
            rl._reset_opencc_converters()
            with self.assertLogs("src.report_language", level=logging.WARNING) as captured:
                first = to_report_script("资金流数据不可用", "zh-TW")
                second = to_report_script("止损", "zh-TW")
                # Parsing lookups also degrade gracefully (Simplified input still works).
                self.assertEqual(localize_operation_advice("观望", "zh"), "观望")
        self.assertEqual(first, "资金流数据不可用")
        self.assertEqual(second, "止损")
        warnings = [line for line in captured.output if "OpenCC unavailable" in line]
        self.assertEqual(len(warnings), 1)


class ZhTwCanonicalParsingTestCase(unittest.TestCase):
    def test_traditional_operation_advice_maps_to_same_key(self) -> None:
        self.assertEqual(localize_operation_advice("觀望", "zh"), "观望")
        self.assertEqual(localize_operation_advice("觀望", "en"), "Watch")
        self.assertEqual(localize_operation_advice("強烈買入", "en"), "Strong Buy")
        self.assertEqual(localize_operation_advice("減倉", "en"), "Reduce")
        self.assertEqual(get_signal_level("觀望", 50, "zh")[2], "watch")
        self.assertEqual(get_signal_level("賣出/觀望", 60, "zh")[2], "sell")

    def test_traditional_decision_inference_matches_simplified(self) -> None:
        for traditional, simplified in (
            ("觀望", "观望"),
            ("建議買入", "建议买入"),
            ("建議賣出", "建议卖出"),
            ("不建議買入，先觀望", "不建议买入，先观望"),
        ):
            with self.subTest(text=traditional):
                self.assertEqual(
                    infer_decision_type_from_advice(traditional),
                    infer_decision_type_from_advice(simplified),
                )

    def test_traditional_trend_terms_map_to_same_key(self) -> None:
        for traditional, simplified in (("強烈看多", "强烈看多"), ("震盪", "震荡"), ("強勢空頭", "强势空头")):
            with self.subTest(text=traditional):
                self.assertEqual(
                    localize_trend_prediction(traditional, "en"),
                    localize_trend_prediction(simplified, "en"),
                )
        self.assertEqual(localize_confidence_level("高", "en"), localize_confidence_level("高", "en"))


_FAKE_LLM_RESPONSE = {
    "stock_name": "贵州茅台",
    "sentiment_score": 55,
    "trend_prediction": "震荡",
    "operation_advice": "观望",
    "decision_type": "hold",
    "confidence_level": "中",
    "analysis_summary": "资金流数据不可用，空仓者观望，止损价 1500 元。",
    "risk_warning": "资金流数据不可用",
    "buy_reason": "市盈率处于历史中位",
    "dashboard": {
        "core_conclusion": {
            "one_sentence": "资金流数据不可用，暂时观望",
            "signal_type": "观望",
            "position_advice": {"no_position": "空仓者观望", "has_position": "控制仓位，设好止损"},
        },
    },
}


def _fake_result(locale: str) -> AnalysisResult:
    with patch.object(GeminiAnalyzer, "_init_litellm", return_value=None):
        analyzer = GeminiAnalyzer()
    result = analyzer._parse_response(
        json.dumps(_FAKE_LLM_RESPONSE, ensure_ascii=False), "600519", "贵州茅台"
    )
    result.report_language = normalize_report_language(locale)
    result.report_locale = normalize_report_locale(locale)
    return result


class ZhTwOutputBoundaryTestCase(unittest.TestCase):
    def setUp(self) -> None:
        from src.config import Config
        from src.storage import DatabaseManager

        self.temp_dir = tempfile.TemporaryDirectory()
        os.environ["DATABASE_PATH"] = str(Path(self.temp_dir.name) / "zh_tw.db")
        Config.reset_instance()
        DatabaseManager.reset_instance()
        self.db = DatabaseManager.get_instance()

    def tearDown(self) -> None:
        from src.config import Config
        from src.storage import DatabaseManager

        DatabaseManager.reset_instance()
        Config.reset_instance()
        os.environ.pop("DATABASE_PATH", None)
        self.temp_dir.cleanup()

    def _saved_raw_result(self, result: AnalysisResult, query_id: str) -> dict:
        saved_id = self.db.save_analysis_history(
            result=result,
            query_id=query_id,
            report_type="simple",
            news_content=None,
            context_snapshot=None,
            save_snapshot=False,
        )
        self.assertGreater(saved_id, 0)
        record = self.db.get_analysis_history(query_id=query_id)[0]
        return record, json.loads(record.raw_result)

    def test_storage_converts_zh_tw_and_keeps_caller_result(self) -> None:
        result = _fake_result("zh-TW")
        record, raw = self._saved_raw_result(result, "q-zh-tw")

        self.assertIn("資金流資料不可用", record.analysis_summary)
        self.assertIn("停損", record.analysis_summary)
        self.assertIn("空手者", record.analysis_summary)
        self.assertEqual(record.operation_advice, "觀望")
        self.assertEqual(raw["risk_warning"], "資金流資料不可用")
        self.assertEqual(raw["buy_reason"], "本益比處於歷史中位")
        self.assertIn("資金流資料不可用", raw["dashboard"]["core_conclusion"]["one_sentence"])
        self.assertEqual(raw["report_language"], "zh")
        self.assertEqual(raw["report_locale"], "zh-TW")
        self.assertEqual(raw["decision_type"], "hold")
        self.assertEqual(raw["code"], "600519")
        # The in-memory result handed to later pipeline steps is not mutated.
        self.assertIn("资金流数据不可用", result.analysis_summary)

    def test_storage_zh_unchanged(self) -> None:
        result = _fake_result("zh")
        record, raw = self._saved_raw_result(result, "q-zh")

        self.assertEqual(record.analysis_summary, _FAKE_LLM_RESPONSE["analysis_summary"])
        self.assertEqual(raw["risk_warning"], "资金流数据不可用")
        self.assertNotIn("report_locale", raw)
        self.assertEqual(raw, json.loads(json.dumps(self.db._build_raw_result(result), default=str)))

    def test_rendered_markdown_and_history_markdown(self) -> None:
        from src.notification import NotificationService
        from src.services.history_service import HistoryService

        notifier = NotificationService()
        zh_tw = _fake_result("zh-TW")
        zh = _fake_result("zh")

        for render in (
            lambda r: notifier.generate_dashboard_report([r]),
            lambda r: notifier.generate_single_stock_report(r),
            lambda r: notifier.generate_brief_report([r]),
            lambda r: notifier.generate_aggregate_report([r], "full"),
        ):
            tw_md = render(zh_tw)
            zh_md = render(zh)
            self.assertIn("資金流資料不可用", tw_md)
            self.assertNotIn("资金流数据不可用", tw_md)
            self.assertIn("资金流数据不可用", zh_md)
            self.assertEqual(zh_md, to_report_script(zh_md, "zh"))

        self._saved_raw_result(zh_tw, "q-md")
        record = self.db.get_analysis_history(query_id="q-md")[0]
        history_md = HistoryService(self.db).get_markdown_report(str(record.id))
        self.assertIn("資金流資料不可用", history_md)
        self.assertNotIn("资金流数据不可用", history_md)

    def test_notification_entry_converts_content(self) -> None:
        from src.notification import NotificationService

        notifier = NotificationService()
        sent = []
        tw_config = SimpleNamespace(report_locale="zh-TW", report_language="zh")
        zh_config = SimpleNamespace(report_locale="zh", report_language="zh")
        with patch.object(notifier, "send_to_context", side_effect=lambda content: sent.append(content) or True), \
                patch.object(notifier, "should_broadcast_static_channels", return_value=False):
            with patch("src.notification.get_config", return_value=tw_config):
                notifier.send_with_results("资金流数据不可用")
            with patch("src.notification.get_config", return_value=zh_config):
                notifier.send_with_results("资金流数据不可用")
        self.assertEqual(sent, ["資金流資料不可用", "资金流数据不可用"])

    def test_request_locale_wins_over_global_zh_tw(self) -> None:
        """Global zh-TW + a per-request zh run must keep notification Simplified."""
        from src.notification import NotificationService

        notifier = NotificationService()
        sent = []
        tw_config = SimpleNamespace(report_locale="zh-TW", report_language="zh")
        zh_payload = _fake_result("zh").to_dict()
        with patch.object(notifier, "send_to_context", side_effect=lambda content: sent.append(content) or True), \
                patch.object(notifier, "should_broadcast_static_channels", return_value=False), \
                patch("src.notification.get_config", return_value=tw_config):
            notifier.send_with_results("资金流数据不可用", report_locale="zh")
            # Pipeline binds its run-scoped locale; a zh payload then stays Simplified.
            notifier.set_report_locale("zh")
            notifier.send_with_results("资金流数据不可用", structured_payload=zh_payload)
            notifier.send_with_results("资金流数据不可用")
            notifier.set_report_locale(None)
            notifier.send_with_results("资金流数据不可用", structured_payload=zh_payload)
        self.assertEqual(
            sent,
            ["资金流数据不可用", "资金流数据不可用", "资金流数据不可用", "資金流資料不可用"],
        )

    def test_pipeline_binds_run_locale_to_notifier(self) -> None:
        """The pipeline's (possibly per-request) locale is bound to its notifier."""
        from tests.test_pipeline_daily_market_context import _build_initialized_pipeline, _pipeline_config

        for locale in ("zh", "zh-TW"):
            config = _pipeline_config(daily_market_context_enabled=False)
            config.report_language = "zh"
            config.report_locale = locale
            pipeline = _build_initialized_pipeline(config)
            pipeline.notifier.set_report_locale.assert_called_once_with(locale)


class ZhTwMarketReviewTestCase(unittest.TestCase):
    def test_market_review_outputs_converted(self) -> None:
        from src.core import market_review

        review = SimpleNamespace(report="## 大盘复盘\n\n资金流数据不可用，主力资金流出。", snapshot=None)
        notifier = SimpleNamespace(
            save_report_to_file=lambda content, filename: saved.setdefault("file", content) and "x.md",
            is_available=lambda: True,
            send=lambda content, **kwargs: sent.setdefault("content", content) is not None,
        )
        persisted = {}
        for locale, expect in (("zh-TW", "資金流資料不可用"), ("zh", "资金流数据不可用")):
            saved, sent = {}, {}
            config = SimpleNamespace(
                report_language="zh",
                report_locale=locale,
                market_review_region="cn",
            )
            with self.subTest(locale=locale), \
                    patch.object(market_review, "MarketAnalyzer") as analyzer_cls, \
                    patch.object(market_review, "_persist_market_review_history",
                                 side_effect=lambda **kw: persisted.update(kw) or 1):
                analyzer_cls.return_value.run_daily_review_with_snapshot.return_value = review
                market_review.run_market_review(notifier, config=config, send_notification=True)
                self.assertIn(expect, saved["file"])
                self.assertIn(expect, sent["content"])
                self.assertIn(expect, persisted["review_report"])
                self.assertIn(expect, persisted["markdown_report"])


class ZhTwMarketReviewLocaleTestCase(unittest.TestCase):
    def test_market_review_passes_its_locale_to_notifier(self) -> None:
        """Market review sends with its run locale, not the global config's."""
        from src.core import market_review

        review = SimpleNamespace(report="## 大盘复盘\n\n资金流数据不可用。", snapshot=None)
        captured = {}

        def send(content, email_send_to_all=False, route_type=None,
                 structured_payload=None, report_locale=None):
            captured["report_locale"] = report_locale
            return True

        notifier = SimpleNamespace(
            save_report_to_file=lambda content, filename: "x.md",
            is_available=lambda: True,
            send=send,
        )
        config = SimpleNamespace(report_language="zh", report_locale="zh", market_review_region="cn")
        with patch.object(market_review, "MarketAnalyzer") as analyzer_cls, \
                patch.object(market_review, "_persist_market_review_history", return_value=1):
            analyzer_cls.return_value.run_daily_review_with_snapshot.return_value = review
            market_review.run_market_review(notifier, config=config, send_notification=True)
        self.assertEqual(captured["report_locale"], "zh")


class ZhTwAgentContextLocaleTestCase(unittest.TestCase):
    def _ctx(self, context: dict):
        from unittest.mock import MagicMock
        from src.agent.orchestrator import AgentOrchestrator

        orch = AgentOrchestrator(tool_registry=MagicMock(), llm_adapter=MagicMock())
        return orch._build_context("analyze", dict(context, stock_code="PLTR"))

    def test_explicit_request_locale_is_carried(self) -> None:
        self.assertEqual(self._ctx({"report_language": "zh", "report_locale": "zh"}).meta["report_locale"], "zh")
        self.assertEqual(
            self._ctx({"report_language": "zh", "report_locale": "zh-TW"}).meta["report_locale"], "zh-TW"
        )

    def test_bare_zh_language_leaves_locale_to_global_fallback(self) -> None:
        self.assertNotIn("report_locale", self._ctx({"report_language": "zh"}).meta)
        self.assertEqual(self._ctx({"report_language": "zh-TW"}).meta["report_locale"], "zh-TW")

    def test_request_zh_overrides_global_zh_tw_prompt(self) -> None:
        from src.agent.agents.decision_agent import DecisionAgent

        ctx = self._ctx({"report_language": "zh", "report_locale": "zh"})
        with patch("src.config.get_config", return_value=SimpleNamespace(report_locale="zh-TW")):
            prompt = DecisionAgent(tool_registry=None, llm_adapter=None).system_prompt(ctx)
        self.assertIn("所有面向用户的人类可读文本值必须使用中文。", prompt)
        self.assertNotIn("台灣繁體中文", prompt)


if __name__ == "__main__":
    unittest.main()
