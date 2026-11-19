# -*- coding: utf-8 -*-
"""Tests for the shared FX quote service (no network: fetcher is injected)."""

from dataclasses import dataclass
from datetime import date, timedelta
from typing import Dict, Optional, Tuple

import pytest

from src.services import fx_service
from src.services.fx_service import FxService

AS_OF = date(2026, 11, 19)


@dataclass
class _Row:
    rate: float
    rate_date: date
    is_stale: bool = False
    source: str = "test"


class _Repo:
    def __init__(self):
        self.rows: Dict[Tuple[str, str], list] = {}
        self.saved = []

    def add(self, src, dst, rate, rate_date, is_stale=False):
        self.rows.setdefault((src, dst), []).append(_Row(rate, rate_date, is_stale))

    def get_latest_fx_rate(self, *, from_currency, to_currency, as_of) -> Optional[_Row]:
        rows = [r for r in self.rows.get((from_currency, to_currency), []) if r.rate_date <= as_of]
        return max(rows, key=lambda r: r.rate_date) if rows else None

    def save_fx_rate(self, *, from_currency, to_currency, rate_date, rate, source="manual", is_stale=False):
        self.saved.append((from_currency, to_currency, rate_date, rate))
        self.add(from_currency, to_currency, rate, rate_date, is_stale)


@pytest.fixture(autouse=True)
def _reset_memo():
    fx_service.reset_fetch_memo()
    yield
    fx_service.reset_fetch_memo()


def _no_fetch(**_kwargs):
    raise AssertionError("must not fetch online")


def test_same_currency_is_identity():
    quote = FxService(repo=_Repo(), fetcher=_no_fetch).get_quote("usd", "USD", as_of=AS_OF, allow_fetch=True)
    assert quote.rate == 1.0 and quote.status == "fresh"


def test_inverse_rate():
    repo = _Repo()
    repo.add("USD", "HKD", 7.8, AS_OF)
    quote = FxService(repo=repo, fetcher=_no_fetch).get_quote("HKD", "USD", as_of=AS_OF)
    assert quote.rate == pytest.approx(1 / 7.8)
    assert quote.status == "fresh"
    assert quote.inverse is True


def test_stale_row_reports_stale():
    repo = _Repo()
    repo.add("CNY", "USD", 0.1384, AS_OF, is_stale=True)
    quote = FxService(repo=repo, fetcher=_no_fetch).get_quote("CNY", "USD", as_of=AS_OF)
    assert quote.status == "stale" and quote.rate == pytest.approx(0.1384)


def test_online_fetch_failure_falls_back_to_stale_and_fetches_once():
    repo = _Repo()
    repo.add("CNY", "USD", 0.1384, AS_OF - timedelta(days=3))
    calls = []

    def failing(**kwargs):
        calls.append(kwargs)
        raise RuntimeError("network down")

    service = FxService(repo=repo, fetcher=failing)
    first = service.get_quote("CNY", "USD", as_of=AS_OF, allow_fetch=True)
    second = FxService(repo=repo, fetcher=failing).get_quote("CNY", "USD", as_of=AS_OF, allow_fetch=True)
    assert first.status == "stale" and first.rate == pytest.approx(0.1384)
    assert second.status == "stale"
    assert len(calls) == 1


def test_online_fetch_success_saves_fresh_row():
    repo = _Repo()
    service = FxService(repo=repo, fetcher=lambda **_: 0.1389)
    quote = service.get_quote("CNY", "USD", as_of=AS_OF, allow_fetch=True)
    assert quote.status == "fresh" and quote.rate == pytest.approx(0.1389) and quote.rate_date == AS_OF
    assert repo.saved == [("CNY", "USD", AS_OF, 0.1389)]


def test_today_row_skips_online_fetch():
    repo = _Repo()
    repo.add("CNY", "USD", 0.1389, AS_OF)
    quote = FxService(repo=repo, fetcher=_no_fetch).get_quote("CNY", "USD", as_of=AS_OF, allow_fetch=True)
    assert quote.status == "fresh"


def test_nothing_available_is_missing():
    quote = FxService(repo=_Repo(), fetcher=_no_fetch).get_quote("JPY", "USD", as_of=AS_OF)
    assert quote.status == "missing" and quote.rate is None


def test_convert_returns_none_when_missing():
    amount, quote = FxService(repo=_Repo(), fetcher=_no_fetch).convert(100, "JPY", "USD", as_of=AS_OF)
    assert amount is None and quote.status == "missing"


def test_convert_multiplies_rate():
    repo = _Repo()
    repo.add("CNY", "USD", 0.1389, AS_OF)
    amount, quote = FxService(repo=repo, fetcher=_no_fetch).convert(7200, "CNY", "USD", as_of=AS_OF)
    assert amount == pytest.approx(1000.08)


def test_rate_older_than_max_age_is_stale_without_fetch():
    repo = _Repo()
    repo.add("CNY", "USD", 0.1384, AS_OF - timedelta(days=fx_service.MAX_RATE_AGE_DAYS + 1))
    quote = FxService(repo=repo, fetcher=_no_fetch).get_quote("CNY", "USD", as_of=AS_OF)
    assert quote.status == "stale"
    repo2 = _Repo()
    repo2.add("CNY", "USD", 0.1384, AS_OF - timedelta(days=fx_service.MAX_RATE_AGE_DAYS))
    assert FxService(repo=repo2, fetcher=_no_fetch).get_quote("CNY", "USD", as_of=AS_OF).status == "fresh"


def test_concurrent_callers_wait_for_the_single_in_flight_fetch():
    import threading
    import time

    repo = _Repo()
    calls = []
    started = threading.Event()

    def slow_fetch(**kwargs):
        calls.append(kwargs)
        started.set()
        time.sleep(0.2)
        return 0.1389

    results = []

    def worker():
        results.append(FxService(repo=repo, fetcher=slow_fetch).get_quote("CNY", "USD", as_of=AS_OF, allow_fetch=True))

    first = threading.Thread(target=worker)
    first.start()
    assert started.wait(2)
    others = [threading.Thread(target=worker) for _ in range(4)]
    for thread in others:
        thread.start()
    for thread in [first, *others]:
        thread.join(5)
    assert len(calls) == 1
    assert len(results) == 5
    assert all(quote.status == "fresh" and quote.rate == pytest.approx(0.1389) for quote in results)
