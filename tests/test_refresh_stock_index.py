# -*- coding: utf-8 -*-
"""Tests for scripts.refresh_stock_index CSV-only refresh behavior."""

from __future__ import annotations

import importlib
import sys
from pathlib import Path
from unittest.mock import call, patch

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS_DIR = ROOT / "scripts"
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

refresh_stock_index = importlib.import_module("refresh_stock_index")


def test_main_regenerates_from_csv_without_fetch_by_default():
    with (
        patch.object(refresh_stock_index, "_run") as run,
        patch.object(refresh_stock_index, "_sync_static_index") as sync,
    ):
        exit_code = refresh_stock_index.main([])

    assert exit_code == 0
    assert run.call_args_list == [
        call(
            [
                sys.executable,
                "scripts/generate_index_from_csv.py",
                "--source",
                "tushare",
            ]
        )
    ]
    sync.assert_called_once_with()


def test_skip_fetch_flag_is_still_accepted():
    with (
        patch.object(refresh_stock_index, "_run") as run,
        patch.object(refresh_stock_index, "_sync_static_index"),
    ):
        exit_code = refresh_stock_index.main(["--skip-fetch"])

    assert exit_code == 0
    assert all(
        "fetch_tushare_stock_list.py" not in " ".join(c.args[0]) for c in run.call_args_list
    )
    assert run.call_count == 1


def test_tushare_fetch_script_is_removed():
    assert not (SCRIPTS_DIR / "fetch_tushare_stock_list.py").exists()
    assert not hasattr(refresh_stock_index, "_has_tushare_token")
