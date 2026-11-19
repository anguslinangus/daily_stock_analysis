# web-workbench-shell Specification

## Purpose

Defines the application shell of the DSA web workbench: the navigation that frames every page at desktop and phone widths, the top bar, and the night and day theme switch. It exists so that every page shares one predictable frame that never blocks content or scrolls sideways.

## Requirements

### Requirement: Icon rail navigation at tablet and desktop widths

At viewport widths of 768px and above, the shell SHALL show a fixed-width icon rail of 84px on the left edge, on the page background with a 1px `--border` right edge, and SHALL NOT render the mobile tab bar. The rail SHALL list every route of the navigation (首頁, 問股, 選股, 持股, 決策訊號, 回測, 告警, 資料中心, 用量, 設定) as an outline icon of 16–20px above a short text label of at least 11px. Each item SHALL be a link with an accessible name equal to its label. The current route's item SHALL use `--foreground` text and a 1px `--primary` line on the rail's right edge; other items SHALL use `--muted-text`. 設定 SHALL sit at the bottom of the rail, separated from the other items. The chat completion badge and the logout action that exist in the current navigation SHALL remain available from the rail.

#### Scenario: Rail lists all routes

- **WHEN** the app is rendered at 1440×900 on the home route
- **THEN** the rail is 84px wide, contains ten navigation links whose accessible names match the ten route labels, and the mobile tab bar is not in the accessibility tree

#### Scenario: Current route marking

- **WHEN** the user navigates from 首頁 to 回測 at 768×1024
- **THEN** the 回測 item gains `aria-current="page"` and the 1px `--primary` line, and the 首頁 item loses both


<!-- @trace
source: night-desk-foundation
updated: 2026-11-18
code:
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdown.tsx
  - apps/dsa-web/src/components/common/ConfirmDialog.tsx
  - apps/dsa-web/src/components/layout/RouteBoundary.tsx
  - apps/dsa-web/src/components/layout/MarketClock.tsx
  - apps/dsa-web/src/components/layout/navItems.ts
  - apps/dsa-web/src/components/common/StickyActionBar.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/layout/ShellSlotContext.tsx
  - apps/dsa-web/src/styles/fonts.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/common/Tooltip.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - apps/dsa-web/src/components/common/StatusDot.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/Pagination.tsx
  - apps/dsa-web/src/components/common/Drawer.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/main.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/layout/LogoutConfirmDialog.tsx
  - apps/dsa-web/src/components/common/ToastViewport.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/package.json
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
tests:
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
-->

---
### Requirement: Bottom tab bar at phone widths

At viewport widths below 768px, the shell SHALL hide the icon rail and SHALL show a bottom tab bar fixed to the bottom edge, at least 56px tall plus the device safe-area inset, with five equal targets: 首頁, 問股, 選股, 持股, and 更多. Each target SHALL be at least 44px tall and carry an icon above a text label. The current route's target SHALL use `--foreground` text and a 1px `--primary` line on its top edge. Activating 更多 SHALL open a bottom sheet listing 回測, 決策訊號, 告警, 資料中心, 用量, 設定, the theme switch, the language switch, and, when authentication is enabled, 登出 (which opens the same logout confirmation as the icon rail); when the current route is one of those, the 更多 target SHALL be marked current. The bottom sheet SHALL close on Escape, on selecting a destination, and on activating its close control, and SHALL return focus to the 更多 target. Page content SHALL reserve bottom padding equal to the tab bar height so that no content is hidden behind it. The left navigation drawer SHALL NOT be used for navigation at any width.

#### Scenario: Tab bar replaces drawer

- **WHEN** the app is rendered at 390×844
- **THEN** the bottom tab bar shows five targets each at least 44px tall, no open-navigation menu button is rendered, and the icon rail is not in the accessibility tree

#### Scenario: More sheet reaches secondary routes

- **WHEN** the user at 360×780 activates 更多 and then selects 設定
- **THEN** the sheet closes, the settings route renders, and the 更多 target carries `aria-current="page"`

#### Scenario: Logout is reachable on phones

