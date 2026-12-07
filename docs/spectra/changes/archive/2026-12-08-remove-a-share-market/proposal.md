## Why

使用者在台灣，主要交易美股（`BASE_CURRENCY=USD`），已明確要求「全部陸股的功能拿掉」。目前系統以 A 股（滬深京）為預設市場：無法辨識的代碼、空輸入、`MARKET_REVIEW_REGION` 都預設回到 `cn`；`akshare`、`tushare`、`efinance`、`baostock`、`pytdx`、`tickflow`、`mini-racer` 等依賴只為 A 股存在，拖慢安裝、打包，並在每次分析時產生與使用者無關的資料源嘗試、警告與設定項。

## What Changes

- **BREAKING** 不再接受陸股代碼：`600519`、`SH600519`、`600519.SH`、`000001.SZ`、`688xxx`、`8xxxxx`/`4xxxxx`/`920xxx`（北交所）、中證指數等，在 Web、API、CLI、Bot 一律回傳清楚的「已不支援陸股」訊息；台股裸碼的錯誤訊息提示加 `.TW` / `.TWO`。
- **BREAKING** 市場判定不再以 `cn` 作為預設或 fallback；無法判定的代碼視為不支援。
- **BREAKING** `MARKET_REVIEW_REGION` 移除 `cn`，預設改為 `us`；`both` 改為 `hk,us,jp,kr,tw`；舊設定中的 `cn` 被略過並記錄警告。
- **BREAKING** `BASE_CURRENCY` 未設定時預設改為 `USD`（`CNY` 仍可選，供既有 CNY 帳戶換算）。
- 移除只服務 A 股的資料源：`EfinanceFetcher`、`TencentFetcher`、`PytdxFetcher`、`BaostockFetcher`、`TickFlowFetcher`、`TickPlusFetcher`、`MiaoxiangFetcher`、`AkshareFundamentalAdapter`，以及 `src/patches/eastmoney_patch.py`。
- 移除混合資料源 `AkshareFetcher`、`TushareFetcher`（其港股路徑由既有的 Futu、Longbridge、YFinance 接手），先把 `is_hk_stock_code` 搬到共用市場工具。
- 移除 A 股專屬功能：籌碼分布（筹码）、主力資金流、龍虎榜、所屬板塊、板塊/概念排行、漲跌停家數與市場寬度、熱門股與漲停池、A 股公告情報、A 股指數（上證/深證/創業板/中證）路由、XSHG 交易日曆、`CN_PROFILE` / `CN_BLUEPRINT` 復盤策略、ETF 輪動（`--etf-rotation`）、市場結構與熱點服務、A 股 Prompt 規則（漲跌停、T+1）。
- 選股（`/screening`）改為美股：API `market` 只接受 `us`，刪除東財熱點/產業/CN 快照模組與 `/hotspots` 端點，內建策略改為 `market_scope: [us]`、`threshold_currency: USD`，依賴 A 股獨有欄位（`hot_money_activity`、`exclude_st`）的策略刪除。
- Agent 策略 `dragon_head`、`emotion_cycle`、`hot_theme` 刪除；`bottom_volume`、`shrink_pullback` 去除籌碼條件。
- Web：移除 `cn`/`CN`/`BSE` 市場選項、A 股驗證與正規化、`600519` 等範例與 placeholder、籌碼與 Tushare/Pytdx/TickFlow/TickPlus/妙想設定文案；`stocks.index.json` 刪除 CN/BSE 列。
- 既有資料保留可讀：含陸股代碼的分析歷史、決策訊號、`market=cn` 的持股帳戶照常顯示（市場標示為「陸股（已停用）」），只是不能新建或重新分析。
- 設定、文件、依賴同步：`.env.example`、`src/config.py`、`src/core/config_registry.py`、`requirements.txt`、Docker、打包腳本、GitHub workflow、`docs/*`、`docs/CHANGELOG.md`、`AGENTS.md` 中的 A 股描述。
- 測試：A 股專屬測試隨模組刪除；只是借用 `600519 贵州茅台` 當樣本的測試（含 `tests/fixtures/push_samples.py`、`tests/fixtures/push_golden/*`）改為美股/港股樣本，保留原有覆蓋。

## Non-Goals (optional)

（詳見 design.md 的 Goals / Non-Goals。）

## Capabilities

### New Capabilities

（無）

### Modified Capabilities

