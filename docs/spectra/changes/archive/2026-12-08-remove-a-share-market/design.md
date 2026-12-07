## Context

本 fork 原本以 A 股為主要市場，港股、美股、日股、韓股、台股是後加的。盤點結果（2026-12-07，以函式名稱為準；另一個分支正在把上游修正 cherry-pick 進 `data_provider/`、`src/`、portfolio、IBKR 匯入，行號會漂移）：

| 區域 | A 股專屬（整檔刪除） | 混合（只刪 cn 分支） | 估計規模 |
| --- | --- | --- | --- |
| 資料源 | `efinance_fetcher`(1384 行)、`tencent_fetcher`(279)、`pytdx_fetcher`(517)、`baostock_fetcher`(395)、`tickflow_fetcher`(1227)、`tickplus_fetcher`(224)、`miaoxiang_fetcher`(400)、`fundamental_adapter`(625)、`src/patches/eastmoney_patch.py`(182) | `akshare_fetcher`(2602，約 300 行港股)、`tushare_fetcher`(1657，港股 `hk_daily`/`hk_basic`)、`data_provider/base.py`(5074，約 1500 行 cn：A 股指數路由、籌碼、板塊、資金流、龍虎榜、市場統計、cn 即時報價迴圈)、`realtime_types.py`、`yfinance_fetcher`（`.SS/.SZ/.BJ` 與 cn 指數） | 刪約 7,000 行，改約 2,000 行 |
| 市場判定 | — | `src/market_context.py` `detect_market`、`trading_calendar.get_market_for_stock` / `compute_effective_region`、`src/services/stock_code_utils.py`、`src/data/stock_mapping.py`、`src/data/stock_index_loader.py`、`name_to_code_resolver.py`（約 300 行 akshare 名稱表） | 改約 800 行 |
| 功能 | `src/core/etf_rotation.py`(358)、`etf_rotation_service.py`(492)、`market_structure_service.py`(703)、`market_hotspot_service.py`(691)、`market_structure_prompt.py`(186)、`screening/hotspot.py`(1741)、`screening/industry.py`(831)、`screening/snapshot.py` 的 CN 部分 | `market_review.py`、`market_strategy.py` `CN_BLUEPRINT`、`market_profile.py` `CN_PROFILE`、`market_analyzer.py`(2285)、`pipeline.py`(4525) 的籌碼/板塊/資金流、`analyzer.py` 籌碼機制與 Prompt、`daily_market_context.py`、`market_light_*`、`share_image.py`、`notification.py`、`report_language.py`、`templates/report_markdown.j2` | 刪約 6,000 行，改約 1,500 行 |
| Agent / Bot / API | `strategies/dragon_head.yaml`、`emotion_cycle.yaml`、`hot_theme.yaml` | `agent/tools/data_tools.py`（籌碼、資金流工具）、`market_tools.py`、`executor.py`、`intel_agent.py`、bot 範例與驗證訊息、`api/v1/schemas/*` 的 `cn` Literal、`/screening/hotspots` | 約 40 檔 |
| 設定 | `TUSHARE_*`、`TICKFLOW_*`、`TICKPLUS_*`、`MX_*`、`PYTDX_*`、`EFINANCE_*`、`AKSHARE_*`、`BAOSTOCK_PRIORITY`、`TENCENT_PRIORITY`、`ENABLE_CHIP_DISTRIBUTION`、`ENABLE_EASTMONEY_PATCH`、`ETF_ROTATION_*`、`SNAPSHOT_SOURCE_PRIORITY`、`SCREENING_EASTMONEY_*`、`REALTIME_SOURCE_PRIORITY` | `STOCK_LIST` 範例 `600519,300750,002594`、`BASE_CURRENCY=CNY`、`MARKET_REVIEW_REGION=cn`、`FUTU_HK_REALTIME_SOURCE_PRIORITY` 含 akshare | `.env.example`、`src/config.py`、`config_registry.py` |
| Web | `StockScreeningPage` 的 CN 快照/熱點、設定文案中的 Tushare/Pytdx/TickFlow/TickPlus/妙想/籌碼 | 約 26 檔非測試（市場聯集型別、`stockCode.ts`、`validation.ts`、`chatStockCode.ts`、placeholder、範例）、`stocks.index.json`（3.3 MB，5,240 CN + 315 BSE 列） | 約 306 處非測試、約 1,600 處測試（74 檔） |
| 測試 | 約 25 檔 A 股專屬（`test_akshare_*`、`test_tushare_*`、`test_tickflow_*`、`test_etf_rotation` 等） | 約 219 檔借用 `600519`/`茅台` 當樣本；`tests/fixtures/push_samples.py` 與 `push_golden/` 13 檔 | 最大量的工作 |
| 依賴/部署 | `akshare`、`tushare`、`efinance`、`baostock`、`pytdx`、`tickflow`、`mini-racer` | `docker/Dockerfile`（`import efinance`）、`build-backend-macos.sh` / `build-backend.ps1`（akshare calendar、py_mini_racer）、`ci.yml` eastmoney_patch 匯入 smoke、`00-daily-analysis.yml`、`scripts/test.sh` | 約 10 檔 |

