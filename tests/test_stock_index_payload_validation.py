# -*- coding: utf-8 -*-
"""Tests for stock-index payload validation (remote auto-update removed)."""

from __future__ import annotations

import logging
from pathlib import Path

import pytest

from src.data import stock_index_loader as service


def _stock_index_payload(size: int = 100, *, name: str = "腾讯控股") -> list[list[object]]:
    return [
        [
            f"{index:05d}.HK",
            f"{index:05d}",
            name,
            "tengxunkonggu",
            "txkg",
            [],
            "HK",
            "stock",
            True,
            100,
        ]
        for index in range(size)
    ]


def _a_share_stock_index_payload(market: str, size: int = 100) -> list[list[object]]:
    payload = _stock_index_payload(size=size)
    payload[0][0] = "920964.BJ" if market == "BSE" else "600519.SH"
    payload[0][1] = "920964" if market == "BSE" else "600519"
    payload[0][2] = "润农节水" if market == "BSE" else "贵州茅台"
    payload[0][6] = market
    return payload


def test_remote_stock_index_downloader_is_removed() -> None:
    """The index is frozen (design Q5): no remote download or config switch remains."""
    from src.config import Config

    for name in (
        "refresh_remote_stock_index_cache",
        "settings_from_config",
        "RemoteStockIndexSettings",
        "DEFAULT_STOCK_INDEX_REMOTE_URL",
    ):
        assert not hasattr(service, name), name
    assert "stock_index_remote_update_enabled" not in Config.__dataclass_fields__


def test_stock_index_remote_service_module_is_removed() -> None:
    """Payload validation lives in the loader; the remote service module is gone."""
    import importlib

    with pytest.raises(ModuleNotFoundError):
        importlib.import_module("src.services.stock_index_remote_service")


@pytest.mark.parametrize("market", ["CN", "BSE"])
def test_validate_stock_index_payload_rejects_mainland_a_share_markets(market: str) -> None:
    payload = _a_share_stock_index_payload(market)

    assert market not in service.SUPPORTED_STOCK_INDEX_MARKETS
    with pytest.raises(ValueError, match="unsupported market"):
        service.validate_stock_index_payload(payload)


def test_validate_stock_index_payload_accepts_jp_and_kr_markets() -> None:
    payload = _stock_index_payload()
    payload[0][0] = "7203.T"
    payload[0][1] = "7203.T"
    payload[0][6] = "JP"
    payload[1][0] = "000660.KS"
    payload[1][1] = "000660.KS"
    payload[1][6] = "KR"

    assert service.validate_stock_index_payload(payload) is payload


@pytest.mark.parametrize("popularity", [None, "100", True, float("nan"), float("inf")])
def test_validate_stock_index_payload_rejects_invalid_popularity(popularity: object) -> None:
    payload = _stock_index_payload()
    payload[0][9] = popularity

    with pytest.raises(ValueError, match="popularity"):
        service.validate_stock_index_payload(payload)


def test_validate_stock_index_payload_rejects_missing_popularity() -> None:
    payload = _stock_index_payload()
    payload[0] = payload[0][:9]

    with pytest.raises(ValueError):
        service.validate_stock_index_payload(payload)


def test_missing_remote_stock_index_cache_is_silent(tmp_path: Path, caplog: pytest.LogCaptureFixture) -> None:
    cache_path = tmp_path / "missing" / "stocks.index.json"

    with caplog.at_level(logging.WARNING, logger="src.data.stock_index_loader"):
        assert service.is_valid_remote_stock_index_file(cache_path) is False

    assert not any("cached remote index is invalid" in record.getMessage() for record in caplog.records)


@pytest.mark.parametrize(
    "payload",
    [
        {},
        [["00700.HK"]],
        _stock_index_payload(size=99),
    ],
)
def test_validate_stock_index_payload_rejects_bad_payloads(payload: object) -> None:
    with pytest.raises(ValueError):
        service.validate_stock_index_payload(payload)
