# data-sourcing Specification

## Purpose

定義多市場行情資料（日 K、即時報價、籌碼、基本面）如何從多個資料源取得、依優先序 fallback、以熔斷保護，並以統一格式交給分析流程。實作位於 `data_provider/`（`base.py` 的 `BaseFetcher`、`DataFetcherManager`）與 `src/services/stock_list_parser.py`。

## Requirements

### Requirement: 股票代碼正規化與市場判定

The system SHALL normalise user-entered stock codes (`normalize_stock_code`) and determine their market as one of `hk`, `us`, `jp`, `kr`, or `tw`. Detection order SHALL be us → hk → jp/kr/tw (suffix only). A code that matches none of these SHALL be treated as unsupported; the system SHALL NOT fall back to a `cn` market, and market detection helpers (`detect_market`, `_market_tag`, `get_market_for_stock`) SHALL NOT return `cn`.

#### Scenario: 港股代碼補零

- **WHEN** the input is `hk1810` or `1810.HK`
- **THEN** the system normalises it to `HK01810` with market `hk`

#### Scenario: 日韓台股需後綴

- **WHEN** the input is `7203.T`, `005930.KS`, or `2330.TW`
- **THEN** the system keeps it as entered and detects `jp`, `kr`, and `tw` respectively

#### Scenario: 裸台股代碼不會被判為台股

- **WHEN** the input is an all-digit Taiwan code without a `.TW` or `.TWO` suffix
- **THEN** the system SHALL NOT detect it as market `tw`

#### Scenario: 不支援的標的

- **WHEN** the input cannot be resolved to any supported instrument
- **THEN** `get_daily_data` raises `DataFetchError`

#### Scenario: Empty input has no market

- **WHEN** `detect_market` receives an empty string or `None`
- **THEN** it returns `None` and not `cn`

---
### Requirement: 日 K 多資料源優先序與 fallback

The system SHALL try daily K-line sources in ascending `priority` order and move to the next source when one fails. YFinance SHALL always be registered; token-based sources (Longbridge, Futu, Finnhub, AlphaVantage) SHALL be registered only when configured. Each source's priority SHALL be overridable with its `*_PRIORITY` environment variable. The system SHALL NOT register Efinance, Akshare, Tushare, Pytdx, Baostock, Tencent, TickFlow, TickPlus, or Miaoxiang fetchers.

#### Scenario: 非 A 股市場只用支援該市場的資料源

- **WHEN** daily data is requested for an HK, US, JP, KR, or TW stock
- **THEN** the system only tries sources that support that market

#### Scenario: 美股固定順序

- **WHEN** US daily data is requested and Longbridge is preferred
- **THEN** the order tried is Longbridge → Finnhub → AlphaVantage → YFinance

#### Scenario: HK sources without A-share fetchers

- **WHEN** HK daily data is requested with Futu and Longbridge both unconfigured
- **THEN** YFinance is the only source tried

#### Scenario: 所有資料源皆失敗

- **WHEN** every source fails for a stock
- **THEN** the system raises `DataFetchError` listing each source error
- **AND** if the instrument is an index the system returns an empty DataFrame instead

#### Scenario: 統一輸出欄位

- **WHEN** any source returns successfully
- **THEN** the result SHALL contain the standard columns `date, open, high, low, close, volume, amount, pct_chg`

---
### Requirement: 資料源熔斷

The system SHALL keep a circuit breaker per market × source pair: after 3 consecutive failures it enters OPEN for 300 seconds and skips that source; after the cool-down it enters HALF_OPEN and allows one probe.

#### Scenario: 連續失敗觸發熔斷

- **WHEN** a source fails 3 times in a row for market `us`
- **THEN** US daily requests skip that source for the next 300 seconds

#### Scenario: 空結果不算失敗

- **WHEN** a source returns empty data
- **THEN** the circuit breaker records a success

---
### Requirement: 即時報價多源補欄

The system SHALL obtain realtime quotes per market: `us` uses Longbridge (when configured) or YFinance, then Finnhub and AlphaVantage; `hk` follows `FUTU_HK_REALTIME_SOURCE_PRIORITY` (default `futu,longbridge,yfinance`); `jp`, `kr`, and `tw` use YFinance. The first quote with basic data is the primary quote; when it lacks supplementary fields (volume ratio, turnover rate, PE, PB, market cap) the system SHALL use at most one additional source of the same market to fill them. The `REALTIME_SOURCE_PRIORITY` key SHALL no longer exist. An `akshare` token in `FUTU_HK_REALTIME_SOURCE_PRIORITY` SHALL be ignored with one logged warning.

#### Scenario: 關閉即時報價

- **WHEN** `ENABLE_REALTIME_QUOTE=false`
- **THEN** the realtime quote is `None` and the analysis continues

