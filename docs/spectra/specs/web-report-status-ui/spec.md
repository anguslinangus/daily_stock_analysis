# web-report-status-ui Specification

## Purpose

Defines how the web workbench surfaces two kinds of status without crowding the primary task: the data quality of an analysis report (a one-line summary at the top of the report that expands into per-source details) and the incomplete-setup reminder on the home page (a compact, session-dismissible bar that deep-links to the relevant settings category).

## Requirements

### Requirement: Report data status summary line

When a stock report carries an analysis context pack overview with at least one block, the web report view SHALL render a single collapsed summary line inside the core conclusion panel, directly below the conclusion sentence, so that it is visible on first load whichever report tab is selected. The line SHALL group every block into one of four tiers and show the count of each non-empty tier, derived from the overview's `blocks` array so that the tier counts sum to the number of blocks. Tier mapping SHALL be: `available` → ok; `fallback`, `stale`, `estimated`, `partial` → limited; `missing`, `fetch_failed`, and any unrecognized status → unavailable; `not_supported` → not applicable. The not-applicable tier SHALL use neutral styling and SHALL NOT be presented as a problem. The summary line SHALL NOT render status badges in danger styling; its single status indicator SHALL take its tone from `dataQuality.level` (`good` → success, `usable` → neutral, `limited` → warning, `poor` → danger), and when `dataQuality.level` is absent the tone SHALL be warning if any block is unavailable and neutral otherwise. When the overview is absent or has no blocks, the view SHALL render nothing for this component and the core conclusion panel SHALL end with the conclusion sentence.

#### Scenario: US stock report with fallback quote and missing chips

- **WHEN** a report is opened whose overview has blocks quote=`fallback`, daily_bars=`available`, technical=`partial`, chip=`missing`, fundamentals=`available`, news=`available` and `dataQuality.level`=`usable`
- **THEN** the core conclusion panel shows, below the conclusion sentence, one line reading the ok, limited and unavailable counts with a neutral status indicator and no danger-styled badge

##### Example: summary text per interface language

| Interface language | Report language | Summary text |
| ------------------ | --------------- | ------------ |
| `zh-TW` | `zh` | 分析資料：3 項正常・2 項有限制・1 項未取得 |
| `zh` | `zh` | 分析资料：3 项正常・2 项有限制・1 项未取得 |
| `zh-TW` | `en` | Data: 3 OK · 2 limited · 1 unavailable |

#### Scenario: Not supported block shown as not applicable

- **WHEN** a report's overview has chip=`not_supported` and all other blocks `available`
- **THEN** the summary line shows the ok count and a not-applicable count, and the status indicator is not warning or danger

#### Scenario: All blocks available

- **WHEN** every block in the overview is `available` and there are 6 blocks
- **THEN** the summary line reads that all 6 items are normal (zh-TW: 6 項全部正常)

#### Scenario: Overview missing

- **WHEN** a report has no analysis context pack overview or its `blocks` array is empty
- **THEN** no data status summary line is rendered and the core conclusion panel ends with the conclusion sentence

#### Scenario: Visible on a non-default tab

- **WHEN** the user selects the 原始資料 tab of a report whose overview has blocks
- **THEN** the data status summary line is still visible in the core conclusion panel


