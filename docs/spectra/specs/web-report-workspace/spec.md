# web-report-workspace Specification

## Purpose

Defines the home report workspace of the DSA web workbench: the three-column desk that pairs the analysis history with the selected report, the self-drawn K-line chart, the report tabs, the key levels and entry checklist panels, the home analysis controls placed in the shell top bar, and the market phase taken from the selected report. It exists so that the most frequent task, entering a code and reading its report, happens on one screen without accent fills or overflowing layouts.

## Requirements

### Requirement: Three-column report workspace

The home route SHALL arrange its content into up to three columns marked with `data-desk-column="left"`, `"center"`, and `"right"`. At viewport widths of 1180px and above all three columns SHALL be visible side by side: the left column holds the task panel, the history / watchlist / today workspace, and the risk and catalyst panel; the center column holds the quote panel (title, figures, report tabs, and the active tab body) followed by the core conclusion panel; the right column holds the score panel, the key levels panel, and the entry checklist panel. From 1024px to 1179px the left column SHALL NOT be rendered inline; its history workspace SHALL open in a left-side drawer from a top-bar button whose accessible name is 歷史報告 (zh-TW), and the risk and catalyst panel SHALL move to the end of the center column, after the core conclusion panel, so that the right column holds only the score panel, the key levels panel, and the entry checklist panel. From 768px to 1023px the risk and catalyst panel SHALL stay at the end of the right column group. Below 1024px the workspace SHALL be a single column. Below 768px the reading order SHALL be: quote panel (holding the watchlist and share controls), core conclusion panel (ending with the report actions 重新分析, 追問 AI, 歷史趨勢, and 完整分析報告), score panel, key levels panel, entry checklist panel, risk and catalyst panel, and a compact history list of the latest 6 history records in time order (not grouped per stock) followed by a 查看全部 control that opens the history drawer. At every width the document SHALL NOT scroll horizontally. When the selected report is a market review, the market review view SHALL occupy the center and right columns together and the K-line chart, tabs, and right-column panels SHALL NOT render.

#### Scenario: Desktop shows three columns

- **WHEN** a stock report is selected on the home route at 1440×900
- **THEN** elements with `data-desk-column` values `left`, `center`, and `right` are all visible and their bounding boxes do not overlap

#### Scenario: Tablet folds the history column into a drawer

- **WHEN** the home route is rendered at 1024×768 with a stock report selected
- **THEN** no visible element has `data-desk-column="left"`, the top bar contains a button named 歷史報告, and activating it opens a dialog that lists the history items

#### Scenario: Tablet risk panel in the center column

- **WHEN** the home route is rendered at 1024×768 with a stock report selected
- **THEN** the risk and catalyst panel is a descendant of `[data-desk-column="center"]`, it is not a descendant of `[data-desk-column="right"]`, and the right column is not taller than the center column

#### Scenario: Phone reading order

- **WHEN** the home route is rendered at 390×844 with a stock report selected
- **THEN** the quote panel, core conclusion panel, score panel, key levels panel, entry checklist panel, risk and catalyst panel, and the compact history list (at most 6 records, newest first, and a 查看全部 control) appear in that vertical order and `document.documentElement.scrollWidth` equals 390

#### Scenario: Market review report spans center and right

- **WHEN** a market review history item is selected at 1440×900
- **THEN** the market review view is rendered, no K-line chart or report tab list is rendered, and no element has `data-desk-column="right"`


<!-- @trace
source: night-desk-pages-tools
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/alerts/AlertTableParts.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/layout/RouteBoundary.tsx
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/common/Pagination.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/common/FigureStrip.tsx
  - apps/dsa-web/src/components/dashboard/DashboardStateBlock.tsx
  - apps/dsa-web/src/components/common/Tooltip.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/common/AllocationBarList.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/hooks/useTextOverflow.ts
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/common/StickyActionBar.tsx
  - apps/dsa-web/src/components/common/TableText.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/Select.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/alerts/alertTable.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ConfirmDialog.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/layout/shellSlotStyles.ts
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
tests:
  - apps/dsa-web/src/components/common/__tests__/StickyActionBar.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/pages/__tests__/LoginPage.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/components/common/__tests__/FigureStrip.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPageSavePayload.test.tsx
  - apps/dsa-web/src/components/market-review/__tests__/MarketReviewRegionSelector.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/NotFoundPage.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/dashboard/__tests__/DashboardStateBlock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/DesktopUpdateIndicator.test.tsx
  - apps/dsa-web/tests/login-theme-tokens.test.ts
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsCategoryNav.test.tsx
  - apps/dsa-web/src/pages/__tests__/AlertsPage.test.tsx
-->

---
### Requirement: Home analysis controls in the top bar slot

The home route SHALL place its analysis controls in the shell top bar slot through the shell slot context instead of rendering an in-page header. The slot SHALL contain, in order: the history drawer button (only below 1180px), the stock search input with accessible name 股票代碼 (zh-TW), the 分析 primary action, the 大盤復盤 action (only at 1024px and above), and an 分析選項 button that opens a popover holding the strategy selection, the market review region selection, the push-notification checkbox, and, below 1024px, the 大盤復盤 action. The 分析 action SHALL be an inverse neutral button and SHALL be disabled while the input is empty or an analysis is being submitted. Below 768px the slot SHALL render as a second row of the top bar spanning its full width, every control in it SHALL be at least 44px tall, and the search input text SHALL be at least 16px so that mobile browsers do not zoom on focus. The history drawer button SHALL use a clock-history icon, not a three-line menu icon. Leaving the home route SHALL clear the slot.

#### Scenario: Search and analyze live in the top bar

- **WHEN** the home route is rendered at 1440×900
- **THEN** the element with `data-testid="shell-top-bar-slot"` contains the input named 股票代碼 and the button named 分析, and the home content contains no other stock search input

#### Scenario: Analyze from the top bar

- **WHEN** the user types `PLTR` into the top-bar input and activates 分析
- **THEN** the same analysis request is submitted as the previous in-page form submitted for `PLTR`, with the selected strategy and the notify preference

#### Scenario: Phone slot row

- **WHEN** the home route is rendered at 390×844
- **THEN** the slot is on its own row below the page title, the input and the 分析 button are each at least 44px tall, the input's computed font size is at least 16px, and no visible element is a button named with a three-line menu icon

#### Scenario: Slot cleared on navigation

- **WHEN** the user navigates from `/` to `/chat`
- **THEN** the top bar slot is empty and takes no width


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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: K-line chart with volume and moving averages

When the selected report is a stock report with a stock code, the K 線 tab SHALL render a daily candlestick chart built with recharts from `GET /api/v1/stocks/{code}/history`, with a volume pane below the price pane and MA5, MA10, and MA20 lines computed in the browser as simple moving averages of the close. A range control SHALL offer 1M, 2M, 6M, and 1Y, displaying the latest 22, 42, 126, and 252 bars respectively, with 2M selected by default. The displayed bars SHALL end at the report's effective daily bar date (`meta.marketPhaseSummary.effectiveDailyBarDate`, else the report date) when the response reaches that day, so the chart matches the report's quote; when newer bars exist, one line below the chart SHALL state the newest bar's date and close. The request SHALL ask for enough extra bars to compute MA20 from the first displayed bar and to reach back to the report day, and a moving average point SHALL be omitted when fewer than its window of closes exist before it. A bar whose close is greater than or equal to its open SHALL be an up candle drawn with a `--market-up` outline and wick and a `--card` fill (hollow); any other bar SHALL be a down candle filled and outlined with `--market-down`; this holds in both the night and the day theme. Volume bars SHALL take their candle's direction color at reduced opacity. MA5 SHALL be drawn in `--foreground`, MA10 in `--muted-text`, and MA20 in `--primary`, which is the only selection-hue series in the chart. When the report's strategy has a numeric take-profit or stop-loss level, the chart SHALL draw it as a 1px dashed horizontal reference line in `--market-up` or `--market-down`, name it with its value in the legend, and tag the value on the price axis. The latest close SHALL be tagged on the price axis with text in its direction color on a `--card` background; price-axis tags SHALL NOT overlap each other or the candles. Axis ticks SHALL use IBM Plex Mono with tabular figures. The chart SHALL expose `role="img"` with an accessible name that states the code, the displayed date range with years, the moving averages, and the latest close, an `aria-roledescription`, and a description of its keyboard use; axis dates SHALL include the year when the displayed range crosses a year. While loading, the chart SHALL keep its final height and show its frame without data; on request failure it SHALL show one sentence and a 重試 button inside the chart area; when the response has no bars it SHALL show one sentence stating that no daily bars are available and a 重試 button, and an empty response SHALL NOT be cached. Hovering a bar or stepping with the Left and Right arrow keys SHALL show a plain tooltip with the date, open, high, low, close, volume, and change percent; only keyboard stepping SHALL be announced to screen readers, and the tooltip SHALL close on blur and on resize.