- **WHEN** authentication is enabled and the user at 390×844 activates 更多
- **THEN** the sheet lists 登出, activating it closes the sheet and opens the logout confirmation, and cancelling returns focus to the 更多 target

#### Scenario: Last content is not hidden

- **WHEN** the home view is scrolled to the bottom at 390×844
- **THEN** the bottom edge of the last content block is above the top edge of the tab bar


<!-- @trace
source: night-desk-foundation
updated: 2026-11-18
code:
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdown.tsx
  - apps/dsa-web/src/components/common/ConfirmDialog.tsx
  - apps/dsa-web/src/components/layout/RouteBoundary.tsx
  - apps/dsa-web/src/components/layout/MarketClock.tsx
  - apps/dsa-web/src/components/layout/navItems.ts
  - apps/dsa-web/src/components/common/StickyActionBar.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/layout/ShellSlotContext.tsx
  - apps/dsa-web/src/styles/fonts.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/common/Tooltip.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - apps/dsa-web/src/components/common/StatusDot.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/Pagination.tsx
  - apps/dsa-web/src/components/common/Drawer.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/main.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/layout/LogoutConfirmDialog.tsx
  - apps/dsa-web/src/components/common/ToastViewport.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/package.json
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
tests:
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
-->

---
### Requirement: Top bar with page title, market time, and page slot

At every width the shell SHALL show a top bar above the page content that contains the current page title, the current time in New York (美東) and Taipei (台北) as 24-hour `HH:mm` in IBM Plex Mono, the theme switch, and the language switch. At widths below 768px the market time SHALL be hidden and the theme and language switches SHALL move into the 更多 sheet. From 768px to 1179px the market time SHALL show the New York time only; at 1180px and above it SHALL show both times. While a page slot has content, the theme and language switches SHALL be icon-only below 1440px, keeping their accessible names. The top bar SHALL render a slot into which the current page can place its own controls through a shell context; when a page places nothing, the slot SHALL take no width. Below 768px, when the slot has content, the slot SHALL render as a second row of the top bar spanning its full width below the page title; at 768px and above the top bar SHALL stay a single row. The shell context SHALL also let the current page provide a market phase summary; when one is provided and the market time is visible, the clock SHALL show before the zone times a 6px status dot and a label made of the prefix 報告時 (zh-TW; en: "At report") and the value returned by `getMarketPhaseSummaryValue` in the interface language. From 768px to 1179px the label text SHALL be visually hidden (the dot stays) and SHALL remain in the clock group's accessible name, so the page slot fits in English and Chinese. The dot SHALL be `--market-up` for `intraday`, `--color-warning` for `premarket`, `lunch_break`, `closing_auction`, and `postmarket`, and `--muted-text` for any other phase. When the page clears the summary or the route changes, the label SHALL disappear. The top bar SHALL be opaque, using `--background`, with a 1px `--border` bottom edge.

#### Scenario: Market time uses both time zones

- **WHEN** the top bar renders at the instant 2026-11-16T09:54:00Z
- **THEN** it shows 美東 `04:54` and 台北 `17:54`

##### Example: Daylight saving boundary

| Instant (UTC) | 美東 | 台北 |
| ------------- | ---- | ---- |
| 2026-11-16T09:54:00Z | 04:54 | 17:54 |
| 2026-07-01T13:30:00Z | 09:30 | 21:30 |

#### Scenario: Top bar has no horizontal overflow at 360px

- **WHEN** any route is rendered at 360×780
- **THEN** `document.documentElement.scrollWidth` equals 360

#### Scenario: Phase label from the page

- **WHEN** the current page provides the market phase summary `{market: "us", phase: "premarket"}`, the interface language is zh-TW, and the viewport is 1440×900
- **THEN** the clock group shows 報告時 US · 盤前 with a `--color-warning` dot before the 美東 and 台北 times

##### Example: Phase dot color

| Phase | Dot token |
| ----- | --------- |
| `intraday` | `--market-up` |
| `premarket` | `--color-warning` |
| `postmarket` | `--color-warning` |
| `non_trading` | `--muted-text` |
| `unknown` | `--muted-text` |