<!-- @trace
source: night-desk-report-workspace
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/components/report/RiskCatalystPanel.tsx
  - apps/dsa-web/src/utils/reportFigures.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/report/ScoreSegmentBar.tsx
  - apps/dsa-web/src/components/report/MarketStructureCard.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/hooks/useMediaQuery.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/common/Drawer.tsx
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/report/ReportQuoteHeader.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/components/report/KLineChart.tsx
  - apps/dsa-web/src/components/report/ReportSummary.tsx
  - apps/dsa-web/src/hooks/useCssColors.ts
  - apps/dsa-web/src/api/stocks.ts
  - apps/dsa-web/src/components/common/ScoreGauge.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/report/ShareImageButton.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/utils/kline.ts
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/components/common/Tooltip.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/components/report/ReportTabs.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - apps/dsa-web/src/components/home/CompactHistoryList.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/report/DeskPanel.tsx
  - apps/dsa-web/src/hooks/useStockKline.ts
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/home/HomeAnalysisBar.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/components/layout/MarketClock.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/components/layout/ShellSlotContext.tsx
tests:
  - apps/dsa-web/src/components/report/__tests__/ShareImageButton.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/api/__tests__/stocks.test.ts
  - apps/dsa-web/src/components/report/__tests__/AnalysisContextSummary.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportTabs.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/market-review/__tests__/MarketReviewRegionSelector.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportDesk.test.ts
  - apps/dsa-web/src/components/report/__tests__/KLineChart.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useStockKline.test.tsx
  - apps/dsa-web/src/utils/__tests__/kline.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/components/common/__tests__/ScoreGauge.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: Report data status details disclosure

The summary line SHALL be a button exposing `aria-expanded` and `aria-controls`, operable by pointer, Enter and Space. Expanding it SHALL reveal a per-source list placed directly under the line, ordered by tier (unavailable, limited, not applicable, ok) and then by the overview's block order. Each row SHALL show the block label, a plain-language status label, and for non-ok blocks a plain-language explanation without diagnostic codes. Engineering detail — block source strings, block warning codes, missing reason codes, overview warnings, data limitations, trigger source, news result count, overall quality score with level, and per-block scores — SHALL appear only inside a nested "advanced" disclosure that is collapsed by default. The expanded state SHALL NOT persist across report changes; opening a different report SHALL show the line collapsed.

#### Scenario: Keyboard expand and collapse

- **WHEN** the user focuses the summary line with Tab and presses Enter
- **THEN** the per-source list appears, `aria-expanded` becomes `true`, and pressing Space collapses it again

#### Scenario: Diagnostic codes hidden until advanced is opened

- **WHEN** the per-source list is expanded for a report whose chip block has missing reason `chip_distribution_missing`
- **THEN** the text `chip_distribution_missing` is not visible until the advanced disclosure is opened

#### Scenario: Problem items listed first

- **WHEN** the per-source list is expanded for the US stock report described above
- **THEN** the rows appear in the order chip, quote, technical, daily_bars, fundamentals, news

##### Example: tier ordering keeps block order within a tier

| Block order in payload | Status | Tier | Rendered position |
| ---------------------- | ------ | ---- | ----------------- |
| quote | fallback | limited | 2 |
| daily_bars | available | ok | 4 |
| technical | partial | limited | 3 |
| chip | missing | unavailable | 1 |
| fundamentals | available | ok | 5 |
| news | available | ok | 6 |


<!-- @trace
source: compact-report-data-status-and-setup-banner
updated: 2026-11-17
code:
  - apps/dsa-web/src/components/report/ReportSummary.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/i18n/uiText.ts
tests:
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/AnalysisContextSummary.test.tsx
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
-->

---
### Requirement: Home setup reminder bar

When the setup status endpoint reports `isComplete=false`, the home page SHALL show a single-row reminder bar instead of a full-width warning alert. The bar SHALL name up to three required checks whose status is `needs_action`, SHALL provide a link that navigates to `/settings?category=<category>` using the category of the first required `needs_action` check (falling back to `/settings` when none exists), and SHALL provide a dismiss control with an accessible name. Dismissal SHALL hide the bar for the current browser tab session only and SHALL be keyed to the sorted set of `requiredMissingKeys`, so the bar reappears in a new session or when the missing set changes. When storage access throws, the bar SHALL remain dismissible for the current page lifetime. While the setup status request is pending or after it fails, the bar SHALL NOT render. At viewports narrower than 640px the bar SHALL omit the setup-incomplete prefix, showing only the missing items, and SHALL let the message wrap to at most two lines instead of truncating it, so the missing item names stay readable; the full sentence SHALL remain available to assistive technology. The link and the dismiss control SHALL never be truncated or wrapped, and the bar SHALL not cause horizontal scrolling.

#### Scenario: Missing LLM channel deep-links to model settings