上表的行數取自 `wc -l`；「改約 N 行」為估計，實作後以 `git diff --stat` 確認。

使用者現有資料（唯讀查詢 `data/stock_analysis.db`，未含最新 WAL）：分析歷史 13 列無陸股代碼；`decision_signals` 有 1 列 `cn`（`588200`）；`portfolio_accounts` 有 2 列 `market=cn`；使用者 `.env` 的 `STOCK_LIST` 無陸股代碼、未設 `MARKET_REVIEW_REGION`（目前執行時回落 `cn`）。

## Goals / Non-Goals

**Goals:**

- 任何入口（Web、API、CLI、Bot、自選股、Agent 工具）都不再把代碼判定為陸股，也不再呼叫任何 A 股資料源。
- 陸股代碼得到一致、清楚的拒絕訊息，而不是「無資料」或錯誤市場的報告。
- 港股、美股、日股、韓股、台股的既有功能行為不變（大盤復盤、即時報價、日 K、基本面、警示、持股、決策訊號）。
- 既有含陸股代碼的歷史、訊號、帳戶仍可開啟閱讀。
- 移除只為 A 股存在的依賴，縮小安裝與打包體積。
- 每個批次結束時測試全綠，可以單獨合入。

**Non-Goals:**

- 不新增任何市場的新功能（例如台股市場寬度、美股板塊排行、裸碼自動判為台股）。
- 不重新校準美股選股策略的因子權重；只做貨幣與市場範圍轉換，校準留給後續 change。
- 不遷移或刪除資料庫中既有的 `cn` 列，不做 schema 遷移。
- 不調整排程時間 `SCHEDULE_TIME` 預設值（18:00 是 A 股收盤後習慣，美股使用者可自行設定）。
- 不改 `MARKET_REVIEW_COLOR_SCHEME`（紅漲綠跌在台股也適用，不是 A 股專屬）。
- 不尋找新的港股/美股股票清單來源；`stocks.index.json` 先凍結。

## Decisions

### Reject A-share codes at a single gate

新增共用函式 `is_mainland_a_share_code(code)`（放在 `src/services/market_symbol_utils.py`，與既有 JP/KR/TW 後綴規則同處），辨識 `SH/SZ/BJ` 前綴、`.SH/.SZ/.SS/.BJ` 後綴、`csi` 指數、以及不帶後綴的 6 位數字。所有入口（`normalize_stock_code` 之後的 `DataFetcherManager`、`api/v1` 的分析/自選股/警示/持股交易/決策訊號請求、`main.py` 的股票清單解析、bot `analyze`/`ask`/`research`、Agent 工具）都呼叫同一個函式，並丟出新的 `UnsupportedMarketError`（`DataFetchError` 子類，API 對應 HTTP 400、`error_code` 為 `unsupported_market_cn`）。訊息為中英雙語：「已不再支援陸股（滬深京）代碼：{code}。台股請加 .TW 或 .TWO 後綴。」

替代方案：只把 `_DAILY_MARKET_FETCHER_SUPPORT` 裡的 cn 清空，讓陸股自然「抓不到資料」。被否決，因為使用者會得到看似正常但全是缺漏的報告，而且各入口的錯誤訊息不一致。

### Market detection without a cn fallback

