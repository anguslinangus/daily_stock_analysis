# -*- coding: utf-8 -*-
"""`GET /api/v1/stocks/{code}/history?days=` range contract (K-line 3Y/5Y)."""

from __future__ import annotations

import math
import os
import sys
import tempfile
import types
from datetime import date, datetime, timedelta
from pathlib import Path
from unittest.mock import MagicMock, patch

import pandas as pd
from fastapi.testclient import TestClient

import src.auth as auth
from api.app import create_app
from data_provider.base import BaseFetcher
from src.config import Config
from src.services.stock_service import StockService
from src.storage import DatabaseManager

# 5Y (1260 bars) + MA warm-up (30) as requested by the Web K-line chart.
FIVE_YEAR_REQUEST = 1290


def _bars(count: int, end: date = date(2026, 12, 9)) -> pd.DataFrame:
    days = pd.bdate_range(end=end, periods=count)
    return pd.DataFrame({
        "date": days.date,
        "open": [100.0 + i for i in range(count)],
        "high": [101.0 + i for i in range(count)],
        "low": [99.0 + i for i in range(count)],
        "close": [100.5 + i for i in range(count)],
        "volume": [1000.0] * count,
        "amount": [1.0e5] * count,
        "pct_chg": [0.5] * count,
    })


def _service_with(df: pd.DataFrame) -> tuple[StockService, MagicMock]:
    manager = MagicMock()
    manager.get_daily_data.return_value = (df, "YfinanceFetcher")
    manager.get_stock_name.return_value = "Apple"
    return StockService(), manager


def test_history_returns_at_most_days_bars_newest_last() -> None:
    service, manager = _service_with(_bars(1800))
    with patch("data_provider.base.DataFetcherManager", return_value=manager):
        result = service.get_history_data("AAPL", days=FIVE_YEAR_REQUEST)

    manager.get_daily_data.assert_called_once_with("AAPL", days=FIVE_YEAR_REQUEST)
    rows = result["data"]
    assert len(rows) == FIVE_YEAR_REQUEST
    assert rows[-1]["date"] == "2026-12-09"
    assert rows[0]["date"] < rows[-1]["date"]


def test_history_returns_every_bar_of_a_short_listing() -> None:
    service, manager = _service_with(_bars(125))
    with patch("data_provider.base.DataFetcherManager", return_value=manager):
        result = service.get_history_data("SPCX", days=FIVE_YEAR_REQUEST)

    assert len(result["data"]) == 125


def test_fetcher_date_window_covers_the_requested_trading_bars() -> None:
    calls: list[tuple[str, str]] = []

    class RecordingFetcher(BaseFetcher):
        name = "RecordingFetcher"

        def _fetch_raw_data(self, stock_code, start_date, end_date):
            calls.append((start_date, end_date))
            return pd.DataFrame()

        def _normalize_data(self, df, stock_code):
            return df

    RecordingFetcher.allow_empty_daily_data = True
    RecordingFetcher().get_daily_data("AAPL", end_date="2026-12-09", days=2000)

    start, end = (datetime.strptime(value, "%Y-%m-%d").date() for value in calls[0])
    # HK has the fewest sessions (~245 a year): the calendar window must still hold 2000 bars.
    assert (end - start).days >= math.ceil(2000 * 365 / 245)


def test_yfinance_downloads_from_the_requested_start() -> None:
    from data_provider.yfinance_fetcher import YfinanceFetcher

    fake_yf = types.ModuleType("yfinance")
    fake_yf.download = MagicMock(return_value=_bars(3).set_index("date")[["open", "high", "low", "close", "volume"]])
    with patch.dict(sys.modules, {"yfinance": fake_yf}):
        YfinanceFetcher()._fetch_raw_data("AAPL", "2016-01-27", "2026-12-09")

    kwargs = fake_yf.download.call_args.kwargs
    assert kwargs["start"] == "2016-01-27"
    assert kwargs["end"] == "2026-12-10"