#### Scenario: Candle direction and fill

- **WHEN** the chart renders bars `{open: 171.74, close: 167.99}` and `{open: 168.21, close: 168.82}`
- **THEN** the first candle body is filled with `--market-down` and the second candle body is filled with `--card` and outlined with `--market-up`

##### Example: Direction per bar

| Open | Close | Direction | Body fill |
| ---- | ----- | --------- | --------- |
| 171.74 | 167.99 | down | `--market-down` |
| 168.21 | 168.82 | up | `--card` |
| 170.00 | 170.00 | up | `--card` |

#### Scenario: Moving average computation

- **WHEN** the closes are 10, 11, 12, 13, 14, 15 and MA5 is computed
- **THEN** the first four MA5 points are omitted, the fifth is 12, and the sixth is 13

#### Scenario: Range switch

- **WHEN** the user selects 6M
- **THEN** the chart displays at most 126 bars, the 6M control is marked as selected with a 1px `--primary` line, and the other range controls are not marked

#### Scenario: History request fails

- **WHEN** `GET /api/v1/stocks/PLTR/history` responds with an error
- **THEN** the chart area shows one sentence stating that the K-line data could not be loaded and a 重試 button, the rest of the report remains usable, and activating 重試 issues the request again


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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: Report tabs

The center quote panel SHALL present the report body as tabs with an ARIA `tablist` containing, in order, K 線, 報告, 消息, 作戰計畫, and 原始資料 (zh-TW labels). K 線 SHALL be selected when the home route first shows a stock report; the selected tab SHALL persist when the user selects another stock report in the same session. The tab bodies SHALL be: K 線 — the K-line chart and its legend; 報告 — the operation advice, trend prediction, related boards, and market structure of the report; 消息 — the report news list; 作戰計畫 — the position strategy, the full action checklist, the phase decision watch conditions, and the next check time when present; 原始資料 — the run diagnostics and the raw details disclosure. The selected tab SHALL have `aria-selected="true"`, `--foreground` text, and a 1px `--primary` line on its bottom edge over a full-width 1px `--border` rule; unselected tabs SHALL use `--secondary-text` and SHALL have no background fill. Left and Right arrow keys SHALL move focus and selection to the previous and next tab, wrapping from the last tab to the first and from the first to the last, and Home and End SHALL move to the first and last tab. Below 768px the tab list SHALL scroll horizontally inside its own row without making the page scroll horizontally.

#### Scenario: Default tab

- **WHEN** a stock report is opened for the first time in a session
- **THEN** the K 線 tab has `aria-selected="true"` and its panel shows the K-line chart

#### Scenario: Keyboard navigation

- **WHEN** focus is on the K 線 tab and the user presses ArrowRight twice
- **THEN** the 消息 tab is focused and selected and its panel shows the report news

##### Example: Key presses from each starting tab

| Focused tab | Key | Selected tab after |
| ----------- | --- | ------------------ |
| K 線 | ArrowRight | 報告 |
| K 線 | ArrowLeft | 原始資料 |
| 原始資料 | ArrowRight | K 線 |
| 消息 | Home | K 線 |
| 報告 | End | 原始資料 |

#### Scenario: Selected tab persists across reports

- **WHEN** the user selects 作戰計畫 and then selects another stock report from the history list
- **THEN** the 作戰計畫 tab is still selected for the newly opened report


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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: Key levels and entry checklist panels

The right column SHALL show a key levels panel and an entry checklist panel derived from the selected report. The key levels panel SHALL list the take-profit, ideal buy, secondary buy, and stop-loss levels from the report strategy together with a current price row taken from the report's current price, sorted by their numeric value from high to low. The numeric value of a level SHALL be the first decimal number in its text, and the remaining text SHALL be shown as the row's note. Each row with a numeric value SHALL show its signed distance from the current price as a percentage with two decimals, and the current price row SHALL be marked with a 1px `--primary` left edge and an em dash in place of the distance. A level without a numeric value SHALL show its text and an em dash and SHALL be placed after the numeric rows. The take-profit value SHALL use `--market-up` and the stop-loss value SHALL use `--market-down`; other values SHALL use `--foreground`. When the report's dashboard has a suggested position, the panel SHALL show it below the table. The entry checklist panel SHALL list the report's `dashboard.battle_plan.action_checklist` items, each led by a labelled `StatusMark`: a leading ✅ or ✓ SHALL map to the `pass` state (label 通過, `--success`), ⚠️ (with or without U+FE0F) to the `check` state (label 待查, `--warning`), ❌, ✗, 🚨 or ❗ to the `fail` state (label 不符, `--destructive`), and anything else to the `none` state (an em dash in `--muted-text`). The checklist SHALL NOT use `--market-up` or `--market-down`. A leading Markdown bullet (`- `) or bold marker (`**`), the emoji, and any leading 檢查項N： (or 检查项N：, or Check N:) prefix SHALL be removed from the item text, and no emoji character SHALL remain in the rendered row. The panel title SHALL state the pass count and the item count. When `dashboard.phase_decision.next_check_time` is present it SHALL be shown below the list. A panel without data SHALL keep its title and show one sentence stating that the report has no such data.

#### Scenario: Levels sorted with distances

- **WHEN** the report current price is 167.99 and the strategy has take profit `181.05（突破看 195–200）`, ideal buy `168.00 MA10 縮量確認`, secondary buy `161.00`, and stop loss `159.50`
- **THEN** the rows read in order 181.05, 168.00, 167.99 (current), 161.00, 159.50 with distances +7.77%, +0.01%, —, −4.16%, −5.05%

##### Example: Level text parsing

| Level text | Numeric value | Note |
| ---------- | ------------- | ---- |
| `181.05（突破看 195–200）` | 181.05 | （突破看 195–200） |
| `168.00 MA10 縮量確認` | 168.00 | MA10 縮量確認 |
| `等待回測確認` | none | 等待回測確認 |

#### Scenario: Checklist mapping

- **WHEN** the checklist is `["⚠️ 检查项1：多头排列", "✅ 检查项2：乖离率合理", "❌ 检查项4：无重大利空"]`
- **THEN** the panel shows 待查 多头排列, 通過 乖离率合理, 不符 无重大利空, each row's mark has `data-status` equal to `check`, `pass`, and `fail` respectively, the 通過 label uses `--success` and the 不符 label uses `--destructive`, and its title states 1 of 3 passed

#### Scenario: Report without dashboard data

- **WHEN** the selected report has no `dashboard.battle_plan.action_checklist`
- **THEN** the entry checklist panel keeps its title and shows one sentence stating that the report has no entry checklist


<!-- @trace
source: report-native-marks
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - apps/dsa-web/src/utils/reportMarks.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - src/services/history_service.py
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - docs/CHANGELOG.md
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - src/agent/executor.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/common/StatusMark.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - docs/web-design-system.md
  - src/analyzer.py
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
tests:
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - tests/test_analysis_history.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/StatusMark.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Risk and catalyst panel

The workspace SHALL show a risk and catalyst panel listing the selected report's `dashboard.intelligence.risk_alerts` prefixed with a − sign in `--market-down` and its `dashboard.intelligence.positive_catalysts` prefixed with a + sign in `--market-up`, risks first. The panel title SHALL state both counts. When the two lists hold more than 8 items together, the panel SHALL show the first 8 and a 顯示全部 control that reveals the rest. When both lists are empty or absent the panel SHALL keep its title and show one sentence stating that the report lists no risks or catalysts.

