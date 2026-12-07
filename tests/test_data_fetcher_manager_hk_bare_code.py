# -*- coding: utf-8 -*-
"""Regression tests for ``DataFetcherManager`` HK bare-code routing.

Closes review blocker ``OR-COR-bfddfd66`` on PR #2097 / issue #2091:
the previous fix only patched ``YfinanceFetcher._convert_stock_code`` so
``0001`` / ``0941`` round-tripped to ``.HK`` at the helper layer, but
``data_provider/base.py::_is_hk_market()`` still only treated 5-digit
bare numeric codes as HK. The manager layer therefore kept routing
4-digit bare codes through the A-share provider chain
(``AkshareFetcher`` → ``stock_zh_a_hist``, ``BaostockFetcher`` →
``sz.0001``, ``TushareFetcher`` → ``0001.SZ``), so issue #2091 was not
actually closed on the main call path.

These tests pin the manager-level contract: 4-digit bare HK codes must
be detected as HK at the routing layer and only fan out to HK-capable
daily fetchers (``FutuFetcher`` / ``LongbridgeFetcher`` /
``YfinanceFetcher``), never to fetchers that do not support HK (the
US-only ``FinnhubFetcher`` / ``AlphaVantageFetcher``). The mainland
A-share fetchers were removed together with mainland market support.
"""

import pytest
from unittest.mock import patch

import pandas as pd

from data_provider.base import (
    BaseFetcher,
    DataFetchError,
    DataFetcherManager,
    _is_hk_market,
)


class _FakeFetcher(BaseFetcher):
    """Lightweight fetcher stub matching the real daily-data contract."""

    def __init__(self, name: str, should_fail: bool = False) -> None:
        self.name = name
        # Priority only matters for the manager's stable ordering; keep
        # non-HK fetchers at lower numeric priority so the HK filter is
        # the only thing keeping them out of the HK chain.
        self.priority = {"FinnhubFetcher": 0, "AlphaVantageFetcher": 1,
                         "FutuFetcher": 2, "LongbridgeFetcher": 3,
                         "YfinanceFetcher": 4}.get(name, 5)
        self.calls: list[str] = []
        self.should_fail = should_fail

    def _fetch_raw_data(self, stock_code: str, start_date: str, end_date: str) -> pd.DataFrame:
        raise NotImplementedError

    def _normalize_data(self, df: pd.DataFrame, stock_code: str) -> pd.DataFrame:
        raise NotImplementedError

    def get_daily_data(self, stock_code, start_date=None, end_date=None, days=30):
        self.calls.append(stock_code)
        if self.should_fail:
            raise DataFetchError(f"{self.name} should not be called for {stock_code}")
        return pd.DataFrame(
            {
                "date": [pd.Timestamp("2026-07-25")],
                "open": [1.0],
                "high": [1.0],
                "low": [1.0],
                "close": [1.0],
                "volume": [100],
                "amount": [100.0],
                "pct_chg": [0.0],
            }
        )


class TestIsHkMarketAcceptsFourDigitBareCodes:
    """``_is_hk_market`` must accept 4-digit bare numeric codes as HK."""

    def test_four_digit_bare_hk(self) -> None:
        # 长和 0001 / 中国移动 0941 — issue #2091 core examples
        assert _is_hk_market("0001") is True
        assert _is_hk_market("0941") is True

    def test_four_digit_with_padding_preserved(self) -> None:
        # 0078 -> 78 — still HK (4 leading-zero-padded digit)
        assert _is_hk_market("0078") is True

    def test_five_digit_bare_hk_unchanged(self) -> None:
        assert _is_hk_market("00700") is True
        assert _is_hk_market("02513") is True

    def test_six_digit_a_share_not_hk(self) -> None:
        # A股 / BSE 6 位数字仍必须判为非港股
        assert _is_hk_market("600519") is False
        assert _is_hk_market("000001") is False
        assert _is_hk_market("300750") is False
        assert _is_hk_market("920019") is False
        assert _is_hk_market("159915") is False

    def test_hk_prefix_four_digit_unchanged(self) -> None:
        assert _is_hk_market("HK0001") is True
        assert _is_hk_market("hk00700") is True

    def test_hk_suffix_four_digit_unchanged(self) -> None:
        assert _is_hk_market("0001.HK") is True
        assert _is_hk_market("0700.HK") is True