#### Scenario: Compact clock on tablets

- **WHEN** a page provides a market phase summary and the viewport is 1024×768
- **THEN** the clock shows the phase dot and the 美東 time, does not show the 台北 time or the phase text, and the clock group's accessible name includes 報告時 US · 盤前

#### Scenario: Slot becomes a second row on phones

- **WHEN** a page places controls in the slot and the viewport is 390×844
- **THEN** the slot's top edge is below the page title's bottom edge, the slot spans the top bar's content width, and `document.documentElement.scrollWidth` equals 390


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
### Requirement: Night and day theme switch

The theme switch SHALL offer three options labelled, in Traditional Chinese, 夜盤, 日盤, and 跟隨系統, and in English Night, Day, and System. 夜盤 SHALL apply the `dark` class to `<html>`, 日盤 SHALL apply the `light` class, and 跟隨系統 SHALL follow `prefers-color-scheme`. The default for a first visit SHALL remain 夜盤. The selection SHALL persist across reloads under the existing `theme` storage key. Every label of the shell SHALL come from `apps/dsa-web/src/i18n/uiText.ts` keys, with the Traditional Chinese text generated by `npm run i18n:zh-tw`.

#### Scenario: Choosing 日盤 persists

- **WHEN** the user opens the theme switch, chooses 日盤, and reloads the page
- **THEN** `<html>` carries the `light` class before the first paint and `localStorage.getItem('theme')` returns `light`

#### Scenario: Labels come from uiText

- **WHEN** the UI language is English
- **THEN** the theme switch options read Night, Day, and System

##### Example: Theme labels per UI language

| UI language | `dark` option | `light` option | system option |
| ----------- | ------------- | -------------- | ------------- |
| zh-TW | 夜盤 | 日盤 | 跟隨系統 |
| zh | 夜盘 | 日盘 | 跟随系统 |
| en | Night | Day | System |

<!-- @trace
source: night-desk-foundation
updated: 2026-11-18
code:
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdown.tsx
  - apps/dsa-web/src/components/common/ConfirmDialog.tsx
  - apps/dsa-web/src/components/layout/RouteBoundary.tsx
  - apps/dsa-web/src/components/layout/MarketClock.tsx
  - apps/dsa-web/src/components/layout/navItems.ts
  - apps/dsa-web/src/components/common/StickyActionBar.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/layout/ShellSlotContext.tsx
  - apps/dsa-web/src/styles/fonts.ts
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/common/Tooltip.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - apps/dsa-web/src/components/common/StatusDot.tsx
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/Pagination.tsx
  - apps/dsa-web/src/components/common/Drawer.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/main.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/layout/LogoutConfirmDialog.tsx
  - apps/dsa-web/src/components/common/ToastViewport.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/package.json
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
tests:
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
-->

---
### Requirement: Navigation landmarks have distinct names

The shell SHALL expose exactly one navigation landmark per navigation surface, and the two surfaces SHALL have different accessible names: the icon rail's `<nav>` SHALL be named by the key `layout.railNav` (zh-TW 主導覽, en "Main navigation") and the bottom tab bar's `<nav>` SHALL be named by the key `layout.tabBarNav` (zh-TW 底部導覽, en "Bottom navigation"). The element that holds the icon rail SHALL NOT itself be a landmark (it SHALL NOT be an `<aside>`, and it SHALL NOT carry `role` or `aria-label`). The 更多 sheet SHALL keep its dialog name and SHALL NOT add a third navigation landmark with either of these names.

#### Scenario: Desktop exposes the rail landmark only

- **WHEN** the app is rendered at 1440×900 in zh-TW and the accessibility tree is read
- **THEN** it contains one navigation landmark named 主導覽, no landmark named 底部導覽, and no complementary landmark that wraps the rail

#### Scenario: Phone exposes the tab bar landmark only

