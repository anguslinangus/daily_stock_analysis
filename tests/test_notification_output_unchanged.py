# -*- coding: utf-8 -*-
"""Push notification output must stay byte-identical (report-native-marks).

The web report generator (``HistoryService._generate_single_stock_markdown``)
dropped its decorative emoji, but push channels (``src/notification.py`` and
``templates/*.j2`` via ``report_renderer``) are out of scope and must keep
their exact output. The expected digests below were captured from these
renderers before the web generator change; timestamps are normalized because
the renderers stamp ``datetime.now()``.
"""

import hashlib
import re
import sys
import unittest
from unittest import mock

try:
    import litellm  # noqa: F401
except ModuleNotFoundError:
    sys.modules["litellm"] = mock.MagicMock()

from src.analyzer import AnalysisResult
from src.config import Config
from src.notification import NotificationService
from src.services import report_renderer

REPORT_DATE = "2026-01-02"

_TIMESTAMP_RE = re.compile(r"\d{4}-\d{2}-\d{2}( \d{2}:\d{2}(:\d{2})?)?|\b\d{2}:\d{2}(:\d{2})?\b")

# sha256 of the timestamp-normalized output captured before the change.
EXPECTED_DIGESTS = {
    "single_stock_report": "a98e56b68f8765c7782af9fd5dbb832230eccc5aa8bbdea8b02f3daf8d99244a",
    "dashboard_report": "63b968baed484581abfc02e1f88bf47e14876a6a7cb943768800fa95917d88df",
    "template_markdown": "87f00fbd7e118bd528d3caf07db2d2418e2c668aedef26a7b62f072e6320bd9d",
}


def build_reduce_result() -> AnalysisResult:
    """Reduce-signal result with intelligence and a full battle plan."""
    return AnalysisResult(
        code="600519",
        name="贵州茅台",
        sentiment_score=38,
        trend_prediction="看空",
        operation_advice="减仓",
        decision_type="sell",
        action="reduce",
        analysis_summary="短线承压，先减仓控制风险。",
        report_language="zh",
        news_result_count=3,
        dashboard={
            "core_conclusion": {
                "one_sentence": "跌破MA20，减仓观望。",
                "time_sensitivity": "本周内",
                "position_advice": {
                    "no_position": "观望，等待回测 MA20 确认",
                    "has_position": "减仓至三成",
                },
            },
            "intelligence": {
                "sentiment_summary": "情绪偏谨慎",
                "earnings_outlook": "三季度增速放缓",
                "risk_alerts": ["大股东减持计划", "渠道库存偏高"],
                "positive_catalysts": ["提价预期仍在"],
                "latest_news": "公司公告回购进展",
            },
            "data_perspective": {
                "trend_status": {"ma_alignment": "空头排列", "is_bullish": False, "trend_score": 35},
                "price_position": {
                    "current_price": 1500.0,
                    "ma5": 1520.0,
                    "ma10": 1540.0,
                    "ma20": 1560.0,
                    "bias_ma5": -1.32,
                    "bias_status": "安全",
                    "support_level": 1480.0,
                    "resistance_level": 1560.0,
                },
                "volume_analysis": {
                    "volume_ratio": 1.4,
                    "volume_status": "放量",
                    "turnover_rate": 0.8,
                    "volume_meaning": "放量下跌，抛压较重",
                },
                "chip_structure": {
                    "profit_ratio": "45%",
                    "avg_cost": 1530.0,
                    "concentration": "12%",
                    "chip_health": "一般",
                },
            },
            "battle_plan": {
                "sniper_points": {
                    "ideal_buy": "1480",
                    "secondary_buy": "1450",
                    "stop_loss": "1420",
                    "take_profit": "1600",
                },
                "position_strategy": {
                    "suggested_position": "3成",
                    "entry_plan": "回踩支撑分批",
                    "risk_control": "跌破1420止损",
                },
                "action_checklist": [
                    "❌ 检查项1：多头排列",
                    "✅ 检查项2：乖离率合理",
                    "⚠️ 检查项3：量能配合",
                ],
            },
        },
    )


def _normalize(text: str) -> str:
    return _TIMESTAMP_RE.sub("<TS>", text)


def _digest(text: str) -> str:
    return hashlib.sha256(_normalize(text).encode("utf-8")).hexdigest()


class _MissingFx:
    def __init__(self, *args, **kwargs):
        pass

    def get_quote(self, from_currency, to_currency, *, as_of=None, allow_fetch=False):
        from src.services.fx_service import FxQuote

        return FxQuote(from_currency, to_currency, None, "missing")


def render_outputs() -> dict:
    config = Config(stock_list=[], report_language="zh", report_renderer_enabled=False)
    renderer_config = mock.MagicMock()
    renderer_config.report_templates_dir = "templates"
    renderer_config.report_language = "zh"
    renderer_config.report_show_llm_model = True
    renderer_config.base_currency = None
    with mock.patch("src.notification.get_config", return_value=config), \
            mock.patch("src.services.report_renderer.get_config", return_value=renderer_config), \
            mock.patch("src.services.report_currency.FxService", _MissingFx):
        service = NotificationService()
        single = service.generate_single_stock_report(build_reduce_result())
        dashboard = service.generate_dashboard_report([build_reduce_result()], report_date=REPORT_DATE)
        template = report_renderer.render(
            "markdown",
            [build_reduce_result()],
            report_date=REPORT_DATE,
            summary_only=False,
            extra_context={"report_language": "zh"},
        )
    return {
        "single_stock_report": single,
        "dashboard_report": dashboard,
        "template_markdown": template,
    }


class NotificationOutputUnchangedTestCase(unittest.TestCase):
    def setUp(self) -> None:
        self.outputs = render_outputs()

    def test_push_outputs_keep_signal_emoji_before_reduce(self) -> None:
        for name, text in self.outputs.items():
            with self.subTest(renderer=name):
                self.assertIsNotNone(text)
                self.assertIn("🟠", text)
                self.assertIn("减仓", text)
                self.assertLess(text.index("🟠"), text.index("减仓"))
        # The full dashboard (string and template paths) keeps the signal line mark.
        self.assertIn("**🟠 减仓** | 看空", self.outputs["dashboard_report"])
        self.assertIn("**🟠 减仓** | 看空", self.outputs["template_markdown"])
        self.assertIn("## 🟠 贵州茅台 (600519)", self.outputs["single_stock_report"])

    def test_push_outputs_are_byte_identical(self) -> None:
        for name, text in self.outputs.items():
            with self.subTest(renderer=name):
                self.assertEqual(
                    _digest(text),
                    EXPECTED_DIGESTS[name],
                    msg=f"{name} output changed:\n{_normalize(text)}",
                )


if __name__ == "__main__":
    unittest.main()