#### Scenario: Counts in the title

- **WHEN** a report has 4 risk alerts and 4 positive catalysts
- **THEN** the panel title reads 風險 4・利多 4 and all 8 items are listed, risks first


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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: Home provides the selected report's market phase

The home route SHALL provide the selected report's `meta.marketPhaseSummary` to the shell context that drives the top bar market phase label, SHALL provide null when no report is selected, when the selected report is a market review, or when the selected report has no market phase summary, and SHALL clear it when the home route unmounts.

#### Scenario: Pre-market report selected

- **WHEN** the user opens a report whose meta has `marketPhaseSummary` `{market: "us", phase: "premarket"}` at 1440×900 with the interface language zh-TW
- **THEN** the top bar clock shows 報告時 US · 盤前

#### Scenario: Report without a phase summary

- **WHEN** the user opens a report without `marketPhaseSummary`
- **THEN** the top bar clock shows only the zone times

#### Scenario: Leaving the home route

- **WHEN** the user navigates from `/` with a pre-market report open to `/chat`
- **THEN** the top bar clock shows no phase label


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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: Home selection marks are lines

On the home route, the selected state of tabs, ranges, and list rows SHALL be shown only by `--foreground` text plus a 1px `--primary` line on the item's edge: the 歷史, 自選, and 今日 workspace switch SHALL be an ARIA tab list with a bottom-edge line on the selected tab (a 1px border or `::after` line); the selected history item SHALL have a 1px `--primary` left edge, its other borders neutral, and a `--hover` background. Report chips that used `home-accent-chip` SHALL use neutral tokens (`--hover` background, `--border` edge, `--secondary-text` text). Checkboxes in the history and stock lists and in the 分析選項 popover SHALL use `--foreground` as their accent color. Panels, cards, and inputs on the home route SHALL use a corner radius of `var(--radius)` or less, except fully rounded pills and buttons whose radius is at least half their height.

#### Scenario: Selected history row

- **WHEN** the history item for the open report is rendered
- **THEN** its left border color equals `--primary`, its top, right, and bottom border colors do not equal `--primary`, and its background color equals `--hover`

#### Scenario: Neutral checkboxes

- **WHEN** the history list enters selection mode
- **THEN** every checkbox's computed `accent-color` equals `--foreground`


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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: Tabular figures across the home report

Every numeric figure on the home route SHALL be set in IBM Plex Mono with `font-variant-numeric: tabular-nums`: prices, changes, open/high/low/close, amplitude and volume figures, chart axis ticks and tooltip values, scores, level values and distances, checklist and risk counts, history item scores, times, and change percents, and market review index figures. Columns of figures SHALL be right-aligned. Labels next to figures SHALL stay in the text face.

#### Scenario: Figures use the mono face

- **WHEN** any element marked `data-figure` on the home route is inspected
- **THEN** its computed `font-family` starts with `"IBM Plex Mono"` and its `font-variant-numeric` includes `tabular-nums`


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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: Report title fits narrow phones

The report quote header SHALL fit the viewport at 390px and 360px: the stock code, the stock name, and the exchange SHALL wrap or truncate within the header, the price and change SHALL move to their own line below the title below 768px, and the open/high/low/close row SHALL wrap onto additional lines instead of overflowing.

#### Scenario: Long stock name at 360px

- **WHEN** a report for a stock whose name is 40 characters long is shown at 360×780
- **THEN** the quote header's `scrollWidth` is less than or equal to its `clientWidth` and `document.documentElement.scrollWidth` equals 360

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
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
-->

---
### Requirement: History trend view uses desk styling

The 歷史趨勢 view of the home route (`StockHistoryTrendDrawer`) SHALL follow the home selection rules without exception. Its header SHALL show the view title and the stock name and code without an icon tile. Its four summary metrics (records, current advice, current score, model) SHALL be one night desk panel split by 1px `--border` dividers, with the record count, current score, and average score as tabular IBM Plex Mono figures carrying `data-figure`; below 768px the cells SHALL form a two-column grid. Its range options SHALL be an underline control: the selected option has `--foreground` text and a 1px `--primary` bottom line, the others `--secondary-text` text, and no option has a fill or full border. Its records table SHALL have no header fill band, 12px `--muted-text` headers, and right-aligned tabular IBM Plex Mono figures carrying `data-figure` for score, price, change percent, volume ratio, and turnover rate, with change percents signed and colored `--market-up` when positive, `--market-down` when negative, and `--muted-text` when zero or missing. The selected record row SHALL carry `aria-selected="true"`, a `--hover` background, and a 1px `--primary` left edge with neutral other edges. The per-row open action SHALL be a secondary or ghost button. No element of the view SHALL have a background, border, or ring equal to `--primary` at a partial opacity, and its containers SHALL use `var(--radius)` corners.

#### Scenario: Selected record and range

- **WHEN** the 歷史趨勢 view is open with the 近30天 range and the second record selected, in the night theme and in the day theme
- **THEN** the 近30天 option's bottom line color equals `--primary` and its background is transparent, the second record row has `aria-selected="true"`, a left border color equal to `--primary`, and a background equal to `--hover`, and no element in the view has a computed background equal to `--primary` at any opacity

#### Scenario: Governance exemption removed

- **WHEN** the UI governance test scans `components/history/StockHistoryTrendDrawer.tsx`
- **THEN** the file is checked by the home accent-fill guard and has no exemption entry


<!-- @trace
source: night-desk-pages-research
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/home/HomeAnalysisBar.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/utils/decisionSignalTimeline.ts
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/decision-signals/signalFormat.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalProfileCalibration.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/utils/allocation.ts
  - apps/dsa-web/src/components/common/AllocationBarList.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/home/CompactHistoryList.tsx
  - apps/dsa-web/src/components/report/ScoreSegmentBar.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/common/AppPage.tsx
  - apps/dsa-web/src/components/common/index.ts
tests:
  - apps/dsa-web/src/utils/__tests__/allocation.test.ts
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalDisplay.test.tsx
  - apps/dsa-web/src/stores/__tests__/agentChatStore.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalTimeline.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalProfileCalibration.test.tsx
  - apps/dsa-web/src/pages/__tests__/DecisionSignalsPage.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/components/common/__tests__/AllocationBarList.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/utils/__tests__/decisionSignalTimeline.test.ts
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/signalFormat.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalRows.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
-->

---
### Requirement: Market review summary as one desk panel

When a market review report has a summary, the home route SHALL show it as one night desk panel titled 復盤摘要 containing four label-and-value rows in this order: 復盤結論, 市場情緒, 輪動與資金, 風險與觀察. Labels SHALL be 12px `--muted-text` sentence case without letter spacing or uppercase transform; values SHALL be 14px `--foreground` text clamped to four lines. 市場情緒 SHALL show the score as a tabular IBM Plex Mono figure followed by /100 in `--muted-text`, with the 20-segment score bar used by the stock report. A missing value SHALL be a `--muted-text` dash, not a placeholder sentence. No row SHALL carry an icon tile. The breadth figures (上漲, 下跌, 漲停／跌停, 成交額) SHALL be one panel split by 1px dividers with tabular IBM Plex Mono values carrying `data-figure`. Market review section headings SHALL be 14px semibold text without an icon tile.

#### Scenario: Missing summary values

- **WHEN** a market review report has an analysis summary and a sentiment score of 58 but no operation advice and no trend prediction
- **THEN** the 復盤摘要 panel shows four rows, 市場情緒 reads 58 /100 with 11 filled segments, 輪動與資金 and 風險與觀察 each show a dash in `--muted-text`, and the panel contains no element with the `label-uppercase` class