- **WHEN** the app is rendered at 390×844 in en and the accessibility tree is read
- **THEN** it contains one navigation landmark named "Bottom navigation" and none named "Main navigation"


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/components/report/index.ts
  - docs/INDEX_EN.md
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/components/report/ReportNews.tsx
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/common/PageHeader.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/ParticleBackground.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/index.html
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/report/MarketStructureCard.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/components/layout/navItems.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/decision-signals/signalFormat.ts
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/public/favicon.svg
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/public/vite.svg
  - docs/INDEX.md
  - docs/portfolio-risk-exposure-dashboard.md
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/pages/BacktestPage.tsx
tests:
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/tests/home-mobile-scroll-styles.test.ts
  - apps/dsa-web/src/components/common/__tests__/Badge.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/signalFormat.test.ts
  - apps/dsa-web/src/utils/__tests__/decisionSignalLabels.test.ts
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleList.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketStructureCard.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/ShellHeader.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/tests/tools-pages-styles.test.ts
-->

---
### Requirement: Top bar titles derive from the navigation list

Each entry of `NAV_ITEMS` in `apps/dsa-web/src/components/layout/navItems.ts` SHALL carry the uiText key of its page title (`titleKey`) beside its navigation label key. `ShellHeader` SHALL resolve the current page title by matching the current path against `NAV_ITEMS` (`to` as the path, `exact` as the end flag) and SHALL NOT keep a separate route list. A path that matches no entry SHALL show `layout.appFallbackTitle`.

#### Scenario: Adding a route needs one entry

- **WHEN** the shell header test renders `/alerts/rules/12` in zh-TW
- **THEN** the top bar title equals the text of `NAV_ITEMS`' alerts entry `titleKey` (警示)

##### Example: Title resolution

| Path | Title key |
| ---- | --------- |
| `/` | `layout.route.home.title` |
| `/chat/abc` | `layout.route.chat.title` |
| `/settings` | `layout.route.settings.title` |
| `/unknown` | `layout.appFallbackTitle` |


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/components/report/index.ts
  - docs/INDEX_EN.md
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/components/report/ReportNews.tsx
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/common/PageHeader.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/ParticleBackground.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/index.html
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/report/MarketStructureCard.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/components/layout/navItems.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/decision-signals/signalFormat.ts
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/public/favicon.svg
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/public/vite.svg
  - docs/INDEX.md
  - docs/portfolio-risk-exposure-dashboard.md
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/pages/BacktestPage.tsx
tests:
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/tests/home-mobile-scroll-styles.test.ts
  - apps/dsa-web/src/components/common/__tests__/Badge.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/signalFormat.test.ts
  - apps/dsa-web/src/utils/__tests__/decisionSignalLabels.test.ts
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleList.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketStructureCard.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/ShellHeader.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/tests/tools-pages-styles.test.ts
-->

---
### Requirement: Icon rail is the only sidebar rendering

`SidebarNav` SHALL render only the icon rail and SHALL NOT accept a `variant` or `collapsed` prop. `ThemeToggle` and `UiLanguageToggle` SHALL accept only the `default` (top bar) and `nav` (更多 sheet) variants and SHALL NOT accept a `collapsed` prop. The uiText keys that served the removed drawer (`layout.collapseSidebar`, `layout.expandSidebar`, `layout.openNav`, `layout.navMenu`) SHALL be removed.

#### Scenario: Drawer prop rejected by the type checker

- **WHEN** a source file renders `<SidebarNav collapsed />`
- **THEN** `npm run build` fails with a type error naming that file


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/components/report/index.ts
  - docs/INDEX_EN.md
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/components/report/ReportNews.tsx
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/common/PageHeader.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/ParticleBackground.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/index.html
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/report/MarketStructureCard.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/components/layout/navItems.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/decision-signals/signalFormat.ts
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/public/favicon.svg
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/public/vite.svg
  - docs/INDEX.md
  - docs/portfolio-risk-exposure-dashboard.md
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/pages/BacktestPage.tsx
tests:
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/tests/home-mobile-scroll-styles.test.ts
  - apps/dsa-web/src/components/common/__tests__/Badge.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/signalFormat.test.ts
  - apps/dsa-web/src/utils/__tests__/decisionSignalLabels.test.ts
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleList.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketStructureCard.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/ShellHeader.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/tests/tools-pages-styles.test.ts
-->