`detect_market`、`_market_tag`、`get_market_for_stock`、`compute_effective_region`、`get_market_strategy_blueprint`、`get_profile`、`get_market_role`、`get_market_guidelines` 不再回傳或回落到 `cn`。空輸入或無法辨識的代碼回傳 `None`（呼叫端視為不支援）；需要「某個預設市場」的復盤/Prompt 情境回落到 `us`。5 位數字仍為港股；6 位數字一律由閘門拒絕（不自動判為台股，避免把 `600519` 誤判為台股 `600519.TW`）。

### Hong Kong data via Futu, Longbridge and YFinance

`AkshareFetcher` 與 `TushareFetcher` 都有港股路徑，但都依賴 A 股生態（akshare 走東財 push2、需 `mini-racer`；tushare 需付費 token）。整檔刪除，港股日 K 由 `LongbridgeFetcher`（設定時）、`FutuFetcher`（設定時）、`YfinanceFetcher`（永遠可用）提供；`FUTU_HK_REALTIME_SOURCE_PRIORITY` 預設改為 `futu,longbridge,yfinance`，舊值中的 `akshare` 被略過並記錄一次警告。刪除前先把 `is_hk_stock_code` 與 `_is_us_code` 搬到 `src/services/market_symbol_utils.py`，`data_provider/__init__.py` 改為從那裡 re-export，`trading_calendar` 的匯入不變。

替代方案：保留瘦身版 `AkshareHkFetcher`（約 300 行）。若使用者沒有 Futu/Longbridge，港股即時報價只剩 yfinance（可能延遲 15 分鐘）。列為開放問題 Q2。

### Chip and A-share-only fields become legacy-optional

`chip_structure`、`capital_flow`、`belong_boards`、`dragon_tiger` 等欄位不再由新分析產生，但 Schema 與渲染端保留為選填：舊報告仍顯示原內容，新報告不出現該區塊。`ENABLE_CHIP_DISTRIBUTION` 被移除；`analysis_context_pack` 的 chip 區塊對所有市場固定為 `not_supported`。

替代方案：直接刪除欄位。被否決，因為 `analysis_history` 的 JSON 由 Web 歷史頁與分享圖讀取，刪欄位會讓舊報告渲染失敗。

### Market review defaults to us

`MARKET_REVIEW_REGION` 合法值改為 `hk,us,jp,kr,tw,both`，`both` 代表 `hk,us,jp,kr,tw`，未設定或全部非法時為 `us`。逗號清單中的 `cn` 被略過並記錄一次警告（不讓舊 `.env` 啟動失敗）。刪除 `CN_PROFILE`、`CN_BLUEPRINT`、市場寬度、板塊排行、漲跌停家數、成交額「亿」單位；由於 `has_market_stats` 只有 cn 為真，相關渲染（Markdown、分享圖、Web 面板）整段移除。

### Screening moves to US

美股快照 `snapshot_us.py`（yfinance、S&P 500）已存在，但 10 個內建策略都是 `market_scope: [cn]`，導致美股目前沒有可用策略。本 change：API `market` 只接受 `us`、預設 `us`；Web 選股頁 `MARKET_IDS` 改為 `['us']`；刪除東財熱點、產業、CN 快照與 `/screening/hotspots` 端點；內建策略改為 `market_scope: [us]`、`threshold_currency: USD`，金額門檻以 1 USD = 7.2 CNY 換算後取整（例如 `amount_min: 200000000` → `28000000`）；使用 `hot_money_activity_min` 或依賴 `exclude_st` 才有意義的策略刪除；使用 `turnover_rate_min`/`volume_ratio_min` 的策略，在實作時先確認 `snapshot_us.py` 是否產出該欄位，沒有就移除該條件並在策略 `description` 註明。

替代方案：整頁移除選股。列為開放問題 Q3。

### ETF rotation is removed entirely

ETF 輪動只有 CLI 入口（`--etf-rotation`），池子 `510300` 等全部是 A 股 ETF，日曆固定 `cn`。整個刪除（`src/core/etf_rotation.py`、`etf_rotation_service.py`、`ETF_ROTATION_*` 設定、`docs/etf-rotation.md`）。若未來需要美股 ETF 輪動，以新 change 重新引入。

### Legacy A-share records stay readable

