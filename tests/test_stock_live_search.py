# -*- coding: utf-8 -*-
"""Live stock search (yfinance Search fallback) — offline tests, yfinance mocked."""

import time

import pytest

from api.v1.endpoints.stocks import search_stocks_live
from src.services import stock_live_search as live


@pytest.fixture(autouse=True)
def _clear_cache():
    live.clear_live_search_cache()
    yield
    live.clear_live_search_cache()


def _quote(symbol, name="Name", quote_type="EQUITY", exchange="NMS", **extra):
    payload = {"symbol": symbol, "shortname": name, "quoteType": quote_type, "exchange": exchange}
    payload.update(extra)
    return payload


class _Fetcher:
    def __init__(self, quotes=None, exc=None, delay=0.0):
        self.quotes = quotes or []
        self.exc = exc
        self.delay = delay
        self.calls = []

    def __call__(self, query, max_results):
        self.calls.append((query, max_results))
        if self.delay:
            time.sleep(self.delay)
        if self.exc:
            raise self.exc
        return self.quotes


@pytest.mark.parametrize(
    "quote, expected",
    [
        (
            _quote("SPCX", longname="Space Exploration Technologies Corp."),
            {"canonical_code": "SPCX", "display_code": "SPCX", "name": "Space Exploration Technologies Corp.",
             "market": "US", "asset_type": "stock", "exchange": "NMS"},
        ),
        (
            _quote("LOFF", "Direxion Daily SpaceX Bull 2X E", quote_type="ETF", exchange="PCX"),
            {"canonical_code": "LOFF", "display_code": "LOFF", "name": "Direxion Daily SpaceX Bull 2X E",
             "market": "US", "asset_type": "etf", "exchange": "PCX"},
        ),
        (
            _quote("BRK-B", "Berkshire Hathaway", exchange="NYQ"),
            {"canonical_code": "BRK.B", "display_code": "BRK.B", "name": "Berkshire Hathaway",
             "market": "US", "asset_type": "stock", "exchange": "NYQ"},
        ),
        (
            _quote("0700.HK", "TENCENT", exchange="HKG", longname="Tencent Holdings Limited"),
            {"canonical_code": "00700.HK", "display_code": "00700", "name": "Tencent Holdings Limited",
             "market": "HK", "asset_type": "stock", "exchange": "HKG"},
        ),
        (
            _quote("7203.T", "TOYOTA MOTOR CORP", exchange="JPX"),
            {"canonical_code": "7203.T", "display_code": "7203.T", "name": "TOYOTA MOTOR CORP",
             "market": "JP", "asset_type": "stock", "exchange": "JPX"},
        ),
        (
            _quote("005930.ks", "Samsung Electronics", exchange="KSC"),
            {"canonical_code": "005930.KS", "display_code": "005930.KS", "name": "Samsung Electronics",
             "market": "KR", "asset_type": "stock", "exchange": "KSC"},
        ),
        (
            _quote("247540.KQ", "EcoPro BM", exchange="KOE"),
            {"canonical_code": "247540.KQ", "display_code": "247540.KQ", "name": "EcoPro BM",
             "market": "KR", "asset_type": "stock", "exchange": "KOE"},
        ),
        (
            _quote("2330.TW", "TAIWAN SEMICONDUCTOR MANUFACTUR", exchange="TAI"),
            {"canonical_code": "2330.TW", "display_code": "2330.TW", "name": "TAIWAN SEMICONDUCTOR MANUFACTUR",
             "market": "TW", "asset_type": "stock", "exchange": "TAI"},
        ),
        (
            _quote("6488.TWO", "GlobalWafers", exchange="TWO"),
            {"canonical_code": "6488.TWO", "display_code": "6488.TWO", "name": "GlobalWafers",
             "market": "TW", "asset_type": "stock", "exchange": "TWO"},
        ),
    ],
)
def test_map_yahoo_quote_per_market(quote, expected):
    assert live.map_yahoo_quote(quote) == expected


