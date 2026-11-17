# -*- coding: utf-8 -*-
"""Tests for Korean (ko) output-language directives in analysis prompts (#1614)."""

import unittest

from src.agent.agents.decision_agent import DecisionAgent
from src.agent.protocols import AgentContext
from src.analysis_context_pack_prompt import normalize_analysis_context_pack_language
from src.market_phase_prompt import format_market_phase_prompt_section


def _phase_ctx():
    return {
        "market": "us",
        "phase": "premarket",
        "market_local_time": "2026-06-29T08:00:00-04:00",
        "effective_daily_bar_date": "2026-06-27",
        "minutes_to_open": 90,
        "warnings": [],
    }


class DecisionAgentLanguageDirectiveTestCase(unittest.TestCase):
    def setUp(self) -> None:
        from unittest import mock

        self.agent = DecisionAgent(tool_registry=None, llm_adapter=None)
        # Pin the global report locale so a local .env with REPORT_LANGUAGE=zh-TW cannot leak in.
        patcher = mock.patch("src.config.get_config", return_value=mock.Mock(report_locale="zh"))
        patcher.start()
        self.addCleanup(patcher.stop)

    def _system_prompt(self, language: str, *, chat: bool = False) -> str:
        meta = {"report_language": language}
        if chat:
            meta["response_mode"] = "chat"
        ctx = AgentContext(stock_code="005930.KS", stock_name="삼성전자", meta=meta)
        return self.agent.system_prompt(ctx)

    def test_korean_dashboard_directive(self) -> None:
        prompt = self._system_prompt("ko")
        self.assertIn("Write all human-readable JSON values in Korean (한국어).", prompt)
        self.assertIn("`decision_type` must remain `buy|hold|sell`.", prompt)

    def test_korean_chat_directive(self) -> None:
        prompt = self._system_prompt("ko", chat=True)
        self.assertIn("항상 한국어로 답변하세요.", prompt)

    def test_english_directive_unchanged(self) -> None:
        prompt = self._system_prompt("en")
        self.assertIn("Write all human-readable JSON values in English.", prompt)

    def test_chinese_directive_unchanged(self) -> None:
        prompt = self._system_prompt("zh")
        self.assertIn("所有面向用户的人类可读文本值必须使用中文。", prompt)


class DecisionAgentTaiwanTraditionalDirectiveTestCase(unittest.TestCase):
    TW_DIRECTIVE = "所有文字欄位使用台灣繁體中文與台灣金融用語（例：停損、停利、本益比、成交量、籌碼）。"

    def setUp(self) -> None:
        self.agent = DecisionAgent(tool_registry=None, llm_adapter=None)

    def _system_prompt(self, meta: dict) -> str:
        ctx = AgentContext(stock_code="PLTR", stock_name="Palantir", meta=dict(meta))
        return self.agent.system_prompt(ctx)

    def test_zh_tw_locale_dashboard_directive(self) -> None:
        prompt = self._system_prompt({"report_language": "zh", "report_locale": "zh-TW"})
        self.assertIn(self.TW_DIRECTIVE, prompt)
        self.assertIn("`decision_type` 必须保持为 `buy|hold|sell`。", prompt)
        self.assertNotIn("所有面向用户的人类可读文本值必须使用中文。", prompt)

    def test_zh_tw_locale_chat_directive(self) -> None:
        prompt = self._system_prompt(
            {"report_language": "zh", "report_locale": "zh-TW", "response_mode": "chat"}
        )
        self.assertIn("預設使用台灣繁體中文與台灣金融用語回答", prompt)
        self.assertNotIn("默认使用中文回答。", prompt)

    def test_zh_tw_from_global_config_when_request_has_no_locale(self) -> None:
        from unittest import mock

        fake_config = mock.Mock(report_locale="zh-TW")
        with mock.patch("src.config.get_config", return_value=fake_config):
            prompt = self._system_prompt({"report_language": "zh"})
        self.assertIn(self.TW_DIRECTIVE, prompt)

    def test_simplified_and_other_languages_unchanged_under_zh_tw_config(self) -> None:
        from unittest import mock

        with mock.patch("src.config.get_config", return_value=mock.Mock(report_locale="zh")):
            zh_prompt = self._system_prompt({"report_language": "zh"})
        self.assertIn("所有面向用户的人类可读文本值必须使用中文。", zh_prompt)
        self.assertNotIn(self.TW_DIRECTIVE, zh_prompt)
        for language, expected in (
            ("en", "Write all human-readable JSON values in English."),
            ("ko", "Write all human-readable JSON values in Korean (한국어)."),
        ):
            prompt = self._system_prompt({"report_language": language, "report_locale": "zh-TW"})
            self.assertIn(expected, prompt)
            self.assertNotIn(self.TW_DIRECTIVE, prompt)


class StructuralLanguageRoutingTestCase(unittest.TestCase):
    def test_context_pack_korean_reuses_english_scaffolding(self) -> None:
        self.assertEqual(normalize_analysis_context_pack_language("ko"), "en")
        self.assertEqual(normalize_analysis_context_pack_language("en"), "en")
        self.assertEqual(normalize_analysis_context_pack_language("zh"), "zh")

    def test_market_phase_korean_matches_english_structure(self) -> None:
        ko_section = format_market_phase_prompt_section(_phase_ctx(), report_language="ko")
        en_section = format_market_phase_prompt_section(_phase_ctx(), report_language="en")
        self.assertEqual(ko_section, en_section)
        self.assertIn("## Market Phase Context", ko_section)



