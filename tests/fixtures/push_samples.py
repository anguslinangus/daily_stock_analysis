# -*- coding: utf-8 -*-
"""Shared push-rendering samples (reduce signal) for golden output tests."""

from typing import Iterable, Optional

from src.analyzer import AnalysisResult

LEGACY_CHECKLIST = [
    "\u274c 检查项1：多头排列",
    "\u2705 检查项2：乖离率合理",
    "\u26a0\ufe0f 检查项3：量能配合",
]
NATIVE_CHECKLIST = ["\u25c6 检查项1：多头排列", "\u25a0 检查项2：乖离率合理", "\u25a1 检查项3：量能配合"]
WORD_CHECKLIST = ["不符：多头排列", "通过：乖离率合理", "待查：量能配合"]


def build_reduce_result(checklist: Optional[Iterable[str]] = None, report_language: str = "zh") -> AnalysisResult:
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
        report_language=report_language,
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
                "action_checklist": list(LEGACY_CHECKLIST if checklist is None else checklist),
            },
        },
    )