不做資料遷移。讀取端（歷史列表與詳情、決策訊號列表、持股帳戶與部位、分享圖）接受既有 `cn` 值並標示「陸股（已停用）」；寫入端（新建帳戶、新增交易、新增警示、重新分析、新增決策訊號）拒絕 `cn` 與陸股代碼。API 的 response model 保留 `cn` 於 Literal，request model 移除 `cn`。`base-currency` 的 `cn → CNY` 對應保留，讓既有 CNY 帳戶仍能換算。ORM 欄位 `market` 的預設值由 `cn` 改為 `us`（只影響未指定市場的新列）。`STOCK_LIST` 中的陸股代碼在每次執行時被略過並記錄警告（不讓排程整次失敗）；`--stocks` 明確指定陸股代碼時沿用既有規則拒絕整次執行（結束碼 1）。

### Freeze the stock index without CN rows

`apps/dsa-web/public/stocks.index.json` 與後端索引載入器刪除 `CN`、`BSE` 列與 `csi` 指數列；`SUPPORTED_STOCK_INDEX_MARKETS` 移除 `CN`、`BSE`。重新產生索引的 `scripts/fetch_tushare_stock_list.py`、`refresh_stock_index.py` 的 Tushare 抓取路徑刪除；`generate_index_from_csv.py` 保留（可從 CSV 產生），`refresh_stock_index.py --skip-fetch` 繼續可用。港股/美股清單之後的更新來源列為開放問題 Q5。

### Base currency defaults to USD

`BASE_CURRENCY` 未設定或非法時改為 `USD`；`CNY` 保留為可選值。選股 `threshold_currency` 省略時改為 `USD`。

### Expand, migrate, contract batch order

先「擴展」：新增閘門與共用市場工具、讓入口拒絕陸股（此時 A 股程式碼仍在，但已不可達）。再「遷移」：逐一刪除資料源、功能、UI，每批附帶自己的測試改寫。最後「收斂」：刪除設定項、依賴、部署腳本、文件。每批結束時 `pytest -m "not network"`、web vitest + build 全綠，可以單獨合入或回退。

## Implementation Contract

**行為：**

- `POST /api/v1/analysis/analyze` 帶 `stock_code` 為 `600519`、`SH600519`、`600519.SH`、`000001.SZ`、`688981`、`830799.BJ`、`920001`：回 HTTP 400，body 的 `error_code` 為 `unsupported_market_cn`，訊息含原始代碼。`AAPL`、`HK00700`、`00700.HK`、`2330.TW`、`7203.T`、`005930.KS` 照常。
- `python main.py --stocks 600519,AAPL`：結束碼 1，stderr 含 `unsupported_market_cn` 與 `600519`。`STOCK_LIST=600519,AAPL` 的排程執行：只分析 `AAPL`，日誌有一次 `skipped_a_share_codes=600519` 警告。
- Bot `/analyze 600519`：回覆拒絕訊息，不建立任務。
- `MARKET_REVIEW_REGION` 未設定：執行美股復盤；設為 `cn,us`：執行美股復盤並記錄一次警告；設為 `both`：依序執行 hk、us、jp、kr、tw。
- `GET /api/v1/system/config/schema` 不再包含被移除的設定鍵；`MARKET_REVIEW_REGION` 選項不含 `cn`；`BASE_CURRENCY` 預設 `USD`。
- `pip install -r requirements.txt` 後 `python -c "import akshare"` 失敗（套件不再安裝）；`python main.py --help` 不含 `--etf-rotation`。
- 開啟既有 `market=cn` 的持股帳戶：顯示部位與 CNY 換算；建立帳戶時市場選單沒有「陸股」；API 以 `market=cn` 建帳戶回 422。

**錯誤形態：** `UnsupportedMarketError(code, market_hint="cn")`；API 以 400 與 `{"error_code": "unsupported_market_cn", "message": ...}` 回應；Pydantic request model 以 Literal 驗證失敗時回 422（沿用既有行為）。

**驗收：** 每批的驗證命令列在 tasks.md；全部批次完成後執行：

- `REPORT_LANGUAGE=zh .venv/bin/python -m pytest -q -m "not network"`
- `cd apps/dsa-web && npx vitest run --maxWorkers=3 && npm run build`
- `.venv/bin/python scripts/check_ai_assets.py`
- `.venv/bin/python -m pytest -q tests/test_no_emoji_governance.py`
- `grep -rIl -E "akshare|tushare|efinance|baostock|pytdx|tickflow|eastmoney_patch" --include=*.py src data_provider api bot main.py` 無輸出