- **WHEN** setup status returns `isComplete=false` with a required `needs_action` check titled `LLM 主渠道` in category `ai_model`
- **THEN** the home page shows one reminder row reading 設定未完成：缺少 LLM 主渠道 (zh-TW) and activating 前往設定 navigates to `/settings?category=ai_model`

#### Scenario: Dismiss for this session

- **WHEN** the user activates the dismiss control and then navigates away from and back to the home page in the same tab
- **THEN** the reminder bar is not shown

##### Example: session-scoped dismissal by missing-key signature

| Step | `requiredMissingKeys` | `sessionStorage['dsa.setupReminder.dismissed']` before render | Bar shown |
| ---- | --------------------- | ------------------------------------------------------------- | --------- |
| first visit | `["llm_primary"]` | absent | yes |
| user activates dismiss | `["llm_primary"]` | set to `llm_primary` | no |
| back to home, same tab | `["llm_primary"]` | `llm_primary` | no |
| back to home, same tab | `["stock_list","llm_primary"]` | `llm_primary` | yes (signature `llm_primary,stock_list` differs) |
| new browser tab | `["llm_primary"]` | absent (new session) | yes |

#### Scenario: Missing set changes after dismissal

- **WHEN** the user dismissed the bar while `requiredMissingKeys` was `["llm_primary"]` and setup status later returns `["llm_primary","stock_list"]`
- **THEN** the reminder bar is shown again

#### Scenario: Setup complete

- **WHEN** setup status returns `isComplete=true`
- **THEN** no reminder bar is rendered

<!-- @trace
source: compact-report-data-status-and-setup-banner
updated: 2026-11-17
code:
  - apps/dsa-web/src/components/report/ReportSummary.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/i18n/uiText.ts
tests:
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/AnalysisContextSummary.test.tsx
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
-->

---
### Requirement: Expected data source choices are not reported as degradation

The analysis context quote block SHALL be `fallback` when the quote has `fallback_from`, or when its `source` is `fallback` and its `source_role` is not `primary_for_market`; otherwise it SHALL be `available` (an explicit stale marker still takes precedence as `stale`). When the quote `source` is `fallback` and `source_provider` is present, the block source SHALL be the `source_provider` value. Each block of the persisted analysis context pack overview and of the history API response SHALL expose an optional `source_role` limited to `primary_for_market` or `fallback`, and any other or absent value SHALL be `null`. Overviews persisted before this field existed SHALL be returned and rendered with their stored statuses and counts unchanged, without reinterpretation by market or source. The web report data status summary SHALL render the resulting statuses through its existing tier mapping without frontend changes.

#### Scenario: New US report with expected sources

- **WHEN** a new report is produced for `PLTR` with Longbridge not configured, the YFinance quote succeeds, and no chip data exists
- **THEN** the overview quote block has status `available`, source `yfinance`, `source_role` `primary_for_market` and no `realtime_provider_fallback` warning, the chip block has status `not_supported`, and the summary line counts quote as OK and chip as not applicable

#### Scenario: Legacy quote artifact without source role

- **WHEN** the context builder receives a quote `{"source": "fallback", "price": 1870.0}` with no `source_role` and no `fallback_from`
- **THEN** the quote block status is `fallback` and its warnings contain `realtime_provider_fallback`

##### Example: quote block status decision

| `source` | `fallback_from` | `source_role` | Block status | Block source |
| -------- | --------------- | ------------- | ------------ | ------------ |
| `fallback` | absent | `primary_for_market` | `available` | value of `source_provider` |
| `fallback` | `longbridge` | `fallback` | `fallback` | value of `source_provider` |
| `fallback` | absent | absent | `fallback` | `fallback` |
| `akshare_em` | absent | `primary_for_market` | `available` | `akshare_em` |

#### Scenario: Stored overview without source role

- **WHEN** a report persisted before this change is opened whose overview has quote=`fallback` and chip=`missing` and no `source_role` on any block
- **THEN** the history API returns the overview with the same statuses and counts, every block `source_role` is `null`, and the summary line renders as it did before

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