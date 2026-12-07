# -*- coding: utf-8 -*-
"""Story 1.5 — index realtime quote routing regression tests.

Covers the smoke-found contract violations (2026-08-26 network smoke):
- registered mainland index codes (``sh000016``) are rejected before any
  provider call instead of being stripped into the stock path (mainland
  A-share support was removed).
- US index quotes never fall back to Longbridge.
- history code candidates must keep the index canonical bucket.
- ``_augment_historical_with_realtime`` must use the caller-provided market.
"""

from __future__ import annotations

import unittest
from datetime import date, datetime
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pandas as pd

from data_provider.base import DataFetcherManager
from data_provider.realtime_types import RealtimeSource, UnifiedRealtimeQuote
from src.services.market_symbol_utils import UnsupportedMarketError
from src.core.pipeline import StockAnalysisPipeline


def _quote(code: str, price: float = 3000.0) -> UnifiedRealtimeQuote:
    return UnifiedRealtimeQuote(
        code=code,
        name="上证50",
        price=price,
        change_pct=1.0,
        source=RealtimeSource.FALLBACK,
    )


class IndexRealtimeRoutingTestCase(unittest.TestCase):
    def _manager(self, fetchers):
        return DataFetcherManager(fetchers=fetchers)

    def _config(self, priority="tencent,akshare_sina,efinance,akshare_em"):
        return SimpleNamespace(
            enable_realtime_quote=True,
            realtime_source_priority=priority,
            realtime_cache_ttl=600,
        )


    def test_us_index_does_not_fallback_to_longbridge(self):
        yfinance = MagicMock()
        yfinance.name = "YfinanceFetcher"
        yfinance.priority = 4
        yfinance.is_available_for_request.return_value = True
        yfinance.get_realtime_quote.return_value = None

        longbridge = MagicMock()
        longbridge.name = "LongbridgeFetcher"
        longbridge.priority = 5
        longbridge.is_available_for_request.return_value = True
        longbridge.get_realtime_quote.return_value = _quote("SPX")

        manager = self._manager([yfinance, longbridge])
        with patch("src.config.get_config", return_value=self._config()):
            quote = manager.get_realtime_quote("SPX")

        self.assertIsNone(quote)
        yfinance.get_realtime_quote.assert_called_once_with("SPX")
        longbridge.get_realtime_quote.assert_not_called()

    def test_registered_mainland_index_is_rejected_before_providers(self):
        yfinance = MagicMock()
        yfinance.name = "YfinanceFetcher"
        yfinance.priority = 4
        manager = self._manager([yfinance])
        with patch("src.config.get_config", return_value=self._config()):
            with self.assertRaises(UnsupportedMarketError) as ctx:
                manager.get_realtime_quote("sh000016")

        self.assertEqual(ctx.exception.error_code, "unsupported_market_cn")
        yfinance.get_realtime_quote.assert_not_called()


class HistoryCodeCandidatesIndexTestCase(unittest.TestCase):
    def test_index_canonical_bucket_preserved(self):
        from src.services.history_loader import _history_code_candidates as hc

        candidates, normalized = hc("sh000016")
        self.assertEqual(normalized, "sh000016")
        self.assertIn("sh000016", candidates)

        candidates, normalized = hc("csi930955")
        self.assertEqual(normalized, "csi930955")
        self.assertIn("csi930955", candidates)

    def test_stock_candidates_unchanged(self):
        from src.services.history_loader import _history_code_candidates as hc

        _, normalized = hc("600519")
        self.assertEqual(normalized, "600519")
        _, normalized = hc("1810.HK")
        self.assertEqual(normalized, "HK01810")

    def test_data_tools_candidates_preserve_index_canonical(self):
        from src.agent.tools.data_tools import _history_code_candidates as dc

        _, normalized = dc("sh000016")
        self.assertEqual(normalized, "sh000016")
        _, normalized = dc("csi930955")
        self.assertEqual(normalized, "csi930955")


class AugmentRealtimeIndexMarketTestCase(unittest.TestCase):
    def test_index_market_passed_avoids_market_for_stock(self):
        pipeline = StockAnalysisPipeline.__new__(StockAnalysisPipeline)
        pipeline.config = SimpleNamespace(enable_realtime_technical_indicators=True)
        df = pd.DataFrame(
            [
                {
                    "code": "csi930955",
                    "date": date(2026, 8, 25),
                    "open": 100.0,
                    "high": 101.0,
                    "low": 99.0,
                    "close": 100.5,
                    "volume": 100,
                    "amount": 0,
                    "pct_chg": 0,
                }
            ]
        )
        quote = SimpleNamespace(
            price=101.0,
            open_price=100.0,
            high=102.0,
            low=99.0,
            volume=200,
            amount=None,
            change_pct=1.0,
            pre_close=None,
        )
        with patch("src.core.pipeline.is_market_open", return_value=True), patch(
            "src.core.pipeline.get_market_now",
            return_value=datetime(2026, 8, 26, 15, 0),
        ) as mock_now, patch(
            "src.core.pipeline.get_market_for_stock", return_value=None
        ) as mock_market:
            result = pipeline._augment_historical_with_realtime(
                df, quote, "csi930955", market="cn"
            )
        self.assertEqual(len(result), 2)
        mock_market.assert_not_called()
        mock_now.assert_called_once_with("cn")


if __name__ == "__main__":
    unittest.main()