<!-- @trace
source: night-desk-pages-research
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/home/HomeAnalysisBar.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/utils/decisionSignalTimeline.ts
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/decision-signals/signalFormat.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalProfileCalibration.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/utils/allocation.ts
  - apps/dsa-web/src/components/common/AllocationBarList.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/home/CompactHistoryList.tsx
  - apps/dsa-web/src/components/report/ScoreSegmentBar.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/common/AppPage.tsx
  - apps/dsa-web/src/components/common/index.ts
tests:
  - apps/dsa-web/src/utils/__tests__/allocation.test.ts
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalDisplay.test.tsx
  - apps/dsa-web/src/stores/__tests__/agentChatStore.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalTimeline.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalProfileCalibration.test.tsx
  - apps/dsa-web/src/pages/__tests__/DecisionSignalsPage.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/components/common/__tests__/AllocationBarList.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/utils/__tests__/decisionSignalTimeline.test.ts
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/signalFormat.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalRows.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
-->

---
### Requirement: Home start panel when no report is selected

When no stock report and no market review report is selected, the home center column SHALL show, at its top-left, a desk empty state titled 開始分析 with the sentence 在上方輸入股票代碼或名稱，按「分析」產生報告。 and a 輸入代碼 button that moves focus to the top bar stock search. When history exists, the panel SHALL list up to five most recent history records (stock name, code, and analysis time as a tabular figure) as buttons that open that report; below 768px this list SHALL be the existing phone recent-history list under the column (it already lists the latest records), so the start panel SHALL NOT repeat it there. The change percents of the 歷史趨勢 view SHALL take their sign and color from the value as displayed (two decimals). The panel SHALL NOT be vertically centered in the column and SHALL NOT use a dashed border.

#### Scenario: Focus moves to the search

- **WHEN** the home route has no selected report and the user activates 輸入代碼
- **THEN** focus moves to the input named 股票代碼 in the top bar slot

#### Scenario: Recent records listed

- **WHEN** the home route has no selected report and seven history records exist
- **THEN** the start panel lists the five most recent records in time order, and activating the first opens that record's report

<!-- @trace
source: night-desk-pages-research
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/home/HomeAnalysisBar.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/utils/decisionSignalTimeline.ts
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/decision-signals/signalFormat.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalProfileCalibration.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/utils/allocation.ts
  - apps/dsa-web/src/components/common/AllocationBarList.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/home/CompactHistoryList.tsx
  - apps/dsa-web/src/components/report/ScoreSegmentBar.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/common/AppPage.tsx
  - apps/dsa-web/src/components/common/index.ts
tests:
  - apps/dsa-web/src/utils/__tests__/allocation.test.ts
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalDisplay.test.tsx
  - apps/dsa-web/src/stores/__tests__/agentChatStore.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalTimeline.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalProfileCalibration.test.tsx
  - apps/dsa-web/src/pages/__tests__/DecisionSignalsPage.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/components/common/__tests__/AllocationBarList.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/utils/__tests__/decisionSignalTimeline.test.ts
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/signalFormat.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalRows.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
-->

---
### Requirement: Home page heading without a stock report

The home route SHALL render exactly one `h1` in every state. When a stock report is shown, the `h1` SHALL be the report title in the quote panel. When no stock report title is shown (no report selected, a report loading, or a market review selected), the home route SHALL render a visually hidden `h1` whose text equals the top bar page title.

#### Scenario: No report selected

- **WHEN** the home route is rendered with no selected report in `zh-TW`
- **THEN** the document has exactly one `h1`, it is visually hidden, and its text equals the top bar title


<!-- @trace
source: night-desk-pages-tools
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/alerts/AlertTableParts.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/layout/RouteBoundary.tsx
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/common/Pagination.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/common/FigureStrip.tsx
  - apps/dsa-web/src/components/dashboard/DashboardStateBlock.tsx
  - apps/dsa-web/src/components/common/Tooltip.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/common/AllocationBarList.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/hooks/useTextOverflow.ts
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/common/StickyActionBar.tsx
  - apps/dsa-web/src/components/common/TableText.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/Select.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/alerts/alertTable.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ConfirmDialog.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/layout/shellSlotStyles.ts
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
tests:
  - apps/dsa-web/src/components/common/__tests__/StickyActionBar.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/pages/__tests__/LoginPage.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/components/common/__tests__/FigureStrip.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPageSavePayload.test.tsx
  - apps/dsa-web/src/components/market-review/__tests__/MarketReviewRegionSelector.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/NotFoundPage.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/dashboard/__tests__/DashboardStateBlock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/DesktopUpdateIndicator.test.tsx
  - apps/dsa-web/tests/login-theme-tokens.test.ts
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsCategoryNav.test.tsx
  - apps/dsa-web/src/pages/__tests__/AlertsPage.test.tsx
-->

---
### Requirement: Home side lists show full names and readable labels

The history list, the stock bar, and the watchlist workspace on the home route SHALL render each stock's full name and SHALL truncate it only with a CSS ellipsis when it does not fit its container; a truncated name SHALL show the full name in the shared Tooltip on hover and on keyboard focus. Counts, times, badges, column labels, the end-of-list note, and the batch delete button in these lists SHALL be at least 11px and the end-of-list note SHALL NOT be uppercase letter-spaced. Their empty and error states SHALL be left-aligned without an icon circle. The market review region selector SHALL mark selected regions with a check icon and `aria-checked`, with no accent background fill.

#### Scenario: Long name fits when space allows

- **WHEN** the history list at 1440×900 shows a record named Taiwan Semiconductor Manufacturing whose container is wide enough for it
- **THEN** the rendered name text is Taiwan Semiconductor Manufacturing in full and the element's `scrollWidth` does not exceed its `clientWidth`

##### Example: names and truncation

| Name | Container fits full name | Rendered text | Tooltip |
|---|---|---|---|
| 台積電 | yes | 台積電 | none |
| 鴻海精密工業股份有限公司 | yes | 鴻海精密工業股份有限公司 | none |
| 鴻海精密工業股份有限公司 | no | full text with CSS ellipsis | 鴻海精密工業股份有限公司 |
| (empty) | yes | the stock code | none |

#### Scenario: Empty watchlist is left-aligned

- **WHEN** the watchlist tab is shown with no watchlist rows at 1440×900
- **THEN** the empty state's computed `text-align` is `left` or `start` and it contains no icon circle

<!-- @trace
source: night-desk-pages-tools
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/alerts/AlertTableParts.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/layout/RouteBoundary.tsx
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/common/Pagination.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/common/FigureStrip.tsx
  - apps/dsa-web/src/components/dashboard/DashboardStateBlock.tsx
  - apps/dsa-web/src/components/common/Tooltip.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/common/AllocationBarList.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/hooks/useTextOverflow.ts
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/common/StickyActionBar.tsx
  - apps/dsa-web/src/components/common/TableText.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/Select.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/alerts/alertTable.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ConfirmDialog.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/layout/shellSlotStyles.ts
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
tests:
  - apps/dsa-web/src/components/common/__tests__/StickyActionBar.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/pages/__tests__/LoginPage.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/components/common/__tests__/FigureStrip.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPageSavePayload.test.tsx
  - apps/dsa-web/src/components/market-review/__tests__/MarketReviewRegionSelector.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/NotFoundPage.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/dashboard/__tests__/DashboardStateBlock.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/DesktopUpdateIndicator.test.tsx
  - apps/dsa-web/tests/login-theme-tokens.test.ts
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsCategoryNav.test.tsx
  - apps/dsa-web/src/pages/__tests__/AlertsPage.test.tsx
-->

---
### Requirement: Home side lists are plain rows