---
### Requirement: Application icon

`apps/dsa-web/index.html` SHALL link `/favicon.svg` as the page icon with `type="image/svg+xml"` and SHALL set the document title to `DSA`. `apps/dsa-web/public/favicon.svg` SHALL be a DSA mark drawn in the night theme's resolved colors only: a square ground of `#161618` (`--background` 240 4% 9%) with corners of 6/32 of its side, one candlestick (wick and body) in `#f4f4f5` (`--foreground` 240 5% 96%), and one 2px line in `#4888d5` (`--primary` 213 63% 56%) under the candle; it SHALL contain no text, gradient, filter, or opacity. `apps/dsa-web/public/vite.svg` SHALL NOT exist.

#### Scenario: Icon file is referenced and self-contained

- **WHEN** the shell test reads `index.html` and `public/favicon.svg`
- **THEN** `index.html` contains `href="/favicon.svg"` and no `vite.svg`, and the SVG contains no `<text>`, `gradient`, `filter`, or `opacity`, and its fill and stroke colors are a subset of `#161618`, `#f4f4f5`, and `#4888d5`

<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/components/report/index.ts
  - docs/INDEX_EN.md
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx
  - apps/dsa-web/src/components/report/ReportNews.tsx
  - apps/dsa-web/src/components/home/HomeDeskLayout.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/common/PageHeader.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
  - docs/web-design-system.md
  - apps/dsa-web/src/components/common/ParticleBackground.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/index.html
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/report/MarketStructureCard.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/history/HomeListRow.tsx
  - apps/dsa-web/src/components/layout/navItems.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/decision-signals/signalFormat.ts
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - docs/CHANGELOG.md
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/settings/AgentBackendStatusPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/public/favicon.svg
  - apps/dsa-web/src/components/alerts/AlertRuleList.tsx
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/public/vite.svg
  - docs/INDEX.md
  - docs/portfolio-risk-exposure-dashboard.md
  - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/pages/BacktestPage.tsx
tests:
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - apps/dsa-web/tests/home-mobile-scroll-styles.test.ts
  - apps/dsa-web/src/components/common/__tests__/Badge.test.tsx
  - apps/dsa-web/src/components/decision-signals/__tests__/signalFormat.test.ts
  - apps/dsa-web/src/utils/__tests__/decisionSignalLabels.test.ts
  - apps/dsa-web/src/components/layout/__tests__/RouteBoundary.test.tsx
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleList.test.tsx
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/src/components/common/__tests__/EmptyState.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - apps/dsa-web/src/components/common/__tests__/Button.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/tests/card-hover-styles.test.ts
  - apps/dsa-web/src/components/watchlist/__tests__/HomeStockWorkspace.test.tsx
  - apps/dsa-web/src/components/history/__tests__/StockBarItem.test.tsx
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketStructureCard.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/ShellHeader.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/tests/home-selection-lines.test.ts
  - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
  - apps/dsa-web/tests/research-pages-styles.test.ts
  - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/IntelligentImport.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/tests/tools-pages-styles.test.ts
-->

---
### Requirement: Action results are announced

The shell SHALL mount one `ToastViewport` for the whole app, rendered from a toast store in `apps/dsa-web/src/stores/toastStore.ts`. The viewport SHALL be a live region with `role="status"` and `aria-live="polite"` that is always mounted, SHALL float above the page without pushing the layout, and SHALL show each success toast for 5 seconds, pausing while the pointer is over it or focus is inside it; a toast SHALL carry at most one follow-up action (for example 查看報告). Toasts SHALL use the neutral popover surface (`--popover` background, 1px `--border` edge, a low-opacity black shadow as a floating element) and SHALL NOT use `--primary` fills, blur, or gradients.