class TestManagerRoutesFourDigitBareHkAwayFromNonHkFetchers:
    """``DataFetcherManager.get_daily_data("0001")`` must skip non-HK fetchers."""

    @patch("data_provider.base.record_provider_run_started")
    @patch("data_provider.base.record_provider_run")
    def test_four_digit_bare_hk_does_not_hit_non_hk_fetchers(
        self, _record_run, _record_started
    ) -> None:
        # US-only fetchers — they MUST NOT receive the call once the manager
        # routes by market. Use should_fail=True so any leak raises loudly.
        finnhub = _FakeFetcher("FinnhubFetcher", should_fail=True)
        alphavantage = _FakeFetcher("AlphaVantageFetcher", should_fail=True)
        # HK-capable fetchers
        futu = _FakeFetcher("FutuFetcher")
        longbridge = _FakeFetcher("LongbridgeFetcher")
        yfinance = _FakeFetcher("YfinanceFetcher")

        manager = DataFetcherManager(
            fetchers=[finnhub, alphavantage, futu, longbridge, yfinance]
        )

        df, source = manager.get_daily_data("0001")

        assert not df.empty
        # Futu / Longbridge / Yfinance are all HK-capable; the stable order
        # picks the first one, the contract under test is "NOT the US-only
        # fetchers".
        assert source in {"FutuFetcher", "LongbridgeFetcher", "YfinanceFetcher"}
        assert finnhub.calls == []
        assert alphavantage.calls == []
        # HK-capable fetcher actually received the call
        hk_capable_calls = futu.calls + longbridge.calls + yfinance.calls
        assert hk_capable_calls == ["0001"]

    @patch("data_provider.base.record_provider_run_started")
    @patch("data_provider.base.record_provider_run")
    def test_four_digit_bare_hk_uses_yfinance_when_futu_longbridge_unavailable(
        self, _record_run, _record_started
    ) -> None:
        # When only YfinanceFetcher is available (Futu/Longbridge not
        # configured), the manager still routes 4-digit bare HK to it
        # instead of the US-only fetchers.
        finnhub = _FakeFetcher("FinnhubFetcher", should_fail=True)
        alphavantage = _FakeFetcher("AlphaVantageFetcher", should_fail=True)
        yfinance = _FakeFetcher("YfinanceFetcher")

        manager = DataFetcherManager(fetchers=[finnhub, alphavantage, yfinance])

        df, source = manager.get_daily_data("0941")

        assert source == "YfinanceFetcher"
        assert not df.empty
        assert yfinance.calls == ["0941"]
        assert finnhub.calls == []
        assert alphavantage.calls == []


class TestManagerRoutesFiveDigitBareHkUnchanged:
    """5-digit bare HK codes must keep their pre-fix behavior (regression)."""

    @patch("data_provider.base.record_provider_run_started")
    @patch("data_provider.base.record_provider_run")
    def test_five_digit_bare_hk_still_skips_non_hk_fetchers(
        self, _record_run, _record_started
    ) -> None:
        finnhub = _FakeFetcher("FinnhubFetcher", should_fail=True)
        alphavantage = _FakeFetcher("AlphaVantageFetcher", should_fail=True)
        yfinance = _FakeFetcher("YfinanceFetcher")

        manager = DataFetcherManager(fetchers=[finnhub, alphavantage, yfinance])

        df, source = manager.get_daily_data("00700")

        assert source == "YfinanceFetcher"
        assert not df.empty
        assert yfinance.calls == ["00700"]
        assert finnhub.calls == []
        assert alphavantage.calls == []


class TestManagerRejectsSixDigitAShareCodes:
    """6-digit numeric codes are mainland A-share forms and are rejected
    before any fetcher is called."""

    def test_six_digit_a_share_is_rejected_before_any_fetcher(self) -> None:
        from src.services.market_symbol_utils import UnsupportedMarketError

        futu = _FakeFetcher("FutuFetcher")
        longbridge = _FakeFetcher("LongbridgeFetcher")
        yfinance = _FakeFetcher("YfinanceFetcher")

        manager = DataFetcherManager(fetchers=[futu, longbridge, yfinance])

        with pytest.raises(UnsupportedMarketError):
            manager.get_daily_data("600519")

        assert futu.calls == longbridge.calls == yfinance.calls == []


class TestIsHkStockCodeContract:
    """``is_hk_stock_code`` (the shared helper that replaced the deleted
    ``AkshareFetcher._is_hk_code``) must agree with manager-level
    ``_is_hk_market`` for 4-digit bare HK codes, so a future tightening of
    the helper cannot reintroduce the manager-vs-helper mismatch that
    originally kept issue #2091 open.
    """

    def test_four_digit_bare_hk_accepted(self) -> None:
        from src.services.market_symbol_utils import is_hk_stock_code

        # 长和 0001 / 中国移动 0941 — issue #2091 core 4-digit examples
        assert is_hk_stock_code("0001") is True
        assert is_hk_stock_code("0941") is True

    def test_five_digit_bare_hk_unchanged(self) -> None:
        from src.services.market_symbol_utils import is_hk_stock_code

        assert is_hk_stock_code("00700") is True
        assert is_hk_stock_code("02513") is True

    def test_six_digit_bare_is_not_hk(self) -> None:
        from src.services.market_symbol_utils import is_hk_stock_code

        # 6 位裸数字是陆股形态（已由入口闸门拒绝），绝不能被误判为港股
        assert is_hk_stock_code("600519") is False
        assert is_hk_stock_code("000001") is False

    def test_prefixed_and_suffixed_four_digit_hk(self) -> None:
        from src.services.market_symbol_utils import is_hk_stock_code

        assert is_hk_stock_code("HK0001") is True
        assert is_hk_stock_code("hk0001") is True
        assert is_hk_stock_code("0001.HK") is True
        assert is_hk_stock_code("0001.hk") is True
