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

At every width the shell SHALL show a top bar above the page content that contains the current page title, the current time in New York (美東) and Taipei (台北) as 24-hour `HH:mm` in IBM Plex Mono, the theme switch, and the language switch. At widths below 768px the market time SHALL be hidden and the theme and language switches SHALL move into the 更多 sheet. The top bar SHALL render a slot into which the current page can place its own controls through a shell context; when a page places nothing, the slot SHALL take no width. The top bar SHALL be opaque, using `--background`, with a 1px `--border` bottom edge.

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