- `data-sourcing`: 市場判定不再含 `cn`；陸股代碼被拒絕；日 K / 即時報價 / 熔斷 / 基本面的資料源清單移除 A 股來源；移除籌碼分布需求。
- `daily-analysis-run`: 執行模式移除 `--etf-rotation`；自選股解析略過或拒絕陸股代碼；大盤復盤預設區域改為 `us`。
- `backtest`: 移除 ETF 輪動需求。
- `news-intelligence`: 移除 A 股公告維度與 A 股中文查詢規則。
- `agent-strategy-chat`: 工具清單移除籌碼、資金流、板塊排行。
- `ai-decision-report`: 儀表盤 `data_perspective` 不再產出籌碼；後處理移除籌碼可用性正規化。
- `base-currency`: 未設定時預設 `USD`；新帳戶不可選 `cn` 市場，既有 `cn` 帳戶仍以 `CNY` 換算。
- `currency-display`: 選股門檻預設貨幣改為 `USD`、只換算到 `us`；報告換算範例改用港股；移除 A 股大盤成交額換算需求。
- `web-api`: 新增「寫入時拒絕陸股代碼」與「既有陸股紀錄保留可讀」。

## Impact

- Affected specs: data-sourcing, daily-analysis-run, backtest, news-intelligence, agent-strategy-chat, ai-decision-report, base-currency, currency-display, web-api
- Affected code:
  - Modified: data_provider/base.py, data_provider/__init__.py, data_provider/realtime_types.py, data_provider/yfinance_fetcher.py, src/market_context.py, src/core/trading_calendar.py, src/core/market_profile.py, src/core/market_strategy.py, src/core/market_review.py, src/core/pipeline.py, src/market_analyzer.py, src/analyzer.py, src/report_language.py, src/notification.py, src/share_image.py, src/config.py, src/core/config_registry.py, src/services/stock_code_utils.py, src/services/name_to_code_resolver.py, src/services/data_capability_service.py, src/services/daily_market_context.py, src/services/market_light_service.py, src/services/market_light_alerts.py, src/services/screening_service.py, src/services/screening/pipeline.py, src/services/screening/strategy.py, src/services/screening/strategies/*.yaml, src/data/stock_mapping.py, src/data/stock_index_loader.py, src/utils/market_review_region.py, src/agent/tools/data_tools.py, src/agent/tools/market_tools.py, src/agent/executor.py, src/agent/agents/intel_agent.py, src/storage.py, templates/report_markdown.j2, api/v1/schemas/portfolio.py, api/v1/schemas/stocks.py, api/v1/endpoints/screening.py, bot/commands/*.py, bot/dispatcher.py, main.py, strategies/bottom_volume.yaml, strategies/shrink_pullback.yaml, apps/dsa-web/src (types, utils/stockCode.ts, utils/validation.ts, utils/chatStockCode.ts, pages, locales, i18n), apps/dsa-web/public/stocks.index.json, .env.example, requirements.txt, docker/Dockerfile, scripts/build-backend-macos.sh, scripts/build-backend.ps1, scripts/check_env.py, scripts/test.sh, .github/workflows/00-daily-analysis.yml, .github/workflows/ci.yml, docs/market-support.md, docs/full-guide.md, docs/full-guide_EN.md, docs/data-source-stability.md, docs/CHANGELOG.md, AGENTS.md, tests/fixtures/push_samples.py, tests/fixtures/push_golden/
  - New: (none)
  - Removed: data_provider/akshare_fetcher.py, data_provider/tushare_fetcher.py, data_provider/efinance_fetcher.py, data_provider/tencent_fetcher.py, data_provider/pytdx_fetcher.py, data_provider/baostock_fetcher.py, data_provider/tickflow_fetcher.py, data_provider/tickplus_fetcher.py, data_provider/miaoxiang_fetcher.py, data_provider/fundamental_adapter.py, src/patches/eastmoney_patch.py, src/core/etf_rotation.py, src/services/etf_rotation_service.py, src/services/market_structure_service.py, src/services/market_hotspot_service.py, src/market_structure_prompt.py, src/services/screening/snapshot.py (CN parts), src/services/screening/hotspot.py, src/services/screening/industry.py, strategies/dragon_head.yaml, strategies/emotion_cycle.yaml, strategies/hot_theme.yaml, scripts/fetch_tushare_stock_list.py, docs/TUSHARE_STOCK_LIST_GUIDE.md, docs/etf-rotation.md, docs/tickplus.md, and the A-share-only tests listed in tasks.md
- Dependencies removed: akshare, tushare, efinance, baostock, pytdx, tickflow, mini-racer
- Concurrency note: another branch is cherry-picking upstream fixes into data_provider/, src/, portfolio and IBKR import at the same time; every task names functions and behavior, not line numbers, and each batch starts by rebasing on main.
