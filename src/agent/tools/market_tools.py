# -*- coding: utf-8 -*-
"""
Market tools — wraps DataFetcherManager market-level methods as agent tools.

Tools:
- get_market_indices: major market index data
"""

import logging

from src.agent.tools.registry import ToolParameter, ToolDefinition, ToolPolicy

logger = logging.getLogger(__name__)

_MARKET_READ_POLICY = ToolPolicy.declared(
    read_only=True,
    side_effects=["network_read"],
    permissions=["market_data:read"],
)

MARKET_INDEX_REGIONS = ("hk", "us", "jp", "kr", "tw")


def _get_fetcher_manager():
    """Lazy import to avoid circular deps."""
    from data_provider import DataFetcherManager
    return DataFetcherManager()


# ============================================================
# get_market_indices
# ============================================================

def _handle_get_market_indices(region: str = "us") -> dict:
    """Get major market indices."""
    region = str(region or "us").strip().lower()
    if region not in MARKET_INDEX_REGIONS:
        return {
            "error": (
                f"Unsupported market region '{region}'; "
                f"supported regions: {', '.join(MARKET_INDEX_REGIONS)}"
            )
        }
    manager = _get_fetcher_manager()
    indices = manager.get_main_indices(region=region)

    if not indices:
        return {"error": f"No market index data available for region '{region}'"}

    return {
        "region": region,
        "indices_count": len(indices),
        "indices": indices,
    }


get_market_indices_tool = ToolDefinition(
    name="get_market_indices",
    description="Get major market indices (e.g., S&P 500, Nasdaq, Dow for US; Hang Seng for "
                "Hong Kong; Nikkei 225 for Japan; KOSPI for Korea; TAIEX for Taiwan). "
                "Provides market overview.",
    parameters=[
        ToolParameter(
            name="region",
            type="string",
            description="Market region: 'hk' Hong Kong, 'us' US, 'jp' Japan, 'kr' Korea, "
                        "'tw' Taiwan (default: 'us')",
            required=False,
            default="us",
            enum=list(MARKET_INDEX_REGIONS),
        ),
    ],
    handler=_handle_get_market_indices,
    category="market",
    policy=_MARKET_READ_POLICY,
)


ALL_MARKET_TOOLS = [
    get_market_indices_tool,
]