#### Scenario: 日韓台股報價

- **WHEN** a jp, kr, or tw realtime quote is requested
- **THEN** the system only uses YFinance

#### Scenario: Legacy akshare token in HK priority

- **WHEN** `FUTU_HK_REALTIME_SOURCE_PRIORITY` is `futu,akshare,yfinance`
- **THEN** the HK order used is Futu → YFinance and one warning names the ignored `akshare` token

---
### Requirement: 當日資料續跑快取

系統 SHALL 在資料庫已有該股目標日期的日 K 時跳過網路抓取。

#### Scenario: 重跑同日分析

- **WHEN** `db.has_today_data(code, target_date)` 為真
- **THEN** 系統不呼叫資料源，直接使用資料庫資料

---
### Requirement: 基本面 fail-open

The system SHALL obtain fundamental data within an 8-second total budget, marking each block `ok / partial / failed / not_supported`; no failure SHALL interrupt the analysis. No A-share adapter SHALL be called. The dragon-tiger list block SHALL be marked `not_supported` for every market; capital flow and board blocks SHALL be marked `not_supported` unless a non-A-share provider (such as Futu for Hong Kong) supplies them.

#### Scenario: 關閉基本面

- **WHEN** `ENABLE_FUNDAMENTAL_PIPELINE=false`
- **THEN** fundamentals return `not_supported`

#### Scenario: A-share-only blocks are not supported

- **WHEN** a US stock such as `AAPL` is analysed
- **THEN** the dragon-tiger block is `not_supported` and no A-share adapter is called

#### Scenario: Hong Kong capital flow via Futu is kept

- **WHEN** `HK00700` is analysed with Futu configured
- **THEN** the capital flow block comes from Futu and no A-share adapter is called

---
### Requirement: Realtime quote source role

Every realtime quote returned by the data fetcher manager SHALL carry a `source_role` field derived only from `fallback_from`: `fallback` when `fallback_from` is set, and `primary_for_market` otherwise. A quote obtained through a named fetcher SHALL also carry `source_provider`, the fetcher's realtime token (for example `yfinance`, `longbridge`, `futu`), and field supplementation from another fetcher SHALL NOT overwrite it. The existing `source` value of each provider SHALL remain unchanged.

#### Scenario: YFinance is the expected US primary

- **WHEN** Longbridge is not configured and the YFinance quote for `PLTR` succeeds
- **THEN** the returned quote has `fallback_from` absent, `source_role` equal to `primary_for_market`, `source_provider` equal to `yfinance`, and `source` still equal to `fallback`

#### Scenario: Real degradation after primary failure

- **WHEN** Longbridge is configured as the US primary, its quote fails, and YFinance supplies the quote
- **THEN** the returned quote has `fallback_from` equal to `longbridge`, `source_role` equal to `fallback`, and `source_provider` equal to `yfinance`

---
### Requirement: Mainland A-share codes are rejected

The system SHALL recognise mainland China A-share codes with one shared function and reject them before any data source is called. A code SHALL be treated as an A-share code when it has an `SH`, `SZ`, or `BJ` prefix, an `.SH`, `.SZ`, `.SS`, or `.BJ` suffix, a `csi` index prefix, or consists of exactly six digits with no market suffix. Rejection SHALL raise `UnsupportedMarketError`, a subclass of `DataFetchError`, carrying the original code and the error code `unsupported_market_cn`. The message SHALL state that mainland A-share codes are no longer supported and SHALL suggest the `.TW` or `.TWO` suffix for Taiwan codes. Codes for the `hk`, `us`, `jp`, `kr`, and `tw` markets SHALL NOT be affected.

#### Scenario: A-share forms are rejected

- **WHEN** `DataFetcherManager.get_daily_data` or `get_realtime_quote` is called with an A-share code
- **THEN** it raises `UnsupportedMarketError` with error code `unsupported_market_cn` and no fetcher is invoked

##### Example: classification

| Input | Result |
| ----- | ------ |
| `600519` | rejected |
| `SH600519` | rejected |
| `600519.SH` | rejected |
| `000001.SZ` | rejected |
| `688981` | rejected |
| `830799.BJ` | rejected |
| `920001` | rejected |
| `006208` | rejected, message suggests `006208.TW` |
| `sh000016` | rejected |
| `csi000300` | rejected |
| `000300.CSI` | rejected |
| `AAPL` | accepted, market `us` |
| `HK00700` | accepted, market `hk` |
| `00700.HK` | accepted, market `hk` |
| `12345` | accepted, market `hk` (every bare five-digit code is Hong Kong, never `cn`) |
| `2330.TW` | accepted, market `tw` |
| `7203.T` | accepted, market `jp` |
| `005930.KS` | accepted, market `kr` |