Each item of the history list (`HistoryListItem`), the stock bar (`StockBarItem`), and the watchlist workspace (`HomeStockWorkspace` rows) on the home route SHALL be a plain list row, following the history list of the chosen reference `c-night-desk.html`: a two-column grid whose first line holds the name (14px, weight 600, `--foreground`, truncating per the existing full-name rule) on the left and the score with its action word (for example `42 觀望`) as a right-aligned `data-figure` on the right, and whose second line holds the code and the last analysis time as 12px `--muted-text` mono text on the left and the signed change percent of the record (`changePct`, formatted per the signed-figures rule, `—` when missing) as a right-aligned `data-figure` on the right. When the record source carries no change percent (the `/stock-bar` endpoint), the stock-bar row omits the change figure instead of showing `—`. Further facts (analysis count, market phase, watchlist signals, running task) SHALL follow as 12px `--secondary-text` text joined by 「・」 on additional lines. Rows SHALL be separated by a 1px `--border` top rule and SHALL have a 1px transparent left edge that becomes `--primary` with a `--hover` background when the row is selected. An unselected row SHALL keep its `--card` background on hover and SHALL show a 1px `--input` outline instead; a selected row SHALL look the same with and without hover; pressing a row SHALL show a `--pressed` background until the press ends. A row SHALL NOT render a colored stripe or bar, a `Badge`, a pill, a dot separator element, a card border on its own, or a background other than `--card` at rest and on hover, `--hover` when selected, and `--pressed` while pressed. The containers of these lists SHALL be panels with a 1px `--border` edge, `var(--radius)` corners, and `--card` background, and SHALL NOT use `glass-card`.

#### Scenario: History row content and order

- **WHEN** the history list renders a record for PLTR with score 42, action 觀望, time 2026-11-16 17:57, and change percent -2.09
- **THEN** the first line reads PLTR then `42 觀望`, the second line ends with `−2.09%` in `--market-down`, and the row contains no element with a non-neutral background and no `Badge`

#### Scenario: Market review row has no stripe

- **WHEN** the history list renders a 大盤復盤 record with no change percent
- **THEN** its change figure reads `—`, and no descendant of the row has a computed background color whose RGB channel spread is 40 or more

#### Scenario: Hovering an unselected history row

- **WHEN** the pointer hovers an unselected history row in either theme
- **THEN** the row's background equals `--card` and the row shows a 1px `--input` outline

##### Example: Row second-line figure

| `changePct` | Figure text | Color |
| ----------- | ----------- | ----- |
| -2.09 | −2.09% | `--market-down` |
| 0.5 | +0.50% | `--market-up` |
| 0 | 0.00% | `--muted-text` |
| undefined | — | `--muted-text` |


<!-- @trace
source: interaction-feedback
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/components/common/UnderlineTabs.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/layout/shellSlotStyles.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/ToastViewport.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/hooks/useDashboardLifecycle.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/report/ShareImageButton.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/hooks/useMenuKeyboard.ts
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/stores/toastStore.ts
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/hooks/useHomeDashboardState.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/report/ReportTabs.tsx
  - apps/dsa-web/src/components/home/HomeAnalysisBar.tsx
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/report/KLineChart.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/StockAutocomplete/suggestionIds.ts
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/stores/index.ts
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/common/Drawer.tsx
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
tests:
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocompleteCombobox.test.tsx
  - apps/dsa-web/src/components/common/__tests__/UnderlineTabs.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleList.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/ToastViewport.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ShareImageButton.test.tsx
  - apps/dsa-web/src/components/report/__tests__/KLineChart.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useWatchlist.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenterFeedback.test.tsx
  - apps/dsa-web/tests/backtest-toggle-styles.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsCategoryNav.test.tsx
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/pages/__tests__/AlertsPage.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/pages/__tests__/DecisionSignalsPage.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/ApiErrorAlert.test.tsx
  - apps/dsa-web/src/stores/__tests__/toastStore.test.ts
-->

---
### Requirement: Stock search highlights the active suggestion

The stock search field (`StockAutocomplete`) SHALL follow the ARIA combobox pattern: the input SHALL carry `role="combobox"`, `aria-expanded`, `aria-controls` naming the suggestion list, and, while a suggestion is highlighted, `aria-activedescendant` set to that suggestion's `id`; the list SHALL carry `role="listbox"` and each suggestion `role="option"` with a unique `id` and `aria-selected` true only on the highlighted one. Exactly one suggestion SHALL be highlighted at a time: moving the pointer over a suggestion SHALL move the highlight to it, and ArrowDown and ArrowUp SHALL move it from there. The highlighted suggestion SHALL use a solid `--hover` background (no partial opacity) on the `--popover` list and a 1px `--input` left edge; the contrast between the highlighted suggestion's background and the list background SHALL be at least 1.2 in both themes, and its text SHALL keep at least 4.5:1. The `--autocomplete-hover-bg` alias SHALL be removed.

#### Scenario: ArrowDown highlights the second suggestion

- **WHEN** the user types `PL` and the list shows three suggestions, then presses ArrowDown twice
- **THEN** the second suggestion has `aria-selected="true"`, the input's `aria-activedescendant` equals that suggestion's `id`, and its background contrast against the list is at least 1.2

##### Example: Highlight contrast against the list

| Theme | Highlight | List | Contrast |
| ----- | --------- | ---- | -------- |
| night | `--hover` `240 4% 17%` | `--popover` `240 4% 10%` | 1.23 |
| day | `--hover` `240 6% 88%` | `--popover` `0 0% 100%` | 1.33 |


<!-- @trace
source: interaction-feedback
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/components/common/UnderlineTabs.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/layout/shellSlotStyles.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/ToastViewport.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/hooks/useDashboardLifecycle.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/report/ShareImageButton.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/hooks/useMenuKeyboard.ts
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/stores/toastStore.ts
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/hooks/useHomeDashboardState.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/report/ReportTabs.tsx
  - apps/dsa-web/src/components/home/HomeAnalysisBar.tsx
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/report/KLineChart.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/StockAutocomplete/suggestionIds.ts
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/stores/index.ts
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/common/Drawer.tsx
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
tests:
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocompleteCombobox.test.tsx
  - apps/dsa-web/src/components/common/__tests__/UnderlineTabs.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleList.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/ToastViewport.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ShareImageButton.test.tsx
  - apps/dsa-web/src/components/report/__tests__/KLineChart.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useWatchlist.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenterFeedback.test.tsx
  - apps/dsa-web/tests/backtest-toggle-styles.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsCategoryNav.test.tsx
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/pages/__tests__/AlertsPage.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/pages/__tests__/DecisionSignalsPage.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/ApiErrorAlert.test.tsx
  - apps/dsa-web/src/stores/__tests__/toastStore.test.ts
-->

---
### Requirement: History row selection is immediate

Activating a history row, a stock-bar row, or a watchlist row on the home route SHALL mark that row as selected (per the side-list row rule) in the same frame as the click or key press, before the report request resolves, and SHALL put the report area into a loading state that keeps the report layout and replaces its figures with flat `--hover` bars of the same height, with `aria-busy="true"` on the report region. If the report request fails, the selection SHALL return to the previously selected row and the failure SHALL be shown in the report area per the action-result rule, with a 重試 action. If the user activates another row while a request is pending, only the latest request's result SHALL be shown.

#### Scenario: Slow report load

- **WHEN** the user clicks the AAPL history row and the report request takes 1.5 seconds
- **THEN** within the same frame the AAPL row shows the selected marking, the report region has `aria-busy="true"`, and after the response the AAPL report replaces the loading bars

#### Scenario: Report load fails

- **WHEN** the user clicks the AAPL history row while PLTR is selected and the request fails
- **THEN** the PLTR row is selected again and the report area shows an alert with a 重試 action

<!-- @trace
source: interaction-feedback
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/components/common/UnderlineTabs.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/layout/shellSlotStyles.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/ToastViewport.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/hooks/useDashboardLifecycle.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/report/ShareImageButton.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/hooks/useMenuKeyboard.ts
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/stores/toastStore.ts
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/hooks/useHomeDashboardState.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/report/ReportTabs.tsx
  - apps/dsa-web/src/components/home/HomeAnalysisBar.tsx
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/report/KLineChart.tsx
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/StockAutocomplete/suggestionIds.ts
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/stores/index.ts
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/common/Drawer.tsx
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
tests:
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocompleteCombobox.test.tsx
  - apps/dsa-web/src/components/common/__tests__/UnderlineTabs.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleList.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/ToastViewport.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ShareImageButton.test.tsx
  - apps/dsa-web/src/components/report/__tests__/KLineChart.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useWatchlist.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Drawer.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenterFeedback.test.tsx
  - apps/dsa-web/tests/backtest-toggle-styles.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsCategoryNav.test.tsx
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/pages/__tests__/AlertsPage.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/pages/__tests__/DecisionSignalsPage.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/ApiErrorAlert.test.tsx
  - apps/dsa-web/src/stores/__tests__/toastStore.test.ts
