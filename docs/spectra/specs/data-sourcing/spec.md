# data-sourcing Specification

## Purpose

定義多市場行情資料（日 K、即時報價、籌碼、基本面）如何從多個資料源取得、依優先序 fallback、以熔斷保護，並以統一格式交給分析流程。實作位於 `data_provider/`（`base.py` 的 `BaseFetcher`、`DataFetcherManager`）與 `src/services/stock_list_parser.py`。

## Requirements

### Requirement: 股票代碼正規化與市場判定

系統 SHALL 將使用者輸入的股票代碼正規化（`normalize_stock_code`），並判定所屬市場（cn / hk / us / jp / kr / tw）。判定順序為 us → hk → jp/kr/tw（僅依後綴）→ 其餘預設為 cn。

#### Scenario: A 股前後綴被移除

- **WHEN** 輸入 `SH600519`、`600519.SH` 或 `600519`
- **THEN** 系統視為同一支 A 股 `600519`，市場為 cn

#### Scenario: 港股代碼補零

- **WHEN** 輸入 `hk1810` 或 `1810.HK`
- **THEN** 系統正規化為 `HK01810`，市場為 hk

#### Scenario: 日韓台股需後綴

- **WHEN** 輸入 `7203.T`、`005930.KS` 或 `2330.TW`
- **THEN** 系統保留原樣並分別判定為 jp、kr、tw

#### Scenario: 裸台股代碼不會被判為台股

- **WHEN** 輸入不帶 `.TW` / `.TWO` 後綴的純數字台股代碼
- **THEN** 系統 SHALL NOT 將其判定為 tw 市場

#### Scenario: 不支援的標的

- **WHEN** 輸入無法解析為任何支援標的的代碼
- **THEN** `get_daily_data` 拋出 `DataFetchError`

### Requirement: 日 K 多資料源優先序與 fallback

系統 SHALL 依資料源 `priority`（數字越小越優先）依序嘗試取得日 K；某資料源失敗時改試下一個。免費資料源（Efinance、Akshare、Pytdx、Baostock、YFinance、Tencent）永遠註冊；需 token 的資料源（TickPlus、Tushare、TickFlow、Longbridge、Futu、Finnhub、AlphaVantage 等）僅在設定後註冊。各資料源優先序可用 `*_PRIORITY` 環境變數覆寫。

#### Scenario: 非 A 股市場只用支援該市場的資料源

- **WHEN** 請求港股、美股、日韓台股日 K
- **THEN** 系統只嘗試支援該市場的資料源

#### Scenario: 美股固定順序

- **WHEN** 請求美股日 K 且偏好 Longbridge
- **THEN** 嘗試順序為 Longbridge → Finnhub → AlphaVantage → YFinance

#### Scenario: 所有資料源皆失敗

- **WHEN** 個股所有資料源都失敗
- **THEN** 系統拋出 `DataFetchError` 並列出各資料源錯誤
- **AND** 若標的為指數，改為回傳空 DataFrame

#### Scenario: 統一輸出欄位

- **WHEN** 任一資料源成功回傳
- **THEN** 結果 SHALL 包含 `date, open, high, low, close, volume, amount, pct_chg` 標準欄位

### Requirement: 資料源熔斷

系統 SHALL 對每個「市場 × 資料源」組合維護熔斷器：連續 3 次失敗後進入 OPEN 狀態 300 秒，期間跳過該資料源；冷卻後進入 HALF_OPEN 允許一次探測。

#### Scenario: 連續失敗觸發熔斷

- **WHEN** 某資料源對 cn 市場連續失敗 3 次
- **THEN** 接下來 300 秒內 cn 的日 K 請求跳過該資料源

#### Scenario: 空結果不算失敗

- **WHEN** 資料源回傳空資料
- **THEN** 熔斷器記為成功

#### Scenario: Tushare 權限錯誤不觸發熔斷

- **WHEN** Tushare 回傳權限錯誤 40203
- **THEN** 該次記為 inconclusive，不累計失敗次數

### Requirement: 即時報價多源補欄

系統 SHALL 依 `REALTIME_SOURCE_PRIORITY`（A 股預設 tencent, akshare_sina, efinance, akshare_em）取得即時報價；首個有基本資料的報價為主報價，若缺少量比、換手率、PE、PB、市值等補充欄位，最多再用一個資料源補齊。

#### Scenario: 關閉即時報價

- **WHEN** `ENABLE_REALTIME_QUOTE=false`
- **THEN** 即時報價回傳 `None`，分析繼續

#### Scenario: 設定 token 時自動提前

- **WHEN** 未明確設定 `REALTIME_SOURCE_PRIORITY` 且已設定 TickPlus 或 Tushare 金鑰
- **THEN** 該資料源被排在優先序最前面

#### Scenario: 日韓台股報價

- **WHEN** 請求 jp / kr / tw 即時報價
- **THEN** 系統只使用 YFinance

### Requirement: 當日資料續跑快取

系統 SHALL 在資料庫已有該股目標日期的日 K 時跳過網路抓取。

#### Scenario: 重跑同日分析

- **WHEN** `db.has_today_data(code, target_date)` 為真
- **THEN** 系統不呼叫資料源，直接使用資料庫資料

### Requirement: 基本面 fail-open

系統 SHALL 在 8 秒總預算內取得基本面資料，每個區塊標記 `ok / partial / failed / not_supported`；任何失敗 SHALL NOT 中斷分析。

#### Scenario: 關閉基本面

- **WHEN** `ENABLE_FUNDAMENTAL_PIPELINE=false`
- **THEN** 基本面回傳 `not_supported`

#### Scenario: ETF 的 A 股專屬區塊

- **WHEN** 分析標的為 ETF
- **THEN** 資金流、龍虎榜、板塊區塊標記為 `not_supported`，整體狀態為 `partial`