_ZH_SYSTEM_DIRECTIVE = """

## 输出语言（最高优先级）

- 所有 JSON 键名保持不变。
- `decision_type` 必须保持为 `buy|hold|sell`。
- 所有面向用户的人类可读文本值必须使用中文。
"""
_ZH_TW_SYSTEM_DIRECTIVE = """

## 输出语言（最高优先级）

- 所有 JSON 键名保持不变。
- `decision_type` 必须保持为 `buy|hold|sell`。
- 所有文字欄位使用台灣繁體中文與台灣金融用語（例：停損、停利、本益比、成交量、籌碼）。
"""
_ZH_USER_DIRECTIVE = """

### 输出语言要求（最高优先级）
- 所有 JSON 键名必须保持不变，不要翻译键名。
- `decision_type` 必须保持为 `buy`、`hold`、`sell`。
- 所有面向用户的人类可读文本值必须使用中文。
- 当数据缺失时，请使用中文直接说明“数据缺失，无法判断”。
"""
_ZH_TW_USER_DIRECTIVE = """

### 输出语言要求（最高优先级）
- 所有 JSON 键名必须保持不变，不要翻译键名。
- `decision_type` 必须保持为 `buy`、`hold`、`sell`。
- 所有文字欄位使用台灣繁體中文與台灣金融用語（例：停損、停利、本益比、成交量、籌碼）。
- 当数据缺失时，请使用台灣繁體中文直接说明“資料缺失，無法判斷”。
"""
_EN_USER_DIRECTIVE_LINE = "- All human-readable JSON values must be in English."
_KO_USER_DIRECTIVE_LINE = "- All human-readable JSON values must be in Korean (한국어)."


class AnalyzerZhTwDirectiveTestCase(unittest.TestCase):
    """zh-TW swaps only the output-language directive; zh/en/ko prompts are unchanged."""

    def setUp(self) -> None:
        from types import SimpleNamespace
        from unittest.mock import patch

        try:
            import litellm  # noqa: F401
        except ModuleNotFoundError:
            from tests.litellm_stub import ensure_litellm_stub

            ensure_litellm_stub()
        from src.analyzer import GeminiAnalyzer

        with patch.object(GeminiAnalyzer, "_init_litellm", return_value=None):
            self.analyzer = GeminiAnalyzer(use_legacy_default_prompt=True)
        cfg_patch = patch(
            "src.analyzer.get_config",
            return_value=SimpleNamespace(news_max_age_days=3, news_strategy_profile="short"),
        )
        cfg_patch.start()
        self.addCleanup(cfg_patch.stop)
        self.context = {"code": "600519", "stock_name": "贵州茅台", "date": "2026-03-16", "today": {}}

    def _user_prompt(self, language: str) -> str:
        import copy

        return self.analyzer._format_prompt(
            copy.deepcopy(self.context), "贵州茅台", news_context=None, report_language=language
        )

    def test_zh_tw_system_prompt_uses_taiwan_directive(self) -> None:
        zh = self.analyzer._get_analysis_system_prompt("zh", stock_code="600519")
        for value in ("zh-TW", "zh_tw", "zh-hant", "tw"):
            with self.subTest(value=value):
                zh_tw = self.analyzer._get_analysis_system_prompt(value, stock_code="600519")
                self.assertTrue(zh_tw.endswith(_ZH_TW_SYSTEM_DIRECTIVE))
                self.assertEqual(zh_tw[: -len(_ZH_TW_SYSTEM_DIRECTIVE)], zh[: -len(_ZH_SYSTEM_DIRECTIVE)])

    def test_zh_tw_user_prompt_uses_taiwan_directive(self) -> None:
        zh = self._user_prompt("zh")
        zh_tw = self._user_prompt("zh-TW")
        self.assertTrue(zh_tw.endswith(_ZH_TW_USER_DIRECTIVE))
        self.assertEqual(zh_tw[: -len(_ZH_TW_USER_DIRECTIVE)], zh[: -len(_ZH_USER_DIRECTIVE)])

    def test_existing_language_directives_unchanged(self) -> None:
        self.assertTrue(
            self.analyzer._get_analysis_system_prompt("zh", stock_code="600519").endswith(_ZH_SYSTEM_DIRECTIVE)
        )
        self.assertTrue(self._user_prompt("zh").endswith(_ZH_USER_DIRECTIVE))
        self.assertIn(_EN_USER_DIRECTIVE_LINE, self._user_prompt("en"))
        self.assertIn(_KO_USER_DIRECTIVE_LINE, self._user_prompt("ko"))
        for language in ("zh", "en", "ko"):
            with self.subTest(language=language):
                prompt = self._user_prompt(language) + self.analyzer._get_analysis_system_prompt(
                    language, stock_code="600519"
                )
                self.assertNotIn("台灣", prompt)

    def test_analyze_passes_config_locale_to_prompt_builders(self) -> None:
        from types import SimpleNamespace
        from unittest.mock import patch

        seen = {}

        def _capture_system(language, stock_code=""):
            seen["system"] = language
            raise RuntimeError("stop after prompt selection")

        config = SimpleNamespace(report_language="zh", report_locale="zh-TW")
        with patch.object(self.analyzer, "_get_runtime_config", return_value=config), \
                patch.object(self.analyzer, "_get_analysis_system_prompt", side_effect=_capture_system):
            with self.assertRaises(RuntimeError):
                self.analyzer.analyze({"code": "600519"})
        self.assertEqual(seen["system"], "zh-TW")

        config = SimpleNamespace(report_language="en", report_locale="en")
        with patch.object(self.analyzer, "_get_runtime_config", return_value=config), \
                patch.object(self.analyzer, "_get_analysis_system_prompt", side_effect=_capture_system):
            with self.assertRaises(RuntimeError):
                self.analyzer.analyze({"code": "600519"})
        self.assertEqual(seen["system"], "en")


if __name__ == "__main__":
    unittest.main()