**範圍內：** 上述 Context 表格列出的所有檔案與設定、測試改寫、文件與 CHANGELOG。

**範圍外：** 資料庫列遷移、新市場功能、美股策略因子校準、港股/美股股票清單新來源、`docs/spectra/changes/archive/` 歷史文件（保持原樣）。

## Risks / Trade-offs

- [港股即時報價失去免費的東財來源，沒有 Futu/Longbridge 時只剩 yfinance（可能延遲）] → 開放問題 Q2；文件 `docs/market-support.md` 註明港股即時報價來源與延遲。
- [與並行的 upstream cherry-pick 衝突，特別是 `data_provider/base.py`、`src/core/pipeline.py`] → 每批開始前 rebase 到 main；任務以函式名稱定位；`base.py` 的修改集中在批次 3 一次完成，縮短衝突窗口。
- [約 219 個測試檔借用 `600519` 樣本，改寫量大且容易誤刪覆蓋] → 規則：只有測試標的本身是 A 股功能才刪除；其餘以 `AAPL`（美股）或 `HK00700`（港股）替換，斷言內容只改代碼、名稱、貨幣，不改邏輯；每批結束時比較測試數量，差額必須等於被刪除的 A 股專屬測試數量。
- [`push_golden` 快照改寫可能掩蓋真實格式回歸] → 先只替換樣本資料並重新產生 golden，人工 diff 確認差異只在代碼、名稱、貨幣符號。
- [舊 `.env` 仍含被移除的鍵（例如 `TUSHARE_TOKEN`）] → 未知鍵本來就被忽略；`scripts/check_env.py` 與設定頁不再顯示它們，不會報錯。
- [6 位數字台股裸碼（例如 `006208`）以前被當 A 股，現在被拒絕] → 拒絕訊息提示加 `.TW`；行為比以前（拿錯市場資料）更清楚。
- [移除 `mini-racer` 與 akshare 後桌面打包腳本的 `--collect-data akshare` 與 calendar.json 檢查會失敗] → 批次 6（任務 6.2）同步修改兩個打包腳本，並以 `python -m PyInstaller` dry-run 或 CI 的 docker-build 驗證。

## Migration Plan

1. 部署批次 1–2 後，陸股代碼已被拒絕、`MARKET_REVIEW_REGION` 預設 `us`；此時可觀察一週日誌中的 `skipped_a_share_codes` 與 `unsupported_market_cn`，確認沒有誤判。
2. 批次 3–7 逐一刪除程式碼，每批可單獨回退（`git revert` 該批 commit）。
3. 批次 6（任務 6.2）移除依賴；回退時需重新 `pip install -r requirements.txt`。
4. 使用者端：若 `.env` 有 `MARKET_REVIEW_REGION=cn` 或 `TUSHARE_TOKEN`，不需動作；建議依 CHANGELOG 清理。

## Open Questions

2026-12-07 使用者回覆「全照建議」：下表 Q1–Q7 全部依建議定案，無待決問題。

| # | 問題 | 定案 |
| --- | --- | --- |
| Q1 | 港股保留嗎？ | 保留港股、美股、日股、韓股、台股；只拿掉滬深京。 |
| Q2 | 港股是否保留一個瘦身的 akshare 港股來源？ | 不保留；港股由 Futu/Longbridge/yfinance 提供，換得移除 akshare 與 mini-racer。若使用者常看港股即時價，再改為保留。 |
| Q3 | 選股頁要改成美股還是整頁移除？ | 改成美股（後端已有 S&P 500 快照），策略因子校準另開 change。 |
| Q4 | `BASE_CURRENCY` 預設改 `USD`？ | 改；使用者已設 USD，預設值只影響新安裝。 |
| Q5 | 股票自動補全索引之後怎麼更新港股/美股清單？ | 本 change 先凍結（刪 CN/BSE 列）；之後另開 change 改用 yfinance 或 CSV 來源。 |
| Q6 | 大盤復盤取代 A 股的預設區域？ | `us`；`both` 為 hk,us,jp,kr,tw。 |
| Q7 | 既有 `market=cn` 的 2 個持股帳戶怎麼辦？ | 保留可讀、可刪除，不可新增交易；使用者可自行刪除。 |