A failed action SHALL be reported inside the block that started it, through `ApiErrorAlert` with `role="alert"`, and SHALL show: what failed in plain words, the next step for the error's `category` (from `uiText` keys such as `errors.nextStep.upstream_timeout`), and a 重試 action that repeats the same request. The backend's raw message SHALL appear only as secondary detail. When the same action later succeeds, or a new attempt starts, the earlier error for that action SHALL be removed.

These rules SHALL cover at least: 加入自選 on the report header, 分析 on home (the accepted 202 response announces 已送出分析，完成後會出現在歷史清單 and the task panel's state changes are announced politely), 大盤復盤, sending a chat message, running a screening, creating an alert, saving settings, and the `/portfolio` submit actions. The home task panel SHALL expose its task status text through a polite live region.

#### Scenario: Add to watchlist succeeds

- **WHEN** 加入自選 succeeds for PLTR
- **THEN** a toast reading 已加入自選：PLTR appears inside the `role="status"` viewport, no element of the page above or beside the button moves, and the toast disappears after 5 seconds

#### Scenario: Analysis request fails with a timeout

- **WHEN** the 分析 request fails with an error whose category is `upstream_timeout`
- **THEN** an alert with `role="alert"` appears in the home analysis block with the next-step text for `upstream_timeout` and a 重試 button, and activating 重試 sends the same request again

#### Scenario: A later success clears the old error

- **WHEN** 大盤復盤 failed once and the user activates 重試 and the request succeeds
- **THEN** the earlier error alert is no longer rendered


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
### Requirement: Shell menus support the keyboard

The theme menu (`ThemeToggle`) and the interface language menu (`UiLanguageToggle`) SHALL behave as ARIA menus with `menuitemradio` items through one shared hook in `apps/dsa-web/src/hooks/useMenuKeyboard.ts`: opening the menu with Enter, Space, or ArrowDown SHALL move focus to the checked item; ArrowDown and ArrowUp SHALL move focus to the next and previous item, wrapping at the ends; Home and End SHALL move to the first and last item; Enter or Space SHALL choose the focused item and close the menu; Escape or Tab SHALL close the menu, and Escape SHALL return focus to the trigger button. The trigger SHALL carry `aria-haspopup="menu"` and `aria-expanded`. The highlighted item SHALL use a `--hover` background (no longer `bg-foreground/10`), and the checked item SHALL keep its check icon and `--foreground` text.

#### Scenario: Choose the day theme with the keyboard

- **WHEN** the theme trigger is focused, the night theme is checked, and the user presses ArrowDown, then ArrowUp, then Enter
- **THEN** the menu opens with focus on 夜盤, focus moves to 日盤, the day theme is chosen, the menu closes, and focus returns to the trigger

##### Example: Theme menu key sequence (items in order 日盤, 夜盤, 跟隨系統; 夜盤 checked)

| Key pressed | Menu state after the key | Focused element |
| ----------- | ------------------------ | --------------- |
| ArrowDown (on trigger) | open | 夜盤 |
| ArrowDown | open | 跟隨系統 |
| ArrowDown | open | 日盤 (wraps) |
| End | open | 跟隨系統 |
| Home | open | 日盤 |
| Enter | closed, 日盤 chosen | trigger |
| Escape (while open) | closed, nothing chosen | trigger |

#### Scenario: Escape closes the language menu

- **WHEN** the interface language menu is open and the user presses Escape
- **THEN** the menu closes and the trigger button has focus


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
### Requirement: More tab marks the open drawer

At phone widths, while the 更多 drawer is open, the bottom tab bar's 更多 item SHALL be marked as the current item in the same way as the active route item (`--foreground` text and its 1px `--primary` line) and SHALL carry `aria-expanded="true"`; when the drawer closes, the marking SHALL return to the item of the current route. When the current route is one of the routes listed inside the drawer, the 更多 item SHALL be marked as current even while the drawer is closed.

#### Scenario: Drawer open on home

- **WHEN** the user on `/` at 390×844 opens the 更多 drawer
- **THEN** the 更多 tab item shows the current-item marking and `aria-expanded="true"`, and the 首頁 item no longer shows it until the drawer closes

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