def test_futu_reads_every_page_of_a_long_range() -> None:
    from data_provider import futu_fetcher

    def page(start: int, count: int) -> pd.DataFrame:
        days = pd.bdate_range("2020-01-01", periods=start + count)[start:]
        return pd.DataFrame({
            "time_key": days.strftime("%Y-%m-%d 00:00:00"),
            "open": 1.0, "high": 1.0, "low": 1.0, "close": 1.0, "volume": 1, "turnover": 1.0,
        })

    ctx = MagicMock()
    ctx.request_history_kline.side_effect = [(0, page(0, 1000), "next"), (0, page(1000, 500), None)]
    fake_futu = types.ModuleType("futu")
    fake_futu.RET_OK = 0
    fake_futu.KLType = types.SimpleNamespace(K_DAY="K_DAY")
    fake_futu.AuType = types.SimpleNamespace(NONE="None")

    fetcher = futu_fetcher.FutuFetcher.__new__(futu_fetcher.FutuFetcher)
    with patch.dict(sys.modules, {"futu": fake_futu}), patch.object(fetcher, "_get_ctx", return_value=ctx):
        df = fetcher._fetch_raw_data("HK00700", "2019-12-01", "2026-12-09")

    assert len(df) == 1500
    assert ctx.request_history_kline.call_count == 2
    assert ctx.request_history_kline.call_args_list[0].kwargs["page_req_key"] is None
    assert ctx.request_history_kline.call_args_list[1].kwargs["page_req_key"] == "next"
    assert df["date"].iloc[-1] > df["date"].iloc[0]


def test_longbridge_splits_a_long_range_into_windows_and_keeps_every_bar() -> None:
    from data_provider.longbridge_fetcher import LongbridgeFetcher

    def candles(start: date, end: date):
        out = []
        day = start
        while day <= end:
            if day.weekday() < 5:
                out.append(types.SimpleNamespace(
                    timestamp=datetime(day.year, day.month, day.day),
                    open=1, high=1, low=1, close=1, volume=1, turnover=1,
                ))
            day += timedelta(days=1)
        return out

    fetcher = LongbridgeFetcher()
    fetcher._available = True
    ctx = MagicMock()
    ctx.history_candlesticks_by_date.side_effect = lambda symbol, period, adjust, start, end: candles(start, end)
    fetcher._ctx = ctx

    df = fetcher._fetch_raw_data("AAPL", "2019-12-01", "2026-12-09")

    windows = [(c.args[3], c.args[4]) for c in ctx.history_candlesticks_by_date.call_args_list]
    assert len(windows) > 1
    assert windows[0][0] == date(2019, 12, 1)
    assert windows[-1][1] == date(2026, 12, 9)
    assert all((end - start).days < 1000 for start, end in windows)
    assert all(nxt[0] == prev[1] + timedelta(days=1) for prev, nxt in zip(windows, windows[1:]))
    assert df["date"].is_unique
    assert df["date"].is_monotonic_increasing
    assert len(df) == len(candles(date(2019, 12, 1), date(2026, 12, 9)))


def test_longbridge_short_range_is_one_request() -> None:
    from data_provider.longbridge_fetcher import LongbridgeFetcher

    fetcher = LongbridgeFetcher()
    fetcher._available = True
    ctx = MagicMock()
    ctx.history_candlesticks_by_date.return_value = []
    fetcher._ctx = ctx

    fetcher._fetch_raw_data("AAPL", "2025-12-09", "2026-12-09")

    assert ctx.history_candlesticks_by_date.call_count == 1


def _reset_auth_globals() -> None:
    auth._auth_enabled = None
    auth._session_secret = None
    auth._password_hash_salt = None
    auth._password_hash_stored = None
    auth._rate_limit = {}


def test_history_endpoint_accepts_up_to_2000_days_and_rejects_more() -> None:
    _reset_auth_globals()
    with tempfile.TemporaryDirectory() as temp_dir:
        try:
            os.environ["DATABASE_PATH"] = str(Path(temp_dir) / "history.db")
            os.environ["ADMIN_AUTH_ENABLED"] = "false"
            Config.reset_instance()
            DatabaseManager.reset_instance()
            client = TestClient(create_app(static_dir=Path(temp_dir) / "empty-static"))
            with patch(
                "api.v1.endpoints.stocks.StockService.get_history_data",
                return_value={"stock_code": "AAPL", "stock_name": "Apple", "data": []},
            ) as get_history:
                ok = client.get("/api/v1/stocks/AAPL/history", params={"days": 2000})
                five_year = client.get("/api/v1/stocks/AAPL/history", params={"days": FIVE_YEAR_REQUEST})
                too_many = client.get("/api/v1/stocks/AAPL/history", params={"days": 2001})

            assert ok.status_code == 200, ok.text
            assert five_year.status_code == 200, five_year.text
            assert too_many.status_code == 422
            assert [c.kwargs["days"] for c in get_history.call_args_list] == [2000, FIVE_YEAR_REQUEST]
        finally:
            DatabaseManager.reset_instance()
            Config.reset_instance()
            os.environ.pop("DATABASE_PATH", None)
            os.environ.pop("ADMIN_AUTH_ENABLED", None)
            _reset_auth_globals()
