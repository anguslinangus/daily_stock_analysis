# -*- coding: utf-8 -*-
"""Integration tests for portfolio API endpoints (P0 PR1 scope)."""

from __future__ import annotations

import os
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pandas as pd
from fastapi.testclient import TestClient

# Keep this test runnable when optional LLM runtime deps are not installed.
try:
    import litellm  # noqa: F401
except ModuleNotFoundError:
    sys.modules["litellm"] = MagicMock()

import src.auth as auth
from api.app import create_app
from src.config import Config
from src.services.portfolio_service import PortfolioBusyError, PortfolioService
from src.storage import DatabaseManager


def _reset_auth_globals() -> None:
    auth._auth_enabled = None
    auth._session_secret = None
    auth._password_hash_salt = None
    auth._password_hash_stored = None
    auth._rate_limit = {}


class PortfolioApiTestCase(unittest.TestCase):
    """Portfolio API contract tests for account/events/snapshot."""

    def setUp(self) -> None:
        _reset_auth_globals()
        self.temp_dir = tempfile.TemporaryDirectory()
        self.data_dir = Path(self.temp_dir.name)
        self.env_path = self.data_dir / ".env"
        self.db_path = self.data_dir / "portfolio_api_test.db"
        self.env_path.write_text(
            "\n".join(
                [
                    "STOCK_LIST=NVDA",
                    "GEMINI_API_KEY=test",
                    "ADMIN_AUTH_ENABLED=false",
                    f"DATABASE_PATH={self.db_path}",
                ]
            )
            + "\n",
            encoding="utf-8",
        )

        os.environ["ENV_FILE"] = str(self.env_path)
        os.environ["DATABASE_PATH"] = str(self.db_path)
        Config.reset_instance()
        DatabaseManager.reset_instance()
        app = create_app(static_dir=self.data_dir / "empty-static")
        self.client = TestClient(app)
        self.db = DatabaseManager.get_instance()

    def tearDown(self) -> None:
        DatabaseManager.reset_instance()
        Config.reset_instance()
        os.environ.pop("ENV_FILE", None)
        os.environ.pop("DATABASE_PATH", None)
        self.temp_dir.cleanup()

    def _save_close(self, symbol: str, on_date: date, close: float) -> None:
        df = pd.DataFrame(
            [
                {
                    "date": on_date,
                    "open": close,
                    "high": close,
                    "low": close,
                    "close": close,
                    "volume": 1.0,
                    "amount": close,
                    "pct_chg": 0.0,
                }
            ]
        )
        self.db.save_daily_data(df, code=symbol, data_source="portfolio-api-test")

    def _create_position(
        self,
        *,
        name: str = "Main",
        symbol: str = "AAPL",
        quantity: float = 10.0,
        market: str = "us",
        currency: str = "USD",
    ) -> int:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": name, "broker": "Demo", "market": market, "base_currency": currency},
        )
        self.assertEqual(create_resp.status_code, 200, create_resp.text)
        account_id = create_resp.json()["id"]
        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": symbol,
                "trade_date": "2026-01-02",
                "side": "buy",
                "quantity": quantity,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": market,
                "currency": currency,
            },
        )
        self.assertEqual(trade_resp.status_code, 200, trade_resp.text)
        self._save_close(symbol, date(2026, 1, 3), 110.0)
        return account_id

    def test_legacy_cn_account_is_readable_but_rejects_new_trades(self) -> None:
        # Stored legacy row: created through the service (the API no longer accepts cn).
        legacy = PortfolioService().create_account(
            name="Legacy CN", broker="Demo", market="cn", base_currency="CNY"
        )
        account_id = int(legacy["id"])

        list_resp = self.client.get("/api/v1/portfolio/accounts")
        self.assertEqual(list_resp.status_code, 200, list_resp.text)
        markets = {item["id"]: item["market"] for item in list_resp.json()["accounts"]}
        self.assertEqual(markets[account_id], "cn")
        snapshot_resp = self.client.get(
            "/api/v1/portfolio/snapshot", params={"account_id": account_id, "include_realtime": False}
        )
        self.assertEqual(snapshot_resp.status_code, 200, snapshot_resp.text)

        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-02",
                "side": "buy",
                "quantity": 1,
                "price": 100,
            },
        )
        self.assertEqual(trade_resp.status_code, 400, trade_resp.text)
        self.assertEqual(trade_resp.json()["error_code"], "unsupported_market_cn")

        delete_resp = self.client.delete(f"/api/v1/portfolio/accounts/{account_id}")
        self.assertEqual(delete_resp.status_code, 200, delete_resp.text)

    def test_legacy_cn_account_rejects_all_new_writes_even_with_explicit_market(self) -> None:
        legacy = PortfolioService().create_account(
            name="Legacy CN", broker="Demo", market="cn", base_currency="CNY"
        )
        account_id = int(legacy["id"])

        writes = [
            (
                "/api/v1/portfolio/trades",
                {
                    "account_id": account_id,
                    "symbol": "AAPL",
                    "trade_date": "2026-01-02",
                    "side": "buy",
                    "quantity": 1,
                    "price": 100,
                    "market": "us",
                    "currency": "USD",
                },
            ),
            (
                "/api/v1/portfolio/cash-ledger",
                {
                    "account_id": account_id,
                    "event_date": "2026-01-02",
                    "direction": "in",
                    "amount": 100,
                    "currency": "USD",
                },
            ),
            (
                "/api/v1/portfolio/corporate-actions",
                {
                    "account_id": account_id,
                    "symbol": "AAPL",
                    "effective_date": "2026-01-02",
                    "action_type": "cash_dividend",
                    "market": "us",
                    "currency": "USD",
                    "cash_dividend_per_share": 1.0,
                },
            ),
        ]
        for path, payload in writes:
            with self.subTest(path=path):
                resp = self.client.post(path, json=payload)
                self.assertEqual(resp.status_code, 400, resp.text)
                body = resp.json()
                self.assertEqual(body["error_code"], "unsupported_market_cn")
                # The message names the retired account, not the (valid) US symbol.
                self.assertIn("陆股账户已停用", body["message"])
                self.assertNotIn("代码：AAPL", body["message"])

        update_resp = self.client.put(
            f"/api/v1/portfolio/accounts/{account_id}", json={"market": "us", "base_currency": "USD"}
        )
        self.assertEqual(update_resp.status_code, 400, update_resp.text)
        self.assertEqual(update_resp.json()["error_code"], "unsupported_market_cn")

        trades_resp = self.client.get("/api/v1/portfolio/trades", params={"account_id": account_id})
        self.assertEqual(trades_resp.json()["total"], 0)
        self.assertEqual(PortfolioService().repo.get_account(account_id).market, "cn")

    def test_legacy_cn_account_events_stay_deletable(self) -> None:
        legacy = PortfolioService().create_account(
            name="Legacy CN", broker="Demo", market="cn", base_currency="CNY"
        )
        account_id = int(legacy["id"])
        repo = PortfolioService().repo
        # Stored legacy rows written straight to the repository (no write path accepts them now).
        trade = repo.add_trade(
            account_id=account_id, trade_uid=None, symbol="600519", market="cn", currency="CNY",
            trade_date=date(2025, 1, 2), side="buy", quantity=1.0, price=10.0, fee=0.0, tax=0.0,
        )
        cash = repo.add_cash_ledger(
            account_id=account_id, event_date=date(2025, 1, 2), direction="in", amount=100.0, currency="CNY",
        )
        action = repo.add_corporate_action(
            account_id=account_id, symbol="600519", market="cn", currency="CNY",
            effective_date=date(2025, 1, 3), action_type="cash_dividend", cash_dividend_per_share=1.0,
        )

        trades_resp = self.client.get("/api/v1/portfolio/trades", params={"account_id": account_id})
        self.assertEqual(trades_resp.status_code, 200, trades_resp.text)
        self.assertEqual(trades_resp.json()["total"], 1)

        for path in (
            f"/api/v1/portfolio/trades/{trade.id}",
            f"/api/v1/portfolio/cash-ledger/{cash.id}",
            f"/api/v1/portfolio/corporate-actions/{action.id}",
            f"/api/v1/portfolio/accounts/{account_id}",
        ):
            with self.subTest(path=path):
                resp = self.client.delete(path)
                self.assertEqual(resp.status_code, 200, resp.text)

    def test_create_cn_account_is_rejected_with_422(self) -> None:
        resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "New CN", "broker": "Demo", "market": "cn"},
        )
        self.assertEqual(resp.status_code, 422, resp.text)
        self.assertEqual(self.client.get("/api/v1/portfolio/accounts").json()["accounts"], [])

    def test_account_event_snapshot_flow(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        list_resp = self.client.get("/api/v1/portfolio/accounts")
        self.assertEqual(list_resp.status_code, 200)
        self.assertEqual(len(list_resp.json()["accounts"]), 1)

        cash_resp = self.client.post(
            "/api/v1/portfolio/cash-ledger",
            json={
                "account_id": account_id,
                "event_date": "2026-01-01",
                "direction": "in",
                "amount": 10000,
                "currency": "USD",
            },
        )
        self.assertEqual(cash_resp.status_code, 200)

        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-02",
                "side": "buy",
                "quantity": 100,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(trade_resp.status_code, 200)
        self._save_close("AAPL", date(2026, 1, 3), 110.0)

        snapshot_resp = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"account_id": account_id, "as_of": "2026-01-03"},
        )
        self.assertEqual(snapshot_resp.status_code, 200)
        payload = snapshot_resp.json()
        self.assertEqual(payload["account_count"], 1)
        self.assertEqual(payload["cost_method"], "fifo")
        account_snapshot = payload["accounts"][0]
        self.assertAlmostEqual(account_snapshot["total_cash"], 0.0, places=6)
        self.assertAlmostEqual(account_snapshot["total_market_value"], 11000.0, places=6)
        self.assertAlmostEqual(account_snapshot["total_equity"], 11000.0, places=6)

    def _use_base_currency(self, value: str) -> None:
        patcher = patch.dict(os.environ, {"BASE_CURRENCY": value})
        patcher.start()
        self.addCleanup(patcher.stop)
        self.addCleanup(Config.reset_instance)
        Config.reset_instance()

    def test_snapshot_and_risk_expose_base_currency_fx_fields(self) -> None:
        self._use_base_currency("USD")
        tw = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "TW", "broker": "Demo", "market": "tw", "base_currency": "TWD"},
        ).json()
        hk = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "HK", "broker": "Demo", "market": "hk", "base_currency": "HKD"},
        ).json()
        for account_id, amount, currency in ((tw["id"], 7200, "TWD"), (hk["id"], 10000, "HKD")):
            resp = self.client.post(
                "/api/v1/portfolio/cash-ledger",
                json={
                    "account_id": account_id,
                    "event_date": "2026-01-01",
                    "direction": "in",
                    "amount": amount,
                    "currency": currency,
                },
            )
            self.assertEqual(resp.status_code, 200, resp.text)
        PortfolioService().repo.save_fx_rate(
            from_currency="TWD", to_currency="USD", rate_date=date(2026, 1, 2), rate=0.1389, source="manual"
        )

        snapshot_resp = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"as_of": "2026-01-02", "include_realtime": False},
        )
        self.assertEqual(snapshot_resp.status_code, 200, snapshot_resp.text)
        snapshot = snapshot_resp.json()
        self.assertEqual(snapshot["currency"], "USD")
        self.assertEqual(snapshot["fx_status"], "missing")
        self.assertEqual(snapshot["fx_missing_pairs"], ["HKD/USD"])
        self.assertTrue(snapshot["fx_stale"])
        accounts = {item["account_id"]: item for item in snapshot["accounts"]}
        self.assertEqual(accounts[tw["id"]]["fx_status"], "fresh")
        self.assertEqual(accounts[tw["id"]]["fx_missing_pairs"], [])
        self.assertEqual(accounts[hk["id"]]["fx_status"], "missing")
        self.assertEqual(accounts[hk["id"]]["fx_missing_pairs"], ["HKD/USD"])

        risk_resp = self.client.get(
            "/api/v1/portfolio/risk",
            params={"as_of": "2026-01-02", "cost_method": "fifo", "include_realtime": False},
        )
        self.assertEqual(risk_resp.status_code, 200, risk_resp.text)
        risk = risk_resp.json()
        self.assertEqual(risk["currency"], "USD")
        self.assertIn("fx_stale", risk["concentration"])
        self.assertIn("fx_stale", risk["sector_concentration"])

    def test_create_account_without_base_currency_uses_configured_base(self) -> None:
        self._use_base_currency("USD")
        resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us"},
        )
        self.assertEqual(resp.status_code, 200, resp.text)
        self.assertEqual(resp.json()["base_currency"], "USD")

    def test_asian_market_trade_without_currency_defaults_to_native(self) -> None:
        cases = [("tw", "2330.TW", "TWD"), ("jp", "7203.T", "JPY"), ("kr", "005930.KS", "KRW")]
        for market, symbol, currency in cases:
            with self.subTest(market=market):
                account = self.client.post(
                    "/api/v1/portfolio/accounts",
                    json={"name": market.upper(), "broker": "Demo", "market": market, "base_currency": currency},
                ).json()
                trade_resp = self.client.post(
                    "/api/v1/portfolio/trades",
                    json={
                        "account_id": account["id"],
                        "symbol": symbol,
                        "trade_date": "2026-01-02",
                        "side": "buy",
                        "quantity": 1,
                        "price": 600,
                        "fee": 0,
                        "tax": 0,
                        "market": market,
                    },
                )
                self.assertEqual(trade_resp.status_code, 200, trade_resp.text)
                trades = PortfolioService().repo.list_trades(account["id"], as_of=date(2026, 1, 2))
                self.assertEqual([row.currency for row in trades], [currency])

    def test_snapshot_exposes_per_account_values_in_aggregate_currency(self) -> None:
        # Aggregate currency is the default BASE_CURRENCY (USD); the HKD account converts.
        hk_id = self._create_position(name="HKD Account", symbol="HK00700", quantity=1, market="hk", currency="HKD")
        us_id = self._create_position(name="USD Account", symbol="AAPL", quantity=1, market="us", currency="USD")
        self._save_close("HK00700", date(2026, 1, 3), 70)
        self._save_close("AAPL", date(2026, 1, 3), 100)
        service = PortfolioService()

        for stale in (False, True):
            with self.subTest(fx_stale=stale):
                service.repo.save_fx_rate(
                    from_currency="HKD", to_currency="USD", rate_date=date(2026, 1, 3),
                    rate=0.5, source="manual", is_stale=stale,
                )
                response = self.client.get(
                    "/api/v1/portfolio/snapshot",
                    params={"as_of": "2026-01-03", "include_realtime": False},
                )
                self.assertEqual(response.status_code, 200, response.text)
                snapshot = response.json()
                accounts = {item["account_id"]: item for item in snapshot["accounts"]}
                self.assertEqual(snapshot["currency"], "USD")
                self.assertEqual(snapshot["total_market_value"], 135)
                self.assertEqual(snapshot["fx_stale"], stale)
                self.assertEqual(accounts[us_id]["total_market_value_aggregate"], 100)
                self.assertEqual(accounts[hk_id]["total_market_value_aggregate"], 35)
                self.assertEqual(accounts[hk_id]["total_market_value"], 70)
                self.assertEqual(accounts[hk_id]["positions"][0]["market_value_base"], 70)

                response = self.client.get(
                    "/api/v1/portfolio/snapshot",
                    params={"account_id": hk_id, "as_of": "2026-01-03", "include_realtime": False},
                )
                self.assertEqual(response.status_code, 200, response.text)
                selected = response.json()
                self.assertEqual(selected["total_market_value"], 35)
                self.assertEqual(selected["accounts"][0]["total_market_value_aggregate"], 35)

    def test_snapshot_include_realtime_false_skips_realtime_quote(self) -> None:
        today = date.today()
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Fast", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": today.isoformat(),
                "side": "buy",
                "quantity": 10,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(trade_resp.status_code, 200, trade_resp.text)
        self._save_close("AAPL", today, 118.0)

        with patch(
            "src.services.portfolio_service.PortfolioService._fetch_realtime_position_price",
            side_effect=AssertionError("include_realtime=false should not fetch realtime quote"),
        ):
            snapshot_resp = self.client.get(
                "/api/v1/portfolio/snapshot",
                params={
                    "account_id": account_id,
                    "as_of": today.isoformat(),
                    "include_realtime": "false",
                },
            )

        self.assertEqual(snapshot_resp.status_code, 200, snapshot_resp.text)
        position = snapshot_resp.json()["accounts"][0]["positions"][0]
        self.assertEqual(position["price_source"], "history_close")
        self.assertAlmostEqual(position["last_price"], 118.0, places=6)

    def test_snapshot_exposes_partial_quality_fields_for_mixed_position_markets(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Mixed", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "7203.T",
                "trade_date": "2026-01-02",
                "side": "buy",
                "quantity": 10,
                "price": 1000,
                "fee": 0,
                "tax": 0,
                "market": "jp",
                "currency": "JPY",
            },
        )
        self.assertEqual(trade_resp.status_code, 200, trade_resp.text)
        self._save_close("7203.T", date(2026, 1, 3), 1200.0)

        snapshot_resp = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"as_of": "2026-01-03"},
        )
        self.assertEqual(snapshot_resp.status_code, 200)
        payload = snapshot_resp.json()
        self.assertEqual(payload["data_quality"], "partial")
        self.assertIn("fx_and_cost_basis_partial", payload["limitations"])
        account_snapshot = payload["accounts"][0]
        position = account_snapshot["positions"][0]

        self.assertEqual(account_snapshot["market"], "us")
        self.assertEqual(account_snapshot["data_quality"], "partial")
        self.assertIn("fx_and_cost_basis_partial", account_snapshot["limitations"])
        self.assertEqual(position["market"], "jp")
        self.assertEqual(position["data_quality"], "partial")
        self.assertIn("realtime_quote_best_effort", position["limitations"])

    def test_delete_account_deactivates_without_hard_deleting(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Mistyped", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        delete_resp = self.client.delete(f"/api/v1/portfolio/accounts/{account_id}")
        self.assertEqual(delete_resp.status_code, 200)
        self.assertEqual(delete_resp.json()["deleted"], 1)

        active_resp = self.client.get("/api/v1/portfolio/accounts")
        self.assertEqual(active_resp.status_code, 200)
        self.assertEqual(active_resp.json()["accounts"], [])

        inactive_resp = self.client.get(
            "/api/v1/portfolio/accounts",
            params={"include_inactive": True},
        )
        self.assertEqual(inactive_resp.status_code, 200)
        inactive_accounts = inactive_resp.json()["accounts"]
        self.assertEqual(len(inactive_accounts), 1)
        self.assertEqual(inactive_accounts[0]["id"], account_id)
        self.assertFalse(inactive_accounts[0]["is_active"])

        snapshot_resp = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"account_id": account_id, "as_of": "2026-01-03"},
        )
        self.assertEqual(snapshot_resp.status_code, 400)
        self.assertEqual(snapshot_resp.json()["error"], "validation_error")

    def test_event_lists_hide_archived_account_rows_by_default(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Archived", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        cash_resp = self.client.post(
            "/api/v1/portfolio/cash-ledger",
            json={
                "account_id": account_id,
                "event_date": "2026-01-01",
                "direction": "in",
                "amount": 10000,
                "currency": "USD",
            },
        )
        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-02",
                "side": "buy",
                "quantity": 10,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        corp_resp = self.client.post(
            "/api/v1/portfolio/corporate-actions",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "effective_date": "2026-01-03",
                "action_type": "cash_dividend",
                "market": "us",
                "currency": "USD",
                "cash_dividend_per_share": 1.0,
            },
        )
        self.assertEqual(cash_resp.status_code, 200)
        self.assertEqual(trade_resp.status_code, 200)
        self.assertEqual(corp_resp.status_code, 200)

        delete_resp = self.client.delete(f"/api/v1/portfolio/accounts/{account_id}")
        self.assertEqual(delete_resp.status_code, 200)

        for endpoint in (
            "/api/v1/portfolio/trades",
            "/api/v1/portfolio/cash-ledger",
            "/api/v1/portfolio/corporate-actions",
        ):
            list_resp = self.client.get(endpoint)
            self.assertEqual(list_resp.status_code, 200, list_resp.text)
            payload = list_resp.json()
            self.assertEqual(payload["total"], 0)
            self.assertEqual(payload["items"], [])

    def test_default_risk_hides_archived_account_snapshot_drawdown(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Archived Risk", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        cash_resp = self.client.post(
            "/api/v1/portfolio/cash-ledger",
            json={
                "account_id": account_id,
                "event_date": "2026-01-01",
                "direction": "in",
                "amount": 20000,
                "currency": "USD",
            },
        )
        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-01",
                "side": "buy",
                "quantity": 100,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(cash_resp.status_code, 200)
        self.assertEqual(trade_resp.status_code, 200)
        self._save_close("AAPL", date(2026, 1, 1), 100.0)
        self._save_close("AAPL", date(2026, 1, 2), 70.0)

        before_archive = self.client.get(
            "/api/v1/portfolio/risk",
            params={"as_of": "2026-01-02", "cost_method": "fifo"},
        )
        self.assertEqual(before_archive.status_code, 200, before_archive.text)
        before_payload = before_archive.json()
        self.assertGreaterEqual(before_payload["drawdown"]["series_points"], 2)
        self.assertGreater(before_payload["drawdown"]["max_drawdown_pct"], 10.0)
        self.assertTrue(before_payload["drawdown"]["alert"])

        delete_resp = self.client.delete(f"/api/v1/portfolio/accounts/{account_id}")
        self.assertEqual(delete_resp.status_code, 200)

        after_archive = self.client.get(
            "/api/v1/portfolio/risk",
            params={"as_of": "2026-01-02", "cost_method": "fifo"},
        )
        self.assertEqual(after_archive.status_code, 200, after_archive.text)
        after_payload = after_archive.json()
        self.assertAlmostEqual(after_payload["concentration"]["total_market_value"], 0.0, places=6)
        self.assertEqual(after_payload["drawdown"]["series_points"], 0)
        self.assertAlmostEqual(after_payload["drawdown"]["max_drawdown_pct"], 0.0, places=6)
        self.assertAlmostEqual(after_payload["drawdown"]["current_drawdown_pct"], 0.0, places=6)
        self.assertFalse(after_payload["drawdown"]["alert"])

    def test_position_analysis_accepts_real_holding_and_passes_internal_context(self) -> None:
        account_id = self._create_position(quantity=10)
        accepted_task = SimpleNamespace(
            task_id="task-portfolio-1",
            trace_id="trace-portfolio-1",
            stock_code="AAPL",
            analysis_phase="intraday",
        )
        queue = MagicMock()
        queue.submit_tasks_batch.return_value = ([accepted_task], [])

        with patch(
            "src.services.portfolio_service.PortfolioService._fetch_realtime_position_price",
            return_value=(None, None),
        ), patch("api.v1.endpoints.portfolio.get_task_queue", return_value=queue):
            resp = self.client.post(
                "/api/v1/portfolio/positions/AAPL/analysis",
                json={"account_id": account_id, "analysis_phase": "intraday", "force": True},
            )

        self.assertEqual(resp.status_code, 202, resp.text)
        payload = resp.json()
        self.assertEqual(payload["task_id"], "task-portfolio-1")
        self.assertEqual(payload["analysis_phase"], "intraday")
        self.assertNotIn("portfolio_context", str(payload))

        args, kwargs = queue.submit_tasks_batch.call_args
        self.assertEqual(args[0], ["AAPL"])
        self.assertEqual(kwargs["selection_source"], "manual")
        self.assertEqual(kwargs["query_source"], "portfolio")
        self.assertEqual(kwargs["analysis_phase"], "intraday")
        self.assertTrue(kwargs["force_refresh"])
        self.assertEqual(kwargs["portfolio_context"]["account_id"], account_id)
        self.assertEqual(kwargs["portfolio_context"]["quantity"], 10.0)
        self.assertEqual(kwargs["portfolio_context"]["cost_method"], "fifo")

    def test_position_analysis_rejects_a_share_exchange_suffix_symbol(self) -> None:
        # Exchange-suffix matching is still covered by the HK case below; A-share
        # suffix forms are rejected before any lookup or task submission.
        queue = MagicMock()
        with patch("api.v1.endpoints.portfolio.get_task_queue", return_value=queue):
            resp = self.client.post("/api/v1/portfolio/positions/600519.SH/analysis", json={})

        self.assertEqual(resp.status_code, 400, resp.text)
        self.assertEqual(resp.json()["error_code"], "unsupported_market_cn")
        queue.submit_tasks_batch.assert_not_called()

    def test_position_analysis_matches_hk_suffix_position_symbol(self) -> None:
        account_id = self._create_position(
            symbol="1810.HK",
            quantity=10,
            market="hk",
            currency="HKD",
        )
        accepted_task = SimpleNamespace(
            task_id="task-portfolio-hk",
            trace_id="trace-portfolio-hk",
            stock_code="HK01810",
            analysis_phase="auto",
        )
        queue = MagicMock()
        queue.submit_tasks_batch.return_value = ([accepted_task], [])

        with patch(
            "src.services.portfolio_service.PortfolioService._fetch_realtime_position_price",
            return_value=(None, None),
        ), patch("api.v1.endpoints.portfolio.get_task_queue", return_value=queue):
            resp = self.client.post(
                "/api/v1/portfolio/positions/1810.HK/analysis",
                json={"account_id": account_id},
            )

        self.assertEqual(resp.status_code, 202, resp.text)
        args, kwargs = queue.submit_tasks_batch.call_args
        self.assertEqual(args[0], ["HK01810"])
        self.assertEqual(kwargs["portfolio_context"]["symbol"], "HK01810")
        self.assertEqual(kwargs["portfolio_context"]["market"], "hk")
        self.assertEqual(kwargs["portfolio_context"]["currency"], "HKD")

    def test_position_analysis_returns_404_for_missing_holding(self) -> None:
        resp = self.client.post("/api/v1/portfolio/positions/AAPL/analysis", json={})

        self.assertEqual(resp.status_code, 404)
        self.assertEqual(resp.json()["error"], "not_found")

    def test_position_analysis_requires_account_when_symbol_is_held_in_multiple_accounts(self) -> None:
        self._create_position(name="Main", quantity=10)
        self._create_position(name="Second", quantity=20)

        with patch(
            "src.services.portfolio_service.PortfolioService._fetch_realtime_position_price",
            return_value=(None, None),
        ):
            resp = self.client.post("/api/v1/portfolio/positions/AAPL/analysis", json={})

        self.assertEqual(resp.status_code, 400)
        self.assertEqual(resp.json()["error"], "ambiguous_position_account")

    def test_position_analysis_duplicate_task_returns_409(self) -> None:
        account_id = self._create_position(quantity=10)
        duplicate = SimpleNamespace(stock_code="AAPL", existing_task_id="existing-task-1")
        queue = MagicMock()
        queue.submit_tasks_batch.return_value = ([], [duplicate])

        with patch(
            "src.services.portfolio_service.PortfolioService._fetch_realtime_position_price",
            return_value=(None, None),
        ), patch("api.v1.endpoints.portfolio.get_task_queue", return_value=queue):
            resp = self.client.post(
                "/api/v1/portfolio/positions/AAPL/analysis",
                json={"account_id": account_id, "force": True},
            )

        self.assertEqual(resp.status_code, 409, resp.text)
        payload = resp.json()
        self.assertEqual(payload["error"], "duplicate_task")
        self.assertEqual(payload["existing_task_id"], "existing-task-1")
        self.assertTrue(queue.submit_tasks_batch.call_args.kwargs["force_refresh"])

    def test_snapshot_invalid_cost_method_returns_400(self) -> None:
        resp = self.client.get("/api/v1/portfolio/snapshot", params={"cost_method": "bad"})
        self.assertEqual(resp.status_code, 400)
        detail = resp.json()
        self.assertEqual(detail.get("error"), "validation_error")

    def test_duplicate_trade_uid_returns_409(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        payload = {
            "account_id": account_id,
            "symbol": "AAPL",
            "trade_date": "2026-01-02",
            "side": "buy",
            "quantity": 10,
            "price": 100,
            "fee": 0,
            "tax": 0,
            "market": "us",
            "currency": "USD",
            "trade_uid": "dup-uid-1",
        }
        first = self.client.post("/api/v1/portfolio/trades", json=payload)
        self.assertEqual(first.status_code, 200)

        second = self.client.post("/api/v1/portfolio/trades", json=payload)
        self.assertEqual(second.status_code, 409)
        detail = second.json()
        self.assertEqual(detail.get("error"), "conflict")

    def test_oversell_trade_returns_409_with_business_error(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        buy_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-02",
                "side": "buy",
                "quantity": 10,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(buy_resp.status_code, 200)

        sell_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-03",
                "side": "sell",
                "quantity": 20,
                "price": 90,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(sell_resp.status_code, 409)
        detail = sell_resp.json()
        self.assertEqual(detail.get("error"), "portfolio_oversell")
        self.assertIn("Oversell detected", detail.get("message", ""))

    def test_backdated_sell_reports_future_conflict_without_persisting(self) -> None:
        account = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(account.status_code, 200, account.text)
        account_id = account.json()["id"]
        trade_url = "/api/v1/portfolio/trades"
        trade = {"account_id": account_id, "symbol": "AAPL", "price": 100}
        for day, side in [("2026-01-02", "buy"), ("2026-01-10", "sell")]:
            response = self.client.post(trade_url, json={**trade, "trade_date": day, "side": side, "quantity": 10})
            self.assertEqual(response.status_code, 200, response.text)

        response = self.client.post(
            trade_url, json={**trade, "trade_date": "2026-01-05", "side": "sell", "quantity": 5},
        )
        self.assertEqual(response.status_code, 409, response.text)
        self.assertEqual(response.json()["error"], "portfolio_oversell")
        self.assertIn("2026-01-10", response.json()["message"])

        events = self.client.get(trade_url, params={"account_id": account_id})
        self.assertEqual(events.status_code, 200, events.text)
        self.assertEqual({row["trade_date"] for row in events.json()["items"]}, {"2026-01-02", "2026-01-10"})

    @unittest.skip("fork: normalize_stock_code never raises here (upstream .AX validation not ported), so unnormalizable legacy symbols cannot be stored or rejected")
    def test_legacy_unnormalizable_symbol_does_not_block_valid_sell_api(self) -> None:
        account = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "US", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(account.status_code, 200, account.text)
        account_id = account.json()["id"]
        trade_url = "/api/v1/portfolio/trades"

        for payload in [
            {"account_id": account_id, "symbol": "AAPL", "trade_date": "2026-01-02", "side": "buy", "quantity": 10, "price": 150, "market": "us", "currency": "USD"},
            {"account_id": account_id, "symbol": "INVALID.AX", "trade_date": "2026-01-10", "side": "buy", "quantity": 5, "price": 10, "market": "us", "currency": "USD"},
            {"account_id": account_id, "symbol": "INVALID.AX", "trade_date": "2026-01-10", "side": "buy", "quantity": 5, "price": 10, "market": "hk", "currency": "HKD"},
        ]:
            resp = self.client.post(trade_url, json=payload)
            self.assertEqual(resp.status_code, 200, resp.text)

        sell_resp = self.client.post(
            trade_url,
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-05",
                "side": "sell",
                "quantity": 5,
                "price": 160,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(sell_resp.status_code, 200, sell_resp.text)

        invalid_sell_resp = self.client.post(
            trade_url,
            json={
                "account_id": account_id,
                "symbol": "INVALID.AX",
                "trade_date": "2026-01-11",
                "side": "sell",
                "quantity": 2,
                "price": 11,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(invalid_sell_resp.status_code, 400, invalid_sell_resp.text)
        self.assertEqual(invalid_sell_resp.json()["error"], "validation_error")

        events_resp = self.client.get(trade_url, params={"account_id": account_id})
        self.assertEqual(events_resp.status_code, 200, events_resp.text)
        invalid_sells = [
            row
            for row in events_resp.json()["items"]
            if row["symbol"] == "INVALID.AX" and row["side"] == "sell"
        ]
        self.assertEqual(invalid_sells, [])

        snap_resp = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"account_id": account_id, "as_of": "2026-01-10", "cost_method": "fifo", "include_realtime": "false"},
        )
        self.assertEqual(snap_resp.status_code, 200, snap_resp.text)

        invalid_analysis_resp = self.client.post(
            "/api/v1/portfolio/positions/INVALID.AX/analysis",
            json={"account_id": account_id},
        )
        self.assertEqual(invalid_analysis_resp.status_code, 400, invalid_analysis_resp.text)
        self.assertEqual(invalid_analysis_resp.json()["error"], "validation_error")

        def fake_realtime_price(symbol: str):
            if symbol == "AAPL":
                return (180.0, "demo_rt")
            return (None, None)

        with patch(
            "src.services.portfolio_service.PortfolioService._fetch_realtime_position_price",
            side_effect=fake_realtime_price,
        ) as mock_rt, patch("api.v1.endpoints.portfolio.get_task_queue") as mock_get_queue:
            fake_task = MagicMock(
                task_id="task-aapl-1",
                trace_id="trace-aapl-1",
                stock_code="AAPL",
                analysis_phase="auto",
            )
            mock_get_queue.return_value.submit_tasks_batch.return_value = ([fake_task], [])
            valid_analysis_resp = self.client.post(
                "/api/v1/portfolio/positions/AAPL/analysis",
                json={"account_id": account_id},
            )
        self.assertEqual(valid_analysis_resp.status_code, 202, valid_analysis_resp.text)
        self.assertTrue(mock_rt.called)
        ctx = mock_get_queue.return_value.submit_tasks_batch.call_args.kwargs["portfolio_context"]
        self.assertEqual(ctx["symbol"], "AAPL")
        self.assertEqual(ctx["price_source"], "realtime_quote")
        self.assertEqual(ctx["price_provider"], "demo_rt")
        self.assertTrue(ctx["price_available"])
        self.assertFalse(ctx["price_stale"])
        self.assertAlmostEqual(ctx["unrealized_pnl_pct"], 20.0, places=6)

    def test_backdated_sell_fifo_eps_split_conflict_returns_409_and_keeps_snapshot_healthy(self) -> None:
        account = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "US", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(account.status_code, 200, account.text)
        account_id = account.json()["id"]
        trade_url = "/api/v1/portfolio/trades"
        trade = {"account_id": account_id, "symbol": "AAPL", "market": "us", "currency": "USD", "price": 100}

        for day, side, qty in [("2026-01-02", "buy", 2.0), ("2026-01-03", "buy", 10.0)]:
            resp = self.client.post(trade_url, json={**trade, "trade_date": day, "side": side, "quantity": qty})
            self.assertEqual(resp.status_code, 200, resp.text)

        split_resp = self.client.post(
            "/api/v1/portfolio/corporate-actions",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "market": "us",
                "currency": "USD",
                "effective_date": "2026-01-08",
                "action_type": "split_adjustment",
                "split_ratio": 10.0,
            },
        )
        self.assertEqual(split_resp.status_code, 200, split_resp.text)

        later_sell = self.client.post(
            trade_url,
            json={**trade, "trade_date": "2026-01-10", "side": "sell", "quantity": 100.00000008},
        )
        self.assertEqual(later_sell.status_code, 200, later_sell.text)

        backfill_resp = self.client.post(
            trade_url,
            json={**trade, "trade_date": "2026-01-05", "side": "sell", "quantity": 1.99999999},
        )
        self.assertEqual(backfill_resp.status_code, 409, backfill_resp.text)
        self.assertEqual(backfill_resp.json()["error"], "portfolio_oversell")
        self.assertIn("2026-01-10", backfill_resp.json()["message"])

        snap_resp = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"account_id": account_id, "as_of": "2026-01-10", "cost_method": "fifo", "include_realtime": "false"},
        )
        self.assertEqual(snap_resp.status_code, 200, snap_resp.text)

    def test_duplicate_full_close_sell_still_returns_conflict(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        buy_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-01",
                "side": "buy",
                "quantity": 10,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        self.assertEqual(buy_resp.status_code, 200)

        payload = {
            "account_id": account_id,
            "symbol": "AAPL",
            "trade_date": "2026-01-02",
            "side": "sell",
            "quantity": 10,
            "price": 90,
            "fee": 0,
            "tax": 0,
            "market": "us",
            "currency": "USD",
            "trade_uid": "dup-full-close-sell-1",
        }
        first_sell = self.client.post("/api/v1/portfolio/trades", json=payload)
        self.assertEqual(first_sell.status_code, 200)

        second_sell = self.client.post("/api/v1/portfolio/trades", json=payload)
        self.assertEqual(second_sell.status_code, 409)
        detail = second_sell.json()
        self.assertEqual(detail.get("error"), "conflict")
        self.assertIn("Duplicate trade_uid", detail.get("message", ""))

    def test_event_list_endpoints_and_filters(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        cash_resp = self.client.post(
            "/api/v1/portfolio/cash-ledger",
            json={
                "account_id": account_id,
                "event_date": "2026-01-01",
                "direction": "in",
                "amount": 10000,
                "currency": "USD",
            },
        )
        self.assertEqual(cash_resp.status_code, 200)

        trade_payload = {
            "account_id": account_id,
            "symbol": "AAPL",
            "side": "buy",
            "quantity": 10,
            "price": 100,
            "fee": 1,
            "tax": 0,
            "market": "us",
            "currency": "USD",
        }
        self.assertEqual(
            self.client.post("/api/v1/portfolio/trades", json={**trade_payload, "trade_date": "2026-01-02"}).status_code,
            200,
        )
        self.assertEqual(
            self.client.post("/api/v1/portfolio/trades", json={**trade_payload, "trade_date": "2026-01-03"}).status_code,
            200,
        )
        self.assertEqual(
            self.client.post(
                "/api/v1/portfolio/corporate-actions",
                json={
                    "account_id": account_id,
                    "symbol": "AAPL",
                    "effective_date": "2026-01-04",
                    "action_type": "cash_dividend",
                    "market": "us",
                    "currency": "USD",
                    "cash_dividend_per_share": 0.5,
                },
            ).status_code,
            200,
        )

        trades_resp = self.client.get(
            "/api/v1/portfolio/trades",
            params={"account_id": account_id, "page": 1, "page_size": 1},
        )
        self.assertEqual(trades_resp.status_code, 200)
        trades_payload = trades_resp.json()
        self.assertEqual(trades_payload["total"], 2)
        self.assertEqual(len(trades_payload["items"]), 1)
        self.assertEqual(trades_payload["items"][0]["trade_date"], "2026-01-03")

        cash_list_resp = self.client.get(
            "/api/v1/portfolio/cash-ledger",
            params={"account_id": account_id, "direction": "in"},
        )
        self.assertEqual(cash_list_resp.status_code, 200)
        cash_payload = cash_list_resp.json()
        self.assertEqual(cash_payload["total"], 1)
        self.assertEqual(cash_payload["items"][0]["direction"], "in")

        corp_list_resp = self.client.get(
            "/api/v1/portfolio/corporate-actions",
            params={"account_id": account_id, "action_type": "cash_dividend"},
        )
        self.assertEqual(corp_list_resp.status_code, 200)
        corp_payload = corp_list_resp.json()
        self.assertEqual(corp_payload["total"], 1)
        self.assertEqual(corp_payload["items"][0]["action_type"], "cash_dividend")

    def test_delete_event_endpoints_remove_records_and_allow_snapshot_recovery(self) -> None:
        create_resp = self.client.post(
            "/api/v1/portfolio/accounts",
            json={"name": "Main", "broker": "Demo", "market": "us", "base_currency": "USD"},
        )
        self.assertEqual(create_resp.status_code, 200)
        account_id = create_resp.json()["id"]

        cash_resp = self.client.post(
            "/api/v1/portfolio/cash-ledger",
            json={
                "account_id": account_id,
                "event_date": "2026-01-01",
                "direction": "in",
                "amount": 10000,
                "currency": "USD",
            },
        )
        trade_resp = self.client.post(
            "/api/v1/portfolio/trades",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "trade_date": "2026-01-02",
                "side": "buy",
                "quantity": 10,
                "price": 100,
                "fee": 0,
                "tax": 0,
                "market": "us",
                "currency": "USD",
            },
        )
        corp_resp = self.client.post(
            "/api/v1/portfolio/corporate-actions",
            json={
                "account_id": account_id,
                "symbol": "AAPL",
                "effective_date": "2026-01-03",
                "action_type": "cash_dividend",
                "market": "us",
                "currency": "USD",
                "cash_dividend_per_share": 1.0,
            },
        )
        self.assertEqual(cash_resp.status_code, 200)
        self.assertEqual(trade_resp.status_code, 200)
        self.assertEqual(corp_resp.status_code, 200)

        self._save_close("AAPL", date(2026, 1, 3), 100.0)
        snapshot_before = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"account_id": account_id, "as_of": "2026-01-03"},
        )
        self.assertEqual(snapshot_before.status_code, 200)
        self.assertEqual(snapshot_before.json()["accounts"][0]["positions"][0]["quantity"], 10.0)

        delete_trade = self.client.delete(f"/api/v1/portfolio/trades/{trade_resp.json()['id']}")
        self.assertEqual(delete_trade.status_code, 200)
        self.assertEqual(delete_trade.json()["deleted"], 1)

        snapshot_after_trade = self.client.get(
            "/api/v1/portfolio/snapshot",
            params={"account_id": account_id, "as_of": "2026-01-03"},
        )
        self.assertEqual(snapshot_after_trade.status_code, 200)
        self.assertEqual(snapshot_after_trade.json()["accounts"][0]["positions"], [])

        delete_cash = self.client.delete(f"/api/v1/portfolio/cash-ledger/{cash_resp.json()['id']}")
        self.assertEqual(delete_cash.status_code, 200)
        self.assertEqual(delete_cash.json()["deleted"], 1)

        delete_corp = self.client.delete(f"/api/v1/portfolio/corporate-actions/{corp_resp.json()['id']}")
        self.assertEqual(delete_corp.status_code, 200)
        self.assertEqual(delete_corp.json()["deleted"], 1)

        missing_trade = self.client.delete("/api/v1/portfolio/trades/999999")
        self.assertEqual(missing_trade.status_code, 404)

    def test_create_trade_busy_returns_409(self) -> None:
        with patch(
            "api.v1.endpoints.portfolio.PortfolioService.record_trade",
            side_effect=PortfolioBusyError("Portfolio ledger is busy; please retry shortly."),
        ):
            resp = self.client.post(
                "/api/v1/portfolio/trades",
                json={
                    "account_id": 1,
                    "symbol": "AAPL",
                    "trade_date": "2026-01-02",
                    "side": "buy",
                    "quantity": 10,
                    "price": 100,
                    "fee": 0,
                    "tax": 0,
                    "market": "us",
                    "currency": "USD",
                },
            )

        self.assertEqual(resp.status_code, 409)
        detail = resp.json()
        self.assertEqual(detail.get("error"), "portfolio_busy")

    def test_delete_trade_busy_returns_409(self) -> None:
        with patch(
            "api.v1.endpoints.portfolio.PortfolioService.delete_trade_event",
            side_effect=PortfolioBusyError("Portfolio ledger is busy; please retry shortly."),
        ):
            resp = self.client.delete("/api/v1/portfolio/trades/1")

        self.assertEqual(resp.status_code, 409)
        detail = resp.json()
        self.assertEqual(detail.get("error"), "portfolio_busy")

    def test_create_cash_ledger_busy_returns_409(self) -> None:
        with patch(
            "api.v1.endpoints.portfolio.PortfolioService.record_cash_ledger",
            side_effect=PortfolioBusyError("Portfolio ledger is busy; please retry shortly."),
        ):
            resp = self.client.post(
                "/api/v1/portfolio/cash-ledger",
                json={
                    "account_id": 1,
                    "event_date": "2026-01-02",
                    "direction": "in",
                    "amount": 1000,
                    "currency": "CNY",
                },
            )

        self.assertEqual(resp.status_code, 409)
        detail = resp.json()
        self.assertEqual(detail.get("error"), "portfolio_busy")

    def test_delete_cash_ledger_busy_returns_409(self) -> None:
        with patch(
            "api.v1.endpoints.portfolio.PortfolioService.delete_cash_ledger_event",
            side_effect=PortfolioBusyError("Portfolio ledger is busy; please retry shortly."),
        ):
            resp = self.client.delete("/api/v1/portfolio/cash-ledger/1")

        self.assertEqual(resp.status_code, 409)
        detail = resp.json()
        self.assertEqual(detail.get("error"), "portfolio_busy")

    def test_create_corporate_action_busy_returns_409(self) -> None:
        with patch(
            "api.v1.endpoints.portfolio.PortfolioService.record_corporate_action",
            side_effect=PortfolioBusyError("Portfolio ledger is busy; please retry shortly."),
        ):
            resp = self.client.post(
                "/api/v1/portfolio/corporate-actions",
                json={
                    "account_id": 1,
                    "symbol": "AAPL",
                    "effective_date": "2026-01-02",
                    "action_type": "split_adjustment",
                    "market": "us",
                    "currency": "USD",
                    "split_ratio": 2.0,
                },
            )

        self.assertEqual(resp.status_code, 409)
        detail = resp.json()
        self.assertEqual(detail.get("error"), "portfolio_busy")

    def test_delete_corporate_action_busy_returns_409(self) -> None:
        with patch(
            "api.v1.endpoints.portfolio.PortfolioService.delete_corporate_action_event",
            side_effect=PortfolioBusyError("Portfolio ledger is busy; please retry shortly."),
        ):
            resp = self.client.delete("/api/v1/portfolio/corporate-actions/1")

        self.assertEqual(resp.status_code, 409)
        detail = resp.json()
        self.assertEqual(detail.get("error"), "portfolio_busy")

    def test_csv_broker_list_endpoint(self) -> None:
        resp = self.client.get("/api/v1/portfolio/imports/csv/brokers")
        self.assertEqual(resp.status_code, 200)
        payload = resp.json()
        brokers = {item["broker"] for item in payload["brokers"]}
        self.assertIn("huatai", brokers)
        self.assertIn("citic", brokers)
        self.assertIn("cmb", brokers)

    def test_event_list_invalid_page_size_returns_422(self) -> None:
        resp = self.client.get("/api/v1/portfolio/trades", params={"page_size": 101})
        self.assertEqual(resp.status_code, 422)


if __name__ == "__main__":
    unittest.main()