-->

---
### Requirement: Native status marks

The web workbench SHALL provide one shared `StatusMark` component (`apps/dsa-web/src/components/common/StatusMark.tsx`) for pass / check / fail / none states, and report surfaces SHALL use it wherever a state was previously shown by an emoji. The mark SHALL be drawn with CSS only, not with an emoji, a Unicode symbol glyph, or an icon font: `pass` is a filled 6×6px square in `--success`; `check` is a 6×6px square with a 1px `--warning` border and no fill; `fail` is a filled 6×6px square rotated 45 degrees in `--destructive`; `none` is an em dash in `--muted-text` with no shape. Shapes SHALL have square corners and no shadow or tinted background box. The root element SHALL carry `data-status="<state>"`. When the component is given `showLabel`, it SHALL render the shape followed by the state's uiText label (`report.checklist.pass` 通過, `report.checklist.check` 待查, `report.checklist.fail` 不符) at 12px weight 500 in the same status color, the shape SHALL be `aria-hidden="true"`, and the label SHALL be the accessible text. Without `showLabel`, only the shape SHALL be visible: the shape SHALL be `aria-hidden="true"` and the state's label SHALL be rendered as screen-reader-only text. Status colors SHALL keep at least 4.5:1 contrast against `--card`, `--background`, and `--hover` in both themes, as already enforced for status tokens.

#### Scenario: Labelled mark in a panel row

- **WHEN** a `StatusMark` with state `fail` and `showLabel` renders in the night theme
- **THEN** the root has `data-status="fail"`, the visible and accessible label reads 不符 in `--destructive`, the shape is `aria-hidden`, and the root contains no character matching `\p{Extended_Pictographic}`

#### Scenario: Shape differs by state, not only by color

- **WHEN** marks for `pass`, `check`, and `fail` render side by side
- **THEN** `pass` is a filled square, `check` is an unfilled square with a 1px border, and `fail` is a filled square rotated 45 degrees, so the three are distinguishable in grayscale


<!-- @trace
source: report-native-marks
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - apps/dsa-web/src/utils/reportMarks.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - src/services/history_service.py
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - docs/CHANGELOG.md
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - src/agent/executor.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/common/StatusMark.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - docs/web-design-system.md
  - src/analyzer.py
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
tests:
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - tests/test_analysis_history.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/StatusMark.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Verdict cells for operation advice and trend prediction

The 報告 tab SHALL present the report's operation advice and trend prediction as two label-and-value cells inside one panel with a 1px `--border` edge and `--card` background. Each cell SHALL show its label (操作建議 / 趨勢預測) as 12px sentence-case `--secondary-text` text with no letter-spacing and no uppercase transform, followed by the value. The operation advice cell SHALL show the action word (`summary.actionLabel`, falling back to `summary.operationAdvice`) at 16px weight 600 in the status color returned by `getDecisionActionTone` (`success` → `--success`, `warning` → `--warning`, `danger` → `--destructive`, neutral → `--foreground`), and when `summary.operationAdvice` differs from the action word it SHALL show the full advice below at 14px in `--secondary-text`. The trend prediction cell SHALL show `summary.trendPrediction` at 16px weight 600 in `--foreground`. A missing value SHALL show the existing no-advice / no-prediction text in `--muted-text`. At 768px and wider the two cells SHALL sit side by side separated by a 1px `--border` vertical rule; below 768px they SHALL stack separated by a 1px `--border` top rule. The cells SHALL NOT contain an icon, an icon inside a tinted or rounded box, a colored background, or a colored side stripe, and because they are not interactive they SHALL NOT change border or background on hover.

#### Scenario: Reduce advice with a bearish trend

- **WHEN** the selected report has action `reduce`, action label 減碼, operation advice 減碼, and trend prediction 看空
- **THEN** the 操作建議 cell shows 減碼 in `--destructive` (`getDecisionActionTone` maps reduce to danger), the 趨勢預測 cell shows 看空 in `--foreground`, and neither cell contains an `svg` element or an element whose background is a status or primary color

#### Scenario: Longer advice text

- **WHEN** the action label is 觀望 and the operation advice is 觀望，等待回測 MA20 確認
- **THEN** the cell shows 觀望 as the value and 觀望，等待回測 MA20 確認 below it in `--secondary-text`


<!-- @trace
source: report-native-marks
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - apps/dsa-web/src/utils/reportMarks.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - src/services/history_service.py
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - docs/CHANGELOG.md
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - src/agent/executor.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/common/StatusMark.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - docs/web-design-system.md
  - src/analyzer.py
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
tests:
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - tests/test_analysis_history.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/StatusMark.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Action plan checklist uses status marks

The 作戰計畫 tab SHALL render `dashboard.battle_plan.action_checklist` with the same parsing and the same labelled `StatusMark` rows as the entry checklist panel, so the item text has its leading status emoji and 檢查項N： prefix removed. The tab SHALL NOT print any checklist item text that still begins with an emoji.

#### Scenario: Plan tab checklist

- **WHEN** the selected report's checklist is `["❌ 檢查項1：多頭排列", "✅ 檢查項2：乖離率合理", "⚠️ 檢查項3：量能配合"]` and the user opens the 作戰計畫 tab
- **THEN** the checklist section shows 不符 多頭排列, 通過 乖離率合理, 待查 量能配合 and no ❌, ✅, or ⚠️ character appears in the tab


<!-- @trace
source: report-native-marks
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - apps/dsa-web/src/utils/reportMarks.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - src/services/history_service.py
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - docs/CHANGELOG.md
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - src/agent/executor.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/common/StatusMark.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - docs/web-design-system.md
  - src/analyzer.py
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
tests:
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - tests/test_analysis_history.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/StatusMark.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Report Markdown renders without emoji

Every Markdown body rendered by `ReportMarkdownBody` (the full stock report, the market review report) and every assistant answer rendered on `/chat` SHALL pass through one shared remark transform that rewrites emoji in text nodes before rendering. The transform SHALL leave `code` and `inlineCode` nodes unchanged. In every other text node it SHALL replace each status emoji with an unlabelled `StatusMark` according to the table below, and SHALL remove every other character matching `\p{Extended_Pictographic}` together with a following U+FE0F variation selector and following spaces. Colored circles (🟢🟡🟠🔴⚪) and arrows such as 📈📉 SHALL be removed rather than mapped, because their meaning (signal level or price direction, under either color convention) differs between sources. When removal leaves a heading, a strong run, or a list item that starts with whitespace, the leading whitespace SHALL be trimmed. The raw Markdown offered by the copy and download actions SHALL stay unchanged. The rendered body SHALL keep the night desk Markdown typography (headings `--foreground` weight 600, body `--secondary-text` scale already defined by `home-markdown-prose` and `chat-prose`).

#### Scenario: Historical report body