@pytest.mark.parametrize(
    "quote",
    [
        _quote("600519.SS", "KWEICHOW MOUTAI", exchange="SHH"),
        _quote("000001.SZ", "PING AN BANK", exchange="SHZ"),
        _quote("920748.BJ", "BSE CO", exchange="BJS"),
        _quote("600519", "KWEICHOW MOUTAI", exchange="NMS"),
    ],
)
def test_map_yahoo_quote_drops_mainland_a_shares(quote):
    assert live.map_yahoo_quote(quote) is None


@pytest.mark.parametrize(
    "quote",
    [
        _quote("SSPCX=F", "Space X Futures", quote_type="FUTURE", exchange="CME"),
        _quote("SPCX.TO", "SPACEX CDR", quote_type="ETF", exchange="TOR"),
        _quote("TSMC34.SA", "TAIWANSMFAC DRN", exchange="SAO"),
        _quote("TSMX-USD", "TSMC tokenized", quote_type="CRYPTOCURRENCY", exchange="CCC"),
        _quote("^GSPC", "S&P 500", quote_type="INDEX", exchange="SNP"),
        _quote("VFIAX", "Vanguard 500 Index Admiral", quote_type="MUTUALFUND", exchange="NAS"),
        _quote("ABCD", "Unknown venue", exchange="XYZ"),
        _quote("", "No symbol"),
        {"shortname": "missing symbol", "quoteType": "EQUITY", "exchange": "NMS"},
        "not-a-dict",
    ],
)
def test_map_yahoo_quote_drops_unsupported_quotes(quote):
    assert live.map_yahoo_quote(quote) is None


def test_map_yahoo_quote_falls_back_to_symbol_when_no_name():
    assert live.map_yahoo_quote({"symbol": "ANT", "quoteType": "EQUITY", "exchange": "NYQ"})["name"] == "ANT"


def test_search_filters_dedupes_and_limits():
    fetcher = _Fetcher([
        _quote("SPCX", "Space Exploration Technologies"),
        _quote("SSPCX=F", "Space X Futures", quote_type="FUTURE", exchange="CME"),
        _quote("600519.SS", "KWEICHOW MOUTAI", exchange="SHH"),
        _quote("LOFF", "Direxion", quote_type="ETF", exchange="PCX"),
        _quote("SPCX", "duplicate"),
        _quote("SPCF", "ProShares", quote_type="ETF", exchange="PCX"),
    ])

    items = live.search_live_stocks("spacex", limit=2, fetcher=fetcher)

    assert [item["canonical_code"] for item in items] == ["SPCX", "LOFF"]
    assert len(fetcher.calls) == 1


def test_search_short_or_blank_query_skips_provider():
    fetcher = _Fetcher([_quote("SPCX")])
    assert live.search_live_stocks("", fetcher=fetcher) == []
    assert live.search_live_stocks("   ", fetcher=fetcher) == []
    assert fetcher.calls == []


def test_search_caches_per_normalised_query():
    fetcher = _Fetcher([_quote("SPCX"), _quote("LOFF", quote_type="ETF", exchange="PCX")])

    first = live.search_live_stocks("SpaceX", limit=8, fetcher=fetcher)
    second = live.search_live_stocks("  spacex ", limit=1, fetcher=fetcher)

    assert len(fetcher.calls) == 1
    assert [i["canonical_code"] for i in first] == ["SPCX", "LOFF"]
    assert [i["canonical_code"] for i in second] == ["SPCX"]


def test_search_cache_expires_after_ttl(monkeypatch):
    fetcher = _Fetcher([_quote("SPCX")])
    now = [1000.0]
    monkeypatch.setattr(live, "_now", lambda: now[0])

    live.search_live_stocks("spacex", fetcher=fetcher)
    now[0] += live.LIVE_SEARCH_CACHE_TTL_SECONDS - 1
    live.search_live_stocks("spacex", fetcher=fetcher)
    assert len(fetcher.calls) == 1

    now[0] += 2
    live.search_live_stocks("spacex", fetcher=fetcher)
    assert len(fetcher.calls) == 2


