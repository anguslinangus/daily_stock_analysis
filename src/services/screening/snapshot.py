# -*- coding: utf-8 -*-
# Derived from AlphaSift revision 9f522747caafd3c0b1ddb7e14d5cf44c8580b6cf.
# Licensed under Apache-2.0 and modified for daily_stock_analysis.
"""Market snapshot fetcher.

Fetches the full-universe snapshot used by screening. Only the US market is
supported; the snapshot comes from the yfinance adapter in ``snapshot_us``.
This is separate from single-stock realtime quotes.
"""

import logging

import pandas as pd

logger = logging.getLogger(__name__)


def fetch_snapshot_with_fallback(
    *,
    required_columns: list[str] | None = None,
    market: str = "us",
) -> pd.DataFrame:
    """Fetch the screening snapshot for ``market`` (only ``us``)."""
    if market != "us":
        raise ValueError(f"Unsupported snapshot market: {market!r} (supported: us)")
    return _fetch_us_snapshot_with_fallback(required_columns)


def _fetch_us_snapshot_with_fallback(
    required_columns: list[str] | None = None,
) -> pd.DataFrame:
    """Fetch US equity snapshot via yfinance adapter."""
    from src.services.screening.snapshot_us import fetch_us_snapshot

    df = fetch_us_snapshot()
    missing = _missing_required_columns(df, required_columns or [])
    if missing:
        logger.warning("US snapshot missing columns: %s", ",".join(missing))
    return df


def _missing_required_columns(df: pd.DataFrame, required_columns: list[str]) -> list[str]:
    missing: list[str] = []
    for col in required_columns:
        if col not in df.columns:
            missing.append(col)
            continue
        if df[col].dropna().empty:
            missing.append(col)
    return missing
