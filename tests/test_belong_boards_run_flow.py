# -*- coding: utf-8 -*-
"""Regression tests for belong-board run-flow diagnostics."""

from src.services.run_diagnostics import (
    activate_run_diagnostic_context,
    current_diagnostic_snapshot,
    reset_run_diagnostic_context,
)
from data_provider.base import DataFetcherManager


class _BoardFetcher:
    def __init__(self, name: str, result):
        self.name = name
        self.priority = 0
        self._result = result
        self.calls = 0

    def get_belong_board(self, _stock_code: str):
        self.calls += 1
        return self._result


class _FailingBoardFetcher(_BoardFetcher):
    def __init__(self, name: str, error: Exception):
        super().__init__(name, [])
        self._error = error

    def get_belong_board(self, _stock_code: str):
        self.calls += 1
        raise self._error


def _capture_belong_board_run(manager: DataFetcherManager):
    flow_events = []
    token = activate_run_diagnostic_context(
        trace_id="trace-boards",
        task_id="task-boards",
        query_id="query-boards",
        stock_code="600519",
        trigger_source="api",
        event_sink=flow_events.append,
    )
    try:
        boards = manager.get_belong_boards("600519")
        diagnostics = current_diagnostic_snapshot()
    finally:
        reset_run_diagnostic_context(token)
    return boards, diagnostics, flow_events