- **WHEN** the report Markdown contains `**📊 業績預期**: 穩定`, `**🚨 風險警報**:`, `- ⚠️【2026-11-14】重大風險`, and `**🟠 減碼** | 看空`
- **THEN** the rendered text reads 業績預期: 穩定, 風險警報:, a list item whose first child is a `StatusMark` with `data-status="check"` followed by 【2026-11-14】重大風險 (the mark's only text is its screen-reader label 待查), the 風險警報 label has no mark, and 減碼 | 看空, and the rendered body contains no character matching `\p{Extended_Pictographic}`

##### Example: Emoji mapping

| Emoji in text | Result |
| ------------- | ------ |
| ✅ ✔️ ☑️ ✓ | `StatusMark` `pass` |
| ❌ ✖️ ✗ | `StatusMark` `fail` |
| ⚠️ ⚠ | `StatusMark` `check` |
| 🚨 ❗ (decorative outside checklist items) | removed |
| 🟢 🟡 🟠 🔴 ⚪ 📈 📉 | removed |
| 🇺🇸 (flags), 🏴 subdivision flags | removed |
| 1️⃣ (keycap) | the digit 1 |
| © ® ™ ← → ➜ ① ‼ ℹ ⌚ ▶ ⬅ 〰 ㊗ | kept as text (a following U+FE0F is dropped) |
| 📊 📌 ✨ 📢 📰 💭 💡 🎯 🛡️ 🧩 📜 📋 💼 💰 📍 🆕 ⏰ 🐂 🐻 🎊 🛑 🔵 🌐 🤖 | removed |
| `✅` inside inline code | unchanged |

#### Scenario: Chat answer with emoji

- **WHEN** an assistant answer on `/chat` contains `✅ 支撐有效 🚀`
- **THEN** the answer renders a `pass` `StatusMark` followed by 支撐有效 and no rocket character


<!-- @trace
source: report-native-marks
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - apps/dsa-web/src/utils/reportMarks.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - src/services/history_service.py
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - docs/CHANGELOG.md
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - src/agent/executor.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/common/StatusMark.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - docs/web-design-system.md
  - src/analyzer.py
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
tests:
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - tests/test_analysis_history.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/StatusMark.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Report notes and load failures carry no emoji or icon tiles

The home report's empty-news disclosure SHALL be shown as an unlabelled `check` `StatusMark` followed by the disclosure text with its leading emoji removed. When the full report Markdown or the report Markdown drawer chunk fails to load, the failure SHALL be shown with the shared `EmptyState` (left-aligned, 1px `--border` frame, no icon) inside a `role="alert"` container, showing the existing failure message as its title and keeping the view's existing dismiss button as its action. When the market review Markdown fails to load (the view has no dismiss button), the failure SHALL be shown as a `danger` `InlineAlert` (`role="alert"`). No failure view SHALL render an icon inside a tinted box.

#### Scenario: News disclosure

- **WHEN** the report details carry `⚠️ 未配置搜索渠道，本次分析未纳入新闻面证据。`
- **THEN** the note shows a `check` `StatusMark` followed by text that does not start with ⚠

#### Scenario: Markdown load failure

- **WHEN** fetching the full report Markdown fails
- **THEN** the panel shows an `EmptyState` inside a `role="alert"` container with the failure sentence and the existing dismiss button as its action, and the panel contains no element that combines a status-color translucent background with a centered icon

<!-- @trace
source: report-native-marks
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - apps/dsa-web/src/utils/reportMarks.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - src/services/history_service.py
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - docs/CHANGELOG.md
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - src/agent/executor.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/common/StatusMark.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - docs/web-design-system.md
  - src/analyzer.py
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
tests:
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - tests/test_analysis_history.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/StatusMark.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Native mark prefixes are parsed like status emoji

The web checklist parser `parseChecklistItem` and the Markdown plugin `remarkReportMarks` in `apps/dsa-web/src/utils/` SHALL treat a leading `■`, `□`, or `◆` (written as `\u{25A0}`, `\u{25A1}`, `\u{25C6}` escapes in source), optionally followed by the label 通过/通過/待查/不符/Pass/Check/Fail, as the states pass, check, and fail, exactly as they treat ✅, ⚠️, and ❌, and SHALL also accept the word prefixes alone. In Markdown, a native mark SHALL become a `StatusMark` only when it starts a list item or paragraph; elsewhere the character is kept as text. The decision signal view (`DecisionSignalDisplay`) SHALL render watch conditions through the same parser, showing a labelled `StatusMark` and the stripped body, so neither legacy emoji nor native mark characters are printed raw.

#### Scenario: New-format checklist on the plan tab

- **WHEN** the selected report's checklist is `["◆ 檢查項1：多頭排列", "■ 檢查項2：乖離率合理", "□ 檢查項3：量能配合"]`
- **THEN** the plan tab shows 不符 多頭排列, 通過 乖離率合理, 待查 量能配合 with `data-status` fail, pass, check, and no ■, □, or ◆ character is visible

#### Scenario: Decision signal watch conditions

- **WHEN** a decision signal's watch conditions are `["✅ 检查项1：多头排列", "□ 检查项2：量能配合"]`
- **THEN** the view shows a pass mark with 多头排列 and a check mark with 量能配合, and its text contains no ✅ or □


<!-- @trace
source: project-native-marks
updated: 2026-11-19
code:
  - src/report_language_zh_tw.py
  - src/analyzer.py
  - README.md
  - src/notification_sender/email_sender.py
  - tests/fixtures/push_golden/template_markdown.en.md
  - bot/commands/analyze.py
  - templates/report_brief.j2
  - data_provider/tushare_fetcher.py
  - tests/fixtures/push_golden/telegram.zh.md
  - docs/full-guide_EN.md
  - src/notification_sender/gotify_sender.py
  - apps/dsa-web/src/utils/reportMarks.ts
  - bot/commands/chat.py
  - src/agent/agents/decision_agent.py
  - .github/workflows/network-smoke.yml
  - scripts/generate_stock_index.py
  - tests/fixtures/checklist_prefix_cases.json
  - src/notification.py
  - bot/report_text.py
  - docs/notifications.md
  - src/notification_sender/ntfy_sender.py
  - scripts/check_env.py
  - src/services/empty_news.py
  - .github/workflows/00-daily-analysis.yml
  - src/services/report_renderer.py
  - scripts/fetch_tushare_stock_list.py
  - tests/fixtures/push_samples.py
  - bot/models.py
  - docs/README_CHT.md
  - src/share_image.py
  - .github/scripts/ai_review.py
  - tests/fixtures/push_golden/dashboard_report.md
  - scripts/generate_index_from_csv.py
  - src/agent/executor.py
  - src/services/etf_rotation_service.py
  - templates/_macros.j2
  - docs/CONTRIBUTING_EN.md
  - tests/fixtures/push_golden/telegram.en.md
  - docs/FAQ.md
  - src/core/pipeline.py
  - src/notification_sender/custom_webhook_sender.py
  - src/notification_sender/serverchan3_sender.py
  - docs/full-guide.md
  - docs/share-images.md
  - src/report_language.py
  - tests/fixtures/push_golden/wechat_summary.md
  - src/agent/events.py
  - .github/ISSUE_TEMPLATE/bug_report.md
  - bot/commands/help.py
  - main.py
  - src/services/social_sentiment_service.py
  - docs/DEPLOY_EN.md
  - templates/report_wechat.j2
  - tests/fixtures/push_golden/single_stock_report.md
  - tests/fixtures/push_golden/daily_report.md
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - docs/FAQ_EN.md
  - docs/web-design-system.md
  - src/notification_sender/feishu_sender.py
  - templates/report_markdown.j2
  - docs/DEPLOY.md
  - bot/commands/ask.py
  - src/market_analyzer.py
  - src/stock_analyzer.py
  - tests/fixtures/push_golden/template_brief.md
  - bot/commands/market.py
  - .github/ISSUE_TEMPLATE/config.yml
  - docs/TUSHARE_STOCK_LIST_GUIDE.md
  - .github/workflows/pr-review.yml
  - docs/data-source-stability.md
  - src/storage.py
  - src/report_marks.py
  - .github/workflows/ci.yml
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - .github/release.yml
  - src/formatters.py
  - bot/commands/history.py
  - scripts/test.sh
  - src/notification_sender/pushover_sender.py
  - bot/commands/strategies.py
  - docs/CHANGELOG.md
  - docs/README_EN.md
  - bot/commands/research.py
  - strategies/emotion_cycle.yaml
  - tests/fixtures/push_golden/brief_report.md
  - src/agent/orchestrator.py
  - bot/commands/status.py
  - tests/fixtures/push_golden/template_markdown.zh.md
  - src/agent/agents/portfolio_agent.py
  - src/notification_sender/pushplus_sender.py
  - tests/fixtures/push_golden/template_wechat.md
  - bot/commands/batch.py
  - tests/fixtures/push_golden/wechat_dashboard.md
  - data_provider/__init__.py
  - api/v1/schemas/history.py
  - .github/workflows/stale.yml
  - docs/CONTRIBUTING.md
  - src/search_service.py
  - .agents/skills/spectra-archive/SKILL.md
  - tests/fixtures/push_golden/template_markdown.zh-TW.md
  - src/core/market_review.py
tests:
  - tests/test_main_portfolio.py
  - tests/test_multi_agent.py
  - tests/test_decision_stability.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_report_renderer.py
  - tests/test_llm_usage.py
  - apps/dsa-web/tests/checklist_prefix_cases.test.ts
  - tests/test_analysis_history.py
  - tests/test_report_marks.py
  - tests/agent/test_runtime_facts.py
  - tests/test_notification_empty_news_disclosure.py
  - tests/test_notification.py
  - tests/test_bot_market_command.py
  - tests/test_ci_workflow_contract.py
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - tests/test_formatters.py
  - tests/test_ask_command.py
  - tests/test_smoke_bot_index_entry.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - tests/test_market_review.py
  - tests/test_report_language.py
  - tests/test_pipeline_index_targets.py
  - tests/test_no_emoji_governance.py
  - tests/test_agent_executor.py
  - tests/test_market_analyzer_generate_text.py
  - tests/test_report_language_fallbacks_ko.py
  - tests/test_check_env_output.py
  - tests/test_feishu_stream.py
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalDisplay.test.tsx
  - tests/test_notification_sender.py
  - tests/test_analysis_api_contract.py
  - tests/test_main_schedule_mode.py
  - tests/test_market_review_plain_text.py
  - tests/test_push_golden_output.py
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - tests/test_bot_status_command.py
  - tests/test_report_schema.py
  - tests/test_bot_analyze_command.py
  - tests/test_share_image.py
-->

---
### Requirement: Share poster carries no glyph icons or emoji

The share poster HTML built by `src/share_image.py` SHALL render section headings as text only, without the glyph icons ◎, ▥, ⌁, ✓, ✦, or !. Checklist and plan items SHALL have their leading state removed through `parse_checklist_item`. Market index colors SHALL be derived from the sign of the change and `MARKET_REVIEW_COLOR_SCHEME`; legacy 🟢/🔴 markers in stored market review Markdown SHALL still be honoured, matched through escape sequences.

#### Scenario: Poster without markers

- **WHEN** a poster is built from a market review whose index row reads `+1.23%` with no colored marker under `MARKET_REVIEW_COLOR_SCHEME=green_up`
- **THEN** the index value uses the positive (green) tone and the poster HTML contains no character matched by `EMOJI_RE` and no section icon element

<!-- @trace
source: project-native-marks
updated: 2026-11-19
code:
  - src/report_language_zh_tw.py
  - src/analyzer.py
  - README.md
  - src/notification_sender/email_sender.py
  - tests/fixtures/push_golden/template_markdown.en.md
  - bot/commands/analyze.py
  - templates/report_brief.j2
  - data_provider/tushare_fetcher.py
  - tests/fixtures/push_golden/telegram.zh.md
  - docs/full-guide_EN.md
  - src/notification_sender/gotify_sender.py
  - apps/dsa-web/src/utils/reportMarks.ts
  - bot/commands/chat.py
  - src/agent/agents/decision_agent.py
  - .github/workflows/network-smoke.yml
  - scripts/generate_stock_index.py
  - tests/fixtures/checklist_prefix_cases.json
  - src/notification.py
  - bot/report_text.py
  - docs/notifications.md
  - src/notification_sender/ntfy_sender.py
  - scripts/check_env.py
  - src/services/empty_news.py
  - .github/workflows/00-daily-analysis.yml
  - src/services/report_renderer.py
  - scripts/fetch_tushare_stock_list.py
  - tests/fixtures/push_samples.py
  - bot/models.py
  - docs/README_CHT.md
  - src/share_image.py
  - .github/scripts/ai_review.py
  - tests/fixtures/push_golden/dashboard_report.md
  - scripts/generate_index_from_csv.py
  - src/agent/executor.py
  - src/services/etf_rotation_service.py
  - templates/_macros.j2
  - docs/CONTRIBUTING_EN.md
  - tests/fixtures/push_golden/telegram.en.md
  - docs/FAQ.md
  - src/core/pipeline.py
  - src/notification_sender/custom_webhook_sender.py
  - src/notification_sender/serverchan3_sender.py
  - docs/full-guide.md
  - docs/share-images.md
  - src/report_language.py
  - tests/fixtures/push_golden/wechat_summary.md
  - src/agent/events.py
  - .github/ISSUE_TEMPLATE/bug_report.md
  - bot/commands/help.py
  - main.py
  - src/services/social_sentiment_service.py
  - docs/DEPLOY_EN.md
  - templates/report_wechat.j2
  - tests/fixtures/push_golden/single_stock_report.md
  - tests/fixtures/push_golden/daily_report.md
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - docs/FAQ_EN.md
  - docs/web-design-system.md
  - src/notification_sender/feishu_sender.py
  - templates/report_markdown.j2
  - docs/DEPLOY.md
  - bot/commands/ask.py
  - src/market_analyzer.py
  - src/stock_analyzer.py
  - tests/fixtures/push_golden/template_brief.md
  - bot/commands/market.py
  - .github/ISSUE_TEMPLATE/config.yml
  - docs/TUSHARE_STOCK_LIST_GUIDE.md
  - .github/workflows/pr-review.yml
  - docs/data-source-stability.md
  - src/storage.py
  - src/report_marks.py
  - .github/workflows/ci.yml
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - .github/release.yml
  - src/formatters.py
  - bot/commands/history.py
  - scripts/test.sh
  - src/notification_sender/pushover_sender.py
  - bot/commands/strategies.py
  - docs/CHANGELOG.md
  - docs/README_EN.md
  - bot/commands/research.py
  - strategies/emotion_cycle.yaml
  - tests/fixtures/push_golden/brief_report.md
  - src/agent/orchestrator.py
  - bot/commands/status.py
  - tests/fixtures/push_golden/template_markdown.zh.md
  - src/agent/agents/portfolio_agent.py
  - src/notification_sender/pushplus_sender.py
  - tests/fixtures/push_golden/template_wechat.md
  - bot/commands/batch.py
  - tests/fixtures/push_golden/wechat_dashboard.md
  - data_provider/__init__.py
  - api/v1/schemas/history.py
  - .github/workflows/stale.yml
  - docs/CONTRIBUTING.md
  - src/search_service.py
  - .agents/skills/spectra-archive/SKILL.md
  - tests/fixtures/push_golden/template_markdown.zh-TW.md
  - src/core/market_review.py
tests:
  - tests/test_main_portfolio.py
  - tests/test_multi_agent.py
  - tests/test_decision_stability.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_report_renderer.py
  - tests/test_llm_usage.py
  - apps/dsa-web/tests/checklist_prefix_cases.test.ts
  - tests/test_analysis_history.py
  - tests/test_report_marks.py
  - tests/agent/test_runtime_facts.py
  - tests/test_notification_empty_news_disclosure.py
  - tests/test_notification.py
  - tests/test_bot_market_command.py
  - tests/test_ci_workflow_contract.py
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - tests/test_formatters.py
  - tests/test_ask_command.py
  - tests/test_smoke_bot_index_entry.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - tests/test_market_review.py
  - tests/test_report_language.py
  - tests/test_pipeline_index_targets.py
  - tests/test_no_emoji_governance.py
  - tests/test_agent_executor.py
  - tests/test_market_analyzer_generate_text.py
  - tests/test_report_language_fallbacks_ko.py
  - tests/test_check_env_output.py
  - tests/test_feishu_stream.py
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalDisplay.test.tsx
  - tests/test_notification_sender.py
  - tests/test_analysis_api_contract.py
  - tests/test_main_schedule_mode.py
  - tests/test_market_review_plain_text.py
  - tests/test_push_golden_output.py
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - tests/test_bot_status_command.py
  - tests/test_report_schema.py
  - tests/test_bot_analyze_command.py
  - tests/test_share_image.py
-->