def test_search_provider_error_fails_open_and_is_not_cached():
    failing = _Fetcher(exc=RuntimeError("HTTP 429 Too Many Requests"))
    assert live.search_live_stocks("spacex", fetcher=failing) == []

    healthy = _Fetcher([_quote("SPCX")])
    assert [i["canonical_code"] for i in live.search_live_stocks("spacex", fetcher=healthy)] == ["SPCX"]
    assert len(healthy.calls) == 1


def test_search_timeout_fails_open(monkeypatch):
    monkeypatch.setattr(live, "LIVE_SEARCH_TIMEOUT_SECONDS", 0.05)
    slow = _Fetcher([_quote("SPCX")], delay=0.5)

    started = time.monotonic()
    assert live.search_live_stocks("spacex", fetcher=slow) == []
    assert time.monotonic() - started < 0.4


def test_search_non_list_provider_payload_fails_open():
    assert live.search_live_stocks("spacex", fetcher=lambda q, n: None) == []


def test_default_fetcher_uses_yfinance_search_without_news(monkeypatch):
    captured = {}

    class FakeSearch:
        def __init__(self, query, **kwargs):
            captured["query"] = query
            captured.update(kwargs)
            self.quotes = [_quote("SPCX")]

    import yfinance

    monkeypatch.setattr(yfinance, "Search", FakeSearch)

    quotes = live._fetch_yahoo_quotes("spacex", 15)

    assert quotes == [_quote("SPCX")]
    assert captured["query"] == "spacex"
    assert captured["max_results"] == 15
    assert captured["news_count"] == 0
    assert captured["lists_count"] == 0
    assert captured["timeout"] == live.LIVE_SEARCH_TIMEOUT_SECONDS


def test_endpoint_returns_camel_ready_payload(monkeypatch):
    fetcher = _Fetcher([_quote("SPCX", "Space Exploration Technologies"), _quote("600519.SS", exchange="SHH")])
    monkeypatch.setattr(live, "_fetch_yahoo_quotes", fetcher)

    response = search_stocks_live(q=" SpaceX ", limit=8)

    assert response.query == "SpaceX"
    assert response.source == "yfinance"
    assert [item.canonical_code for item in response.items] == ["SPCX"]
    assert response.items[0].market == "US"


def test_endpoint_provider_failure_returns_empty_list(monkeypatch):
    monkeypatch.setattr(live, "_fetch_yahoo_quotes", _Fetcher(exc=ConnectionError("offline")))

    response = search_stocks_live(q="spacex", limit=8)

    assert response.items == []


def test_endpoint_route_serves_results_and_validates_params():
    from fastapi.testclient import TestClient
    from fastapi import FastAPI
    from api.v1.endpoints import stocks

    app = FastAPI()
    app.include_router(stocks.router, prefix="/api/v1/stocks")
    client = TestClient(app)

    original = live._fetch_yahoo_quotes
    try:
        live._fetch_yahoo_quotes = _Fetcher([_quote("ANT", "Anthropic", exchange="NYQ")])
        ok = client.get("/api/v1/stocks/search", params={"q": "anthropic", "limit": 5})
        too_long = client.get("/api/v1/stocks/search", params={"q": "x" * 65})
        missing = client.get("/api/v1/stocks/search")
    finally:
        live._fetch_yahoo_quotes = original

    assert ok.status_code == 200
    assert ok.json()["items"] == [{
        "canonical_code": "ANT", "display_code": "ANT", "name": "Anthropic",
        "market": "US", "asset_type": "stock", "exchange": "NYQ",
    }]
    assert too_long.status_code == 422
    assert missing.status_code == 422
