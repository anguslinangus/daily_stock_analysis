# -*- coding: utf-8 -*-
"""
===================================
数据源策略层 - 包初始化
===================================

本包实现策略模式管理多个数据源，实现：
1. 统一的数据获取接口
2. 自动故障切换
3. 防封禁流控策略

支持市场：港股、美股、日股、韩股、台股（陆股已移除）。

数据源（优先级数字越小越优先，可用 *_PRIORITY 覆盖）：
- YfinanceFetcher - 永远注册，覆盖 hk/us/jp/kr/tw
- LongbridgeFetcher - 配置长桥凭据时注册（美股/港股）
- FutuFetcher - 配置 FUTU_OPEND_HOST 时注册（港股）
- FinnhubFetcher / AlphaVantageFetcher - 配置 API Key 时注册（美股）
"""

from .base import BaseFetcher, DataFetcherManager
from src.services.market_symbol_utils import is_hk_stock_code
from .yfinance_fetcher import YfinanceFetcher
from .longbridge_fetcher import LongbridgeFetcher
from .finnhub_fetcher import FinnhubFetcher
from .alphavantage_fetcher import AlphaVantageFetcher
from .us_index_mapping import is_us_index_code, is_us_stock_code, get_us_index_yf_symbol, US_INDEX_MAPPING

__all__ = [
    'BaseFetcher',
    'DataFetcherManager',
    'YfinanceFetcher',
    'LongbridgeFetcher',
    'FinnhubFetcher',
    'AlphaVantageFetcher',
    'is_us_index_code',
    'is_us_stock_code',
    'is_hk_stock_code',
    'get_us_index_yf_symbol',
    'US_INDEX_MAPPING',
]
