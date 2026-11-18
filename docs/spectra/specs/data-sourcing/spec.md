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

---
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

---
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

---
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

---
### Requirement: 當日資料續跑快取

系統 SHALL 在資料庫已有該股目標日期的日 K 時跳過網路抓取。

#### Scenario: 重跑同日分析

- **WHEN** `db.has_today_data(code, target_date)` 為真
- **THEN** 系統不呼叫資料源，直接使用資料庫資料

---
### Requirement: 基本面 fail-open

系統 SHALL 在 8 秒總預算內取得基本面資料，每個區塊標記 `ok / partial / failed / not_supported`；任何失敗 SHALL NOT 中斷分析。

#### Scenario: 關閉基本面

- **WHEN** `ENABLE_FUNDAMENTAL_PIPELINE=false`
- **THEN** 基本面回傳 `not_supported`

#### Scenario: ETF 的 A 股專屬區塊

- **WHEN** 分析標的為 ETF
- **THEN** 資金流、龍虎榜、板塊區塊標記為 `not_supported`，整體狀態為 `partial`

---
### Requirement: Chip distribution market support

The system SHALL treat chip distribution as supported only for markets in a single support set, which currently contains only `cn`. When the analysis target's market is known and not in that set, the stock analysis pipeline SHALL NOT call the chip distribution fetcher and SHALL record `chip_not_supported: true` in the analysis artifacts metadata, so that the analysis context chip block reports `not_supported` with missing reason `chip_not_supported` instead of `missing`. When the market is `cn` or cannot be determined, the pipeline SHALL keep the existing behavior: call the fetcher, and leave `chip_not_supported` absent from the metadata, so a missing result stays `missing` with reason `chip_distribution_missing`.

#### Scenario: US stock skips chip fetch and is marked not supported

- **WHEN** a US stock such as `PLTR` is analysed and no chip data exists
- **THEN** the chip distribution fetcher is not called, the artifacts metadata contains `chip_not_supported: true`, and the chip block has status `not_supported` with missing reason `chip_not_supported`

#### Scenario: A-share keeps existing chip behavior

- **WHEN** A-share `600519` is analysed and every chip fetcher returns no data
- **THEN** the chip distribution fetcher is called, the artifacts metadata equals `{"query_id": ..., "trigger_source": ...}` without `chip_not_supported`, and the chip block has status `missing` with missing reason `chip_distribution_missing`

##### Example: support decision by market

| Market | Fetcher called | `chip_not_supported` in metadata | Chip block status when no data |
| ------ | -------------- | -------------------------------- | ------------------------------ |
| `cn` | yes | absent | `missing` |
| `None` (unrecognized) | yes | absent | `missing` |
| `us` | no | `true` | `not_supported` |
| `hk` | no | `true` | `not_supported` |
| `tw` | no | `true` | `not_supported` |

#### Scenario: Agent path marks unsupported market

- **WHEN** a US stock is analysed through the agent pipeline and its initial context has no chip distribution
- **THEN** the agent analysis artifacts metadata contains `chip_not_supported: true`


<!-- @trace
source: mark-expected-data-gaps
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - docs/INDEX_EN.md
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/report/ReportNews.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - docs/architecture/api_spec.json
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/components/common/PageHeader.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/common/ParticleBackground.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - data_provider/realtime_types.py
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/index.css
  - src/core/trading_calendar.py
  - docs/portfolio-risk-exposure-dashboard.md
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - api/v1/schemas/history.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/index.html
  - apps/dsa-web/public/favicon.svg
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - src/services/analysis_context_builder.py
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - data_provider/base.py
  - apps/dsa-web/src/components/layout/navItems.ts
  - src/core/pipeline.py
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - src/schemas/analysis_context_pack.py
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - docs/analysis-context-pack.md
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/report/index.ts
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/public/vite.svg
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - src/analysis_context_pack_overview.py
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - docs/INDEX.md
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
tests:
  - tests/test_analysis_context_pack_overview.py
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - tests/test_trading_calendar.py
  - tests/test_pipeline_market_phase_context.py
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Badge.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/ShellHeader.test.tsx
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - tests/test_analysis_context_builder.py
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/tests/tools-pages-styles.test.ts
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/tests/home-mobile-scroll-styles.test.ts
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - tests/test_pipeline_realtime_indicators.py
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - tests/test_realtime_quote_fallback_logging.py
-->

---
### Requirement: Realtime quote source role

Every realtime quote returned by the data fetcher manager SHALL carry a `source_role` field derived only from `fallback_from`: `fallback` when `fallback_from` is set, and `primary_for_market` otherwise. A quote obtained through a named fetcher SHALL also carry `source_provider`, the fetcher's realtime token (for example `yfinance`, `longbridge`, `akshare_hk`), and field supplementation from another fetcher SHALL NOT overwrite it. The existing `source` value of each provider SHALL remain unchanged.

#### Scenario: YFinance is the expected US primary

- **WHEN** Longbridge is not configured and the YFinance quote for `PLTR` succeeds
- **THEN** the returned quote has `fallback_from` absent, `source_role` equal to `primary_for_market`, `source_provider` equal to `yfinance`, and `source` still equal to `fallback`

#### Scenario: Real degradation after primary failure

- **WHEN** Longbridge is configured as the US primary, its quote fails, and YFinance supplies the quote
- **THEN** the returned quote has `fallback_from` equal to `longbridge`, `source_role` equal to `fallback`, and `source_provider` equal to `yfinance`

<!-- @trace
source: mark-expected-data-gaps
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - docs/INDEX_EN.md
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/report/ReportNews.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - docs/architecture/api_spec.json
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/components/common/PageHeader.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/common/ParticleBackground.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - data_provider/realtime_types.py
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/index.css
  - src/core/trading_calendar.py
  - docs/portfolio-risk-exposure-dashboard.md
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - api/v1/schemas/history.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/index.html
  - apps/dsa-web/public/favicon.svg
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - src/services/analysis_context_builder.py
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - data_provider/base.py
  - apps/dsa-web/src/components/layout/navItems.ts
  - src/core/pipeline.py
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - src/schemas/analysis_context_pack.py
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - docs/analysis-context-pack.md
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/report/index.ts
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/public/vite.svg
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - src/analysis_context_pack_overview.py
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - docs/INDEX.md
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
tests:
  - tests/test_analysis_context_pack_overview.py
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - tests/test_trading_calendar.py
  - tests/test_pipeline_market_phase_context.py
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Badge.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/ShellHeader.test.tsx
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - tests/test_analysis_context_builder.py
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/tests/tools-pages-styles.test.ts
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/tests/home-mobile-scroll-styles.test.ts
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - tests/test_pipeline_realtime_indicators.py
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - tests/test_realtime_quote_fallback_logging.py
-->