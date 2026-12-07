# -*- coding: utf-8 -*-
"""Market review output carries no emoji (project-native-marks)."""

from unittest import mock

from src.market_analyzer import MarketAnalyzer, MarketIndex, MarketOverview
from src.report_marks import EMOJI_RE


def _analyzer(color_scheme: str) -> MarketAnalyzer:
    ma = MarketAnalyzer.__new__(MarketAnalyzer)
    ma.config = mock.MagicMock(market_review_color_scheme=color_scheme, report_language="zh")
    ma.region = "cn"
    ma.profile = mock.MagicMock()
    return ma


def test_index_change_cell_is_signed_percentage_for_any_color_scheme():
    overview = MarketOverview(
        date="2026-01-02",
        indices=[
            MarketIndex(code="SPX", name="标普500", current=3300.0, change_pct=1.23),
            MarketIndex(code="IXIC", name="纳斯达克综合指数", current=10500.0, change_pct=-0.45),
        ],
    )
    for scheme in ("red_up", "green_up"):
        table = _analyzer(scheme)._build_indices_block(overview)
        assert "| 标普500 | 3300.00 | +1.23% |" in table
        assert "| 纳斯达克综合指数 | 10500.00 | -0.45% |" in table
        assert EMOJI_RE.findall(table) == []


def test_legacy_market_review_title_is_not_duplicated():
    import main

    notifier = mock.MagicMock()
    notifier.save_report_to_file.return_value = "reports/market_review.md"
    legacy_body = "# \U0001F3AF 大盘复盘\n\n## 今日大盘\n\n正文"
    main._save_reused_market_review_report(
        notifier,
        legacy_body,
        config=mock.MagicMock(report_language="zh"),
        trigger_source="test",
        region="cn",
    )
    saved = notifier.save_report_to_file.call_args.args[0]
    assert saved == legacy_body
    assert saved.count("大盘复盘") == 1


def test_plain_title_is_prepended_once_without_emoji():
    import main

    notifier = mock.MagicMock()
    main._save_reused_market_review_report(
        notifier,
        "## 今日大盘\n\n正文",
        config=mock.MagicMock(report_language="zh"),
        trigger_source="test",
        region="cn",
    )
    saved = notifier.save_report_to_file.call_args.args[0]
    assert saved.startswith("# 大盘复盘\n\n")
    assert EMOJI_RE.findall(saved) == []
