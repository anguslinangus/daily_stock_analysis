# -*- coding: utf-8 -*-
"""Push text is locked by reviewed golden files (project-native-marks).

Every push renderer is rendered from the same reduce-signal sample, timestamps
are normalized, and the result is compared with ``tests/fixtures/push_golden``.
Set ``UPDATE_PUSH_GOLDEN=1`` to rewrite the golden files, then review the diff.
"""

import difflib
import os
import re
import sys
import unittest
from pathlib import Path
from unittest import mock

try:
    import litellm  # noqa: F401
except ModuleNotFoundError:
    sys.modules["litellm"] = mock.MagicMock()

from src.config import Config
from src.notification import NotificationService
from src.report_language import to_report_script
from src.report_marks import EMOJI_RE
from src.services import report_renderer
from tests.fixtures.push_samples import (
    LEGACY_CHECKLIST,
    NATIVE_CHECKLIST,
    WORD_CHECKLIST,
    build_reduce_result,
)

REPORT_DATE = "2026-01-02"
GOLDEN_DIR = Path(__file__).parent / "fixtures" / "push_golden"
_TIMESTAMP_RE = re.compile(r"\d{4}-\d{2}-\d{2}( \d{2}:\d{2}(:\d{2})?)?|\b\d{2}:\d{2}(:\d{2})?\b")


class _MissingFx:
    def __init__(self, *args, **kwargs):
        pass

    def get_quote(self, from_currency, to_currency, *, as_of=None, allow_fetch=False):
        from src.services.fx_service import FxQuote

        return FxQuote(from_currency, to_currency, None, "missing")


# Compact run dates such as reports/report_20261119.md come from datetime.now().
_COMPACT_DATE_RE = re.compile(r"(?<!\d)20\d{6}(?!\d)")


def _normalize(text: str) -> str:
    return _COMPACT_DATE_RE.sub("<DATE>", _TIMESTAMP_RE.sub("<TS>", text))


def render_outputs(checklist=None) -> dict:
    """Render every push renderer for the sample; keys name the golden file."""
    config = Config(stock_list=[], report_language="zh", report_renderer_enabled=False)
    renderer_config = mock.MagicMock()
    renderer_config.report_templates_dir = "templates"
    renderer_config.report_language = "zh"
    renderer_config.report_show_llm_model = True
    renderer_config.base_currency = None
    sample = lambda language="zh": build_reduce_result(checklist, report_language=language)  # noqa: E731
    outputs = {}
    with mock.patch("src.notification.get_config", return_value=config), \
            mock.patch("src.services.report_renderer.get_config", return_value=renderer_config), \
            mock.patch("src.services.report_currency.FxService", _MissingFx):
        service = NotificationService()
        outputs["single_stock_report"] = service.generate_single_stock_report(sample())
        outputs["dashboard_report"] = service.generate_dashboard_report([sample()], report_date=REPORT_DATE)
        outputs["daily_report"] = service.generate_daily_report([sample()], report_date=REPORT_DATE)
        outputs["wechat_dashboard"] = service.generate_wechat_dashboard([sample()])
        outputs["wechat_summary"] = service.generate_wechat_summary([sample()])
        outputs["brief_report"] = service.generate_brief_report([sample()], report_date=REPORT_DATE)
        # Telegram sends with legacy parse_mode=Markdown, which shows a backslash before any
        # escaped character other than _ * ` [; the golden files lock what the user actually reads.
        outputs["telegram.zh"] = service._convert_to_telegram_markdown(outputs["dashboard_report"])
        outputs["telegram.en"] = service._convert_to_telegram_markdown(
            service.generate_dashboard_report([sample("en")], report_date=REPORT_DATE)
        )
        for language, suffix in (("zh", "zh"), ("zh-TW", "zh-TW"), ("en", "en")):
            # The dashboard path converts template output to the report script (zh-TW) afterwards.
            outputs[f"template_markdown.{suffix}"] = to_report_script(report_renderer.render(
                "markdown",
                [sample(language)],
                report_date=REPORT_DATE,
                summary_only=False,
                extra_context={"report_language": language},
            ), language)
        for platform in ("wechat", "brief"):
            outputs[f"template_{platform}"] = report_renderer.render(
                platform,
                [sample()],
                report_date=REPORT_DATE,
                summary_only=False,
                extra_context={"report_language": "zh"},
            )
    return outputs


class PushGoldenOutputTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.outputs = render_outputs()

    def test_outputs_match_golden_files(self) -> None:
        update = os.environ.get("UPDATE_PUSH_GOLDEN") == "1"
        GOLDEN_DIR.mkdir(parents=True, exist_ok=True)
        for name, text in self.outputs.items():
            with self.subTest(renderer=name):
                self.assertIsNotNone(text)
                actual = _normalize(text)
                path = GOLDEN_DIR / f"{name}.md"
                if update:
                    path.write_text(actual, encoding="utf-8")
                    continue
                self.assertTrue(path.exists(), f"missing golden {path}; run with UPDATE_PUSH_GOLDEN=1")
                expected = path.read_text(encoding="utf-8")
                if actual != expected:
                    diff = "".join(difflib.unified_diff(
                        expected.splitlines(keepends=True),
                        actual.splitlines(keepends=True),
                        fromfile=f"golden/{name}.md",
                        tofile=f"actual/{name}.md",
                    ))
                    self.fail(f"{name} output drifted from its golden file:\n{diff}")

    def test_outputs_contain_no_emoji(self) -> None:
        for name, text in self.outputs.items():
            with self.subTest(renderer=name):
                self.assertEqual(EMOJI_RE.findall(text), [])

    def test_reduce_signal_dashboard(self) -> None:
        for name in ("dashboard_report", "template_markdown.zh"):
            with self.subTest(renderer=name):
                text = self.outputs[name]
                self.assertIn("【减仓】", text)
                self.assertIn("- ◆ 不符 多头排列", text)
                self.assertIn("- ■ 通过 乖离率合理", text)
                self.assertIn("- □ 待查 量能配合", text)
                self.assertIn("■ 安全", text)
                self.assertIn("买入 0 · 观望 0 · 卖出 1", text)

    def test_telegram_signal_badges_need_no_escaping(self) -> None:
        self.assertIn("\u3010减仓\u3011", self.outputs["telegram.zh"])
        self.assertIn("\u3010Reduce\u3011", self.outputs["telegram.en"])
        for name in ("telegram.zh", "telegram.en"):
            with self.subTest(channel=name):
                self.assertNotIn("\\[", self.outputs[name])
                self.assertNotIn("\\\u3010", self.outputs[name])

    def test_template_languages(self) -> None:
        self.assertIn("- ◆ 不符 多頭排列", self.outputs["template_markdown.zh-TW"])
        self.assertIn("- ■ 通過 乖離率合理", self.outputs["template_markdown.zh-TW"])
        self.assertIn("【Reduce】", self.outputs["template_markdown.en"])
        self.assertIn("□ Check", self.outputs["template_markdown.en"])

    def test_failed_checks_list_fail_and_check_items(self) -> None:
        for name in ("wechat_dashboard", "template_wechat"):
            with self.subTest(renderer=name):
                text = self.outputs[name]
                self.assertIn("- ◆ 不符 多头排列", text)
                self.assertIn("- □ 待查 量能配合", text)
                self.assertNotIn("■ 通过 乖离率合理", text)

    def test_prefix_independent_rendering(self) -> None:
        native = render_outputs(NATIVE_CHECKLIST)
        words = render_outputs(WORD_CHECKLIST)
        legacy = render_outputs(LEGACY_CHECKLIST)
        for name in legacy:
            with self.subTest(renderer=name):
                self.assertEqual(_normalize(native[name]), _normalize(legacy[name]))
                self.assertEqual(_normalize(words[name]), _normalize(legacy[name]))


class FailedChecksIgnoreUnmarkedSentencesTestCase(unittest.TestCase):
    def test_english_sentences_starting_with_state_words_are_not_failed_checks(self) -> None:
        checklist = [
            "Check volume above 20-day average",
            "Fail to hold MA20 support",
            "◆ Check 1: breaks MA20",
        ]
        outputs = render_outputs(checklist)
        for name in ("wechat_dashboard", "template_wechat"):
            with self.subTest(renderer=name):
                text = outputs[name]
                self.assertIn("◆ 不符 breaks MA20", text)
                self.assertNotIn("Check volume above 20-day average", text)
                self.assertNotIn("Fail to hold MA20 support", text)


if __name__ == "__main__":
    unittest.main()
