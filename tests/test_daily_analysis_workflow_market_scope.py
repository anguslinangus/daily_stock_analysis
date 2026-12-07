# -*- coding: utf-8 -*-
"""Daily Actions workflow no longer wires mainland A-share sources or defaults."""

from __future__ import annotations

from pathlib import Path

import yaml


WORKFLOW = Path(__file__).resolve().parents[1] / ".github/workflows/00-daily-analysis.yml"

REMOVED_ENV_PREFIXES = (
    "TUSHARE_",
    "TICKPLUS_",
    "TICKFLOW_",
    "MX_",
    "PYTDX_",
    "EFINANCE_",
    "AKSHARE_",
)
REMOVED_ENV_KEYS = {
    "ENABLE_CHIP_DISTRIBUTION",
    "ENABLE_EASTMONEY_PATCH",
    "REALTIME_SOURCE_PRIORITY",
    "SNAPSHOT_SOURCE_PRIORITY",
    "PREFETCH_REALTIME_QUOTES",
}


def _analysis_step() -> dict:
    workflow = yaml.safe_load(WORKFLOW.read_text(encoding="utf-8"))
    return next(s for s in workflow["jobs"]["analyze"]["steps"] if s.get("name") == "执行股票分析")


def test_daily_workflow_drops_removed_a_share_env_keys() -> None:
    env = _analysis_step()["env"]
    leftovers = sorted(
        key for key in env
        if key in REMOVED_ENV_KEYS or key.startswith(REMOVED_ENV_PREFIXES)
    )
    assert leftovers == []


def test_daily_workflow_defaults_to_us_market() -> None:
    step = _analysis_step()
    assert step["env"]["MARKET_REVIEW_REGION"].endswith("|| 'us' }}")
    assert 'export STOCK_LIST="AAPL"' in step["run"]
    assert "600519" not in step["run"]
    assert "A股" not in step["run"]
