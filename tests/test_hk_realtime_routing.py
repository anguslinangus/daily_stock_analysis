# -*- coding: utf-8 -*-
"""
Regression tests for Hong Kong realtime quote routing.
"""

import sys
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

if "litellm" not in sys.modules:
    sys.modules["litellm"] = MagicMock()
if "json_repair" not in sys.modules:
    sys.modules["json_repair"] = MagicMock()

from data_provider.base import DataFetcherManager
from data_provider.realtime_types import RealtimeSource, UnifiedRealtimeQuote


class _DummyFetcher:
    def __init__(self, name: str, priority: int, result=None):
        self.name = name
        self.priority = priority
        self.result = result
        self.calls = []

    def get_realtime_quote(self, *args, **kwargs):
        self.calls.append((args, kwargs))
        return self.result


class TestHKRealtimeRouting(unittest.TestCase):
    """HK realtime lookup only uses Futu, Longbridge and YFinance."""

    @patch("data_provider.futu_fetcher.FutuFetcher.has_configured_endpoint", return_value=False)
    @patch("src.config.get_config")
    def test_manager_routes_hk_suffix_through_default_priority_once(self, mock_get_config, mock_has_ep):
        """Default HK priority is futu,longbridge,yfinance; no other source is tried."""
        mock_get_config.return_value = SimpleNamespace(enable_realtime_quote=True)

        finnhub = _DummyFetcher("FinnhubFetcher", 0, result={"should": "not be called"})
        longbridge = _DummyFetcher("LongbridgeFetcher", 1, result=None)
        yfinance = _DummyFetcher("YfinanceFetcher", 2, result=None)

        manager = DataFetcherManager(fetchers=[finnhub, longbridge, yfinance])
        quote = manager.get_realtime_quote("1810.HK")

        self.assertIsNone(quote)
        self.assertEqual(longbridge.calls, [(("HK01810",), {})])
        self.assertEqual(yfinance.calls, [(("HK01810",), {})])
        self.assertEqual(finnhub.calls, [])

    @patch("data_provider.futu_fetcher.FutuFetcher.has_configured_endpoint", return_value=True)
    @patch("src.config.get_config")
    def test_legacy_akshare_token_is_ignored_with_one_warning(self, mock_get_config, mock_has_ep):
        """futu,akshare,yfinance routes Futu -> YFinance and warns once about akshare."""
        import src.config as config_module

        mock_get_config.return_value = SimpleNamespace(
            enable_realtime_quote=True,
            futu_hk_realtime_source_priority="futu,akshare,yfinance",
        )
        futu = _DummyFetcher("FutuFetcher", 0, result=None)
        yfinance_quote = UnifiedRealtimeQuote(
            code="HK01810", name="小米集团-W", source=RealtimeSource.FALLBACK, price=20.5,
        )
        yfinance = _DummyFetcher("YfinanceFetcher", 1, result=yfinance_quote)

        manager = DataFetcherManager(fetchers=[futu, yfinance])
        with patch.object(config_module, "_legacy_hk_realtime_source_warned", False):
            with self.assertLogs("src.config", level="WARNING") as captured:
                quote = manager.get_realtime_quote("HK01810")
                manager.get_realtime_quote("HK01810")

        self.assertIs(quote, yfinance_quote)
        self.assertEqual(len(futu.calls), 2)
        self.assertEqual(len(yfinance.calls), 2)
        akshare_warnings = [line for line in captured.output if "akshare" in line]
        self.assertEqual(len(akshare_warnings), 1)
        self.assertEqual(quote.fallback_from, "futu")
        self.assertEqual(quote.source_role, "fallback")
        self.assertEqual(quote.source_provider, "yfinance")

    @patch("data_provider.futu_fetcher.FutuFetcher.has_configured_endpoint", return_value=True)
    @patch("src.config.get_config")
    def test_manager_routes_hk_through_configured_futu_priority(self, mock_get_config, mock_has_ep):
        mock_get_config.return_value = SimpleNamespace(
            enable_realtime_quote=True,
            futu_hk_realtime_source_priority="futu,yfinance",
        )
        futu_quote = MagicMock()
        futu_quote.has_basic_data.return_value = True
        futu = _DummyFetcher("FutuFetcher", 0, result=futu_quote)
        yfinance = _DummyFetcher("YfinanceFetcher", 1, result=None)

        manager = DataFetcherManager(fetchers=[futu, yfinance])
        quote = manager.get_realtime_quote("HK01810")

        self.assertIs(quote, futu_quote)
        self.assertEqual(len(futu.calls), 1)
        self.assertEqual(yfinance.calls, [])

    @patch("data_provider.futu_fetcher.FutuFetcher.has_configured_endpoint", return_value=True)
    @patch("src.config.get_config")
    def test_manager_falls_back_from_futu_to_yfinance(self, mock_get_config, mock_has_ep):
        mock_get_config.return_value = SimpleNamespace(
            enable_realtime_quote=True,
            futu_hk_realtime_source_priority="futu,yfinance",
        )
        futu = _DummyFetcher("FutuFetcher", 0, result=None)
        yfinance_quote = MagicMock()
        yfinance_quote.has_basic_data.return_value = True
        yfinance = _DummyFetcher("YfinanceFetcher", 1, result=yfinance_quote)

        manager = DataFetcherManager(fetchers=[futu, yfinance])
        quote = manager.get_realtime_quote("HK01810")

        self.assertIs(quote, yfinance_quote)
        self.assertEqual(len(futu.calls), 1)
        self.assertEqual(yfinance.calls, [(("HK01810",), {})])
        # 首选源 Futu 失败、次源 YFinance 接管时，应保留 fallback_from 元数据。
        self.assertEqual(getattr(quote, "fallback_from", None), "futu")

    @patch("data_provider.futu_fetcher.FutuFetcher.has_configured_endpoint", return_value=False)
    @patch("src.config.get_config")
    def test_manager_skips_unconfigured_futu_without_fallback_from(self, mock_get_config, mock_has_ep):
        """An unconfigured Futu source must be skipped, not recorded as the failed primary.

        With FUTU_OPEND_HOST unset, the default HK priority
        (futu,longbridge,yfinance) must not treat the never-enabled
        futu source as a failed primary: the first successfully enabled
        source's quote should carry no fallback_from at all.
        """
        mock_get_config.return_value = SimpleNamespace(
            enable_realtime_quote=True,
            futu_hk_realtime_source_priority="futu,yfinance",
        )
        futu = _DummyFetcher("FutuFetcher", 0, result=None)
        yfinance_quote = MagicMock()
        yfinance_quote.has_basic_data.return_value = True
        yfinance = _DummyFetcher("YfinanceFetcher", 1, result=yfinance_quote)

        manager = DataFetcherManager(fetchers=[futu, yfinance])
        enrich = MagicMock(return_value=yfinance_quote)
        manager._enrich_realtime_quote = enrich
        quote = manager.get_realtime_quote("HK01810")

        self.assertIs(quote, yfinance_quote)
        # futu is skipped entirely: never called, never recorded as fallback.
        self.assertEqual(futu.calls, [])
        self.assertEqual(yfinance.calls, [(("HK01810",), {})])
        self.assertEqual(enrich.call_args.kwargs.get("fallback_from"), None)

    @patch("data_provider.futu_fetcher.FutuFetcher.has_configured_endpoint", return_value=True)
    @patch("src.config.get_config")
    def test_manager_supplements_partial_futu_quote_from_yfinance(self, mock_get_config, mock_has_ep):
        """A partial first-source quote should be supplemented by later sources."""
        mock_get_config.return_value = SimpleNamespace(
            enable_realtime_quote=True,
            futu_hk_realtime_source_priority="futu,yfinance",
            realtime_cache_ttl=None,
        )
        futu_quote = MagicMock()
        futu_quote.has_basic_data.return_value = True
        for field in DataFetcherManager._SUPPLEMENT_FIELDS:
            setattr(futu_quote, field, None)
        futu = _DummyFetcher("FutuFetcher", 0, result=futu_quote)

        yfinance_quote = MagicMock()
        yfinance_quote.has_basic_data.return_value = True
        for field in DataFetcherManager._SUPPLEMENT_FIELDS:
            setattr(yfinance_quote, field, 1.86)
        yfinance = _DummyFetcher("YfinanceFetcher", 1, result=yfinance_quote)

        manager = DataFetcherManager(fetchers=[futu, yfinance])
        quote = manager.get_realtime_quote("HK00700")

        self.assertIs(quote, futu_quote)
        for field in DataFetcherManager._SUPPLEMENT_FIELDS:
            self.assertEqual(getattr(quote, field), 1.86, field)
        self.assertEqual(len(futu.calls), 1)
        self.assertEqual(yfinance.calls, [(("HK00700",), {})])

    @patch("data_provider.futu_fetcher.FutuFetcher.has_configured_endpoint", return_value=True)
    @patch("src.config.get_config")
    def test_manager_does_not_supplement_when_primary_is_complete(self, mock_get_config, mock_has_ep):
        """A complete first-source quote should not trigger extra source calls."""
        mock_get_config.return_value = SimpleNamespace(
            enable_realtime_quote=True,
            futu_hk_realtime_source_priority="futu,yfinance",
            realtime_cache_ttl=None,
        )
        futu_quote = MagicMock()
        futu_quote.has_basic_data.return_value = True
        for field in DataFetcherManager._SUPPLEMENT_FIELDS:
            setattr(futu_quote, field, 1.0)
        futu = _DummyFetcher("FutuFetcher", 0, result=futu_quote)
        yfinance = _DummyFetcher("YfinanceFetcher", 1, result=None)

        manager = DataFetcherManager(fetchers=[futu, yfinance])
        quote = manager.get_realtime_quote("HK00700")

        self.assertIs(quote, futu_quote)
        self.assertEqual(len(futu.calls), 1)
        self.assertEqual(yfinance.calls, [])
