# -*- coding: utf-8 -*-
"""chip_structure is legacy-optional: new analyses drop it, stored reports render it.

Chip distribution was a mainland A-share-only data source and is no longer
fetched. New results never carry ``data_perspective.chip_structure`` (nor the
prompt template asking for it), while stored results that have it still parse
against the report schema and render in Markdown.
"""

import json

from tests.litellm_stub import ensure_litellm_stub

ensure_litellm_stub()

from src.analyzer import AnalysisResult, GeminiAnalyzer, drop_chip_structure  # noqa: E402
from src.schemas.report_schema import AnalysisReportSchema  # noqa: E402
from src.services.report_renderer import render  # noqa: E402


_LEGACY_CHIP = {
    "profit_ratio": "52.0%",
    "avg_cost": 1850.0,
    "concentration": "8.50%",
    "chip_health": "健康",
}


def _result_with_chip() -> AnalysisResult:
    return AnalysisResult(
        code="AAPL",
        name="Apple",
        trend_prediction="看多",
        sentiment_score=72,
        operation_advice="持有",
        analysis_summary="趋势稳健",
        decision_type="hold",
        dashboard={
            "core_conclusion": {"one_sentence": "持有观望"},
            "data_perspective": {
                "trend_status": {"ma_alignment": "多头排列"},
                "chip_structure": dict(_LEGACY_CHIP),
                "chip_unavailable_reason": "筹码分布未启用或数据源暂不可用，未纳入筹码判断。",
            },
            "battle_plan": {"sniper_points": {"stop_loss": "110"}},
        },
        report_language="zh",
    )


def test_new_analysis_drops_chip_structure() -> None:
    result = _result_with_chip()

    drop_chip_structure(result)

    data_perspective = result.dashboard["data_perspective"]
    assert "chip_structure" not in data_perspective
    assert "chip_unavailable_reason" not in data_perspective
    # Other data-perspective blocks are untouched.
    assert data_perspective["trend_status"] == {"ma_alignment": "多头排列"}


def test_drop_chip_structure_tolerates_missing_dashboard() -> None:
    result = _result_with_chip()
    result.dashboard = None

    drop_chip_structure(result)

    assert result.dashboard is None


def test_analysis_prompts_no_longer_request_chip_structure() -> None:
    for template in (
        GeminiAnalyzer.SYSTEM_PROMPT,
        GeminiAnalyzer.LEGACY_DEFAULT_SYSTEM_PROMPT,
        GeminiAnalyzer.SYSTEM_PROMPT_EN,
        GeminiAnalyzer.LEGACY_DEFAULT_SYSTEM_PROMPT_EN,
    ):
        assert "chip_structure" not in template
        assert "主力资金" not in template
        assert "main capital" not in template


def test_stored_chip_structure_parses_against_report_schema() -> None:
    stored = {
        "stock_name": "贵州茅台",
        "sentiment_score": 72,
        "trend_prediction": "看多",
        "operation_advice": "持有",
        "decision_type": "hold",
        "confidence_level": "中",
        "dashboard": {
            "data_perspective": {"chip_structure": dict(_LEGACY_CHIP)},
        },
    }

    parsed = AnalysisReportSchema.model_validate(json.loads(json.dumps(stored)))

    chip = parsed.dashboard.data_perspective.chip_structure
    assert chip is not None
    assert chip.profit_ratio == "52.0%"
    assert chip.chip_health == "健康"


def test_stored_chip_structure_still_renders_in_markdown() -> None:
    result = _result_with_chip()
    result.dashboard["data_perspective"].pop("chip_unavailable_reason")

    out = render("markdown", [result], summary_only=False)

    assert out is not None
    assert "52.0%" in out
    assert "8.50%" in out
    assert "健康" in out
