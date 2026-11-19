# web-tool-pages Specification

## Purpose

Defines the night desk contract of the tool pages of the DSA web workbench (選股 `/screening`, 回測 `/backtest`, 設定 `/settings`, 警示 `/alerts`, 資料中心 `/data`, 用量 `/usage`) and of the login, not-found, and route error screens: where titles and page actions live, how settings are saved, how tables, figures, and ratios are drawn at desktop, tablet, and phone widths in both the night and day themes, and which source patterns the governance tests reject.

## Requirements

### Requirement: Tool pages place their title and page actions in the top bar

The routes `/screening`, `/backtest`, `/settings`, `/alerts`, `/data`, and `/usage` SHALL NOT render a visible in-page page title, eyebrow label, or `PageHeader` card; the shell top bar SHALL be the only visible place that names the page. Each of these routes SHALL render exactly one `h1` whose text equals the top bar page title and which is visually hidden (`sr-only`). Page-level content SHALL be placed in the top bar slot through `ShellSlotContext` while the route is mounted and the slot SHALL be cleared when the route unmounts:

- `/screening`: a screening status indicator (a status dot and the page's existing screening status text); it is not a button. The 開始選股 submit action SHALL stay in the screening form.
- `/data` and `/usage`: a 重新整理 button that keeps the current reload behavior of the page.
- `/backtest`, `/settings`, `/alerts`: no slot content.

Below 768px every slot control SHALL be at least 44px tall. `document.title` of each route SHALL be produced from uiText for the current interface language.

#### Scenario: One hidden page heading

- **WHEN** `/backtest` is rendered at 1440×900 in `zh-TW`
- **THEN** the document has exactly one `h1`, its text is 回測, it is visually hidden, and no other visible element outside the top bar has the text 回測

#### Scenario: Refresh in the slot

- **WHEN** `/usage` is rendered and the user activates the 重新整理 button in `[data-testid="shell-top-bar-slot"]`
- **THEN** the usage summary and the usage table are requested again

#### Scenario: Slot cleared on leaving

- **WHEN** the user navigates from `/data` to `/settings`
- **THEN** the top bar slot contains no element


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Settings save bar

`/settings` SHALL show its reset and save actions in a save bar built on the shared `StickyActionBar` component, placed at the end of the settings content column and sticky to the bottom of the viewport within that column (above the bottom tab bar below 768px). The save bar SHALL be a region named 儲存變更 (`zh-TW`) whose status text is inside an `aria-live="polite"` container, and it SHALL carry `data-state`. The page header card that held these actions SHALL be removed. The bar SHALL follow this state table, evaluated in order:

| Condition | `data-state` | Status text (`zh-TW`) | Actions |
|---|---|---|---|
| a save of settings, the AI channel, or an env import is in progress | `saving` | 儲存中… | 重設 and 儲存設定 disabled; 儲存設定 shows its loading state |
| the last settings save failed | `error` | `{count}` 項未儲存 | the existing error alert with 重試儲存 above the actions; 重設 and 儲存設定 enabled |
| settings drafts differ from saved values | `dirty` | `{count}` 項未儲存 | 重設 and 儲存設定 enabled |
| only the AI channel editor has unsaved edits | `dirty` | AI 通道有未儲存的變更，請在 AI 通道區塊儲存 | 儲存設定 disabled and described by the status text |
| a settings save succeeded less than 3 seconds ago and nothing was edited since | `saved` | 已儲存 | none |
| otherwise | — | — | the bar is not rendered |

While the bar is rendered the content column SHALL reserve bottom space so that the bar never covers the last field. The save, reset, retry, and leave-guard behavior SHALL stay as before this change, and the AI channel editor SHALL keep its own save action.

#### Scenario: Editing reveals the bar

- **WHEN** `/settings` has loaded with no drafts and the user changes one field
- **THEN** a region named 儲存變更 appears with `data-state="dirty"`, its status reads 1 項未儲存, and it contains enabled buttons named 重設 and 儲存設定

#### Scenario: Reset hides the bar

- **WHEN** the bar is in the `dirty` state and the user activates 重設
- **THEN** all drafts are discarded and the save bar is no longer rendered

##### Example: save bar states

| Drafts | AI channel dirty | Saving | Last save | Expected `data-state` | 儲存設定 |
|---|---|---|---|---|---|
| 0 | no | no | none | not rendered | — |
| 2 | no | no | none | `dirty` | enabled |
| 0 | yes | no | none | `dirty` | disabled |
| 2 | no | yes | none | `saving` | disabled |
| 2 | no | no | failed | `error` | enabled |
| 0 | no | no | succeeded 1s ago | `saved` | not rendered |
| 0 | no | no | succeeded 4s ago | not rendered | — |

#### Scenario: Bar stays above the phone tab bar

- **WHEN** `/settings` is rendered at 390×844 with one draft and the page is scrolled to the top and then to the bottom
- **THEN** in both positions the save bar is inside the viewport, its bottom edge is at least 8px above the top edge of the bottom tab bar, and its buttons are at least 44px tall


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Settings category navigation

The settings category navigation SHALL render as a vertical list at 1024px and above and as a single row of underline tabs below 1024px. The current category SHALL carry `aria-current="page"`. At 1024px and above the current item SHALL be marked by a 1px `--primary` line on its left edge and a `--hover` background, and no item SHALL have an accent fill or a badge-styled count; each item's count SHALL be plain `--muted-text` text marked with `data-figure`. Below 1024px the current tab SHALL be marked by a 1px `--primary` underline drawn with `::after`; the tab row SHALL scroll horizontally inside its own container without a visible scrollbar, the page SHALL NOT scroll horizontally, and selecting a category SHALL scroll its tab into view. Below 768px each tab SHALL be at least 44px tall.

#### Scenario: Tablet tabs without a scrollbar

- **WHEN** `/settings` is rendered at 768×1024
- **THEN** the categories are a single row of tabs, the row's computed `scrollbar-width` is `none`, and `document.documentElement.scrollWidth` does not exceed `document.documentElement.clientWidth`

#### Scenario: Desktop current category

- **WHEN** `/settings` is rendered at 1440×900 with the AI model category selected
- **THEN** the AI model item has `aria-current="page"`, its left edge line is `--primary`, and its count element has no background fill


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Screening hotspots listed as a ranked list

`/screening` SHALL render hotspots as one ordered list inside a desk panel. Each row SHALL show the rank, the hotspot name truncated to one line, the strength label as a neutral badge, and the heat score as a right-aligned `data-figure`; a subline SHALL show change percent (signed, colored by `--market-up`, `--market-down`, or `--muted-text` for zero), trend score, persistence score, sample, and leaders. The rows SHALL form a single-select list: each row SHALL be a button whose `aria-pressed` reflects whether its topic is the selected topic, whose detail panel is shown below the list; at most one row SHALL be selected, activating another row SHALL move the selection to it, activating the selected row again SHALL keep it selected, and collapsing the hotspot list SHALL clear the selection. The selected row SHALL be marked by a `--hover` background and a 1px `--primary` left edge line. The page SHALL NOT draw a trend line, sparkline, or curve derived from a single score, and SHALL NOT render a per-hotspot colored icon circle.

#### Scenario: Selecting a hotspot

- **WHEN** the user activates the second hotspot row
- **THEN** that row has `aria-pressed="true"`, every other row has `aria-pressed="false"`, and the detail panel below the list shows the second hotspot's topic

#### Scenario: Pressing the selected hotspot again

- **WHEN** the second hotspot row is selected and the user activates it again
- **THEN** that row still has `aria-pressed="true"` and every other row has `aria-pressed="false"`

#### Scenario: No invented trend line

- **WHEN** `/screening` is rendered with 8 hotspots
- **THEN** the hotspot list contains no `svg` element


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Tool tables fit every width

The screening results table, the backtest results table, the alert rule list, the alert trigger history, the alert notification attempts table, the data center dataset quality table, and the usage detail table SHALL follow one table contract:

- Headers are 12px `--muted-text` text with no background band; numeric column headers are right-aligned and their right edge is within 1px of the column's cells.
- Numeric cells are right-aligned, set in the monospace figure font with `data-figure`, and do not wrap. Changes and returns carry a sign (− is U+2212) and are colored `--market-up` above zero, `--market-down` below zero, and `--muted-text` at a displayed zero. Missing or non-finite values render as a `--muted-text` em dash —.
- Rows are separated by 1px `--border` lines with no zebra striping; a selected or expanded row is marked by a `--hover` background and a 1px `--primary` left edge line.
- No table has a fixed minimum width and no table shows a horizontal scroll hint. At 1180px and above all columns are shown; from 768px to 1179px at most five columns are shown and the remaining fields move to a 12px subline of the identity cell; below 768px each row is a two-line list item whose first line holds the identity and the key figure and whose second line holds the remaining fields in 13px `--muted-text` text joined by ・. No field is dropped at any width.
- The document SHALL NOT scroll horizontally at any width.

#### Scenario: Phone rows keep every field

- **WHEN** the backtest results are rendered at 360×780 with 5 result rows
- **THEN** the results are 5 list items of two lines each, every field shown in the 1440 table appears in its item, and `document.documentElement.scrollWidth` does not exceed `document.documentElement.clientWidth`

#### Scenario: Figure formatting

- **WHEN** a screening result row has change percent values as listed below
- **THEN** the change cell text and color are as listed

##### Example: signed change cells

| Value | Text | Color |
|---|---|---|
| 1.234 | +1.23% | `--market-up` |
| -0.5 | −0.50% | `--market-down` |
| 0.004 | 0.00% | `--muted-text` |
| null | — | `--muted-text` |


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Figure strip component

The shared `FigureStrip` component SHALL render a `<dl data-figure-strip>` in one `--card` container with a 1px `--border` and `var(--radius)` corners, splitting its items into equal cells with `[data-figure-cell]` separated by 1px `--border` lines. Each cell SHALL show a 12px `--muted-text` label above a value marked with `data-figure`; a value whose item has `lead: true` SHALL be 30px and all other values 20px; at most one item SHALL be the lead. Below 768px the strip SHALL be two columns with the lead cell spanning the first row, and when the remaining cell count is odd the last cell SHALL span the full row. From 768px up the strip SHALL be one row of equal-width cells, except that a strip with more than six items MAY pass a `columns` override (3 or 4) that lays its cells out in rows of that many equal-width cells; `/backtest` SHALL use `columns` 4 from 768px to 1179px, because its eight cells cannot share one row there (at 768px each cell would be about 80px wide, narrower than the 30px lead value alone), and SHALL show one row at 1180px and above. `/backtest` SHALL show its overall and per-stock performance each as one figure strip whose lead is the win rate, and `/usage` SHALL show its totals as one figure strip whose lead is total tokens.

#### Scenario: Lead figure

- **WHEN** `FigureStrip` is rendered with four items and the first has `lead: true`
- **THEN** the first value has the 30px size class, the other three have the 20px size class, and the root element is a `dl` with four `[data-figure-cell]` children

#### Scenario: Eight backtest figures on a tablet

- **WHEN** the `/backtest` overall performance strip with eight items is rendered at 1024px and at 1440px
- **THEN** at 1024px the strip has the `md:grid-cols-4` class and shows two rows of four cells, and at 1440px it shows all eight cells in one row

#### Scenario: Odd tail on a phone

- **WHEN** `FigureStrip` is rendered at 390px with one lead and three other items
- **THEN** the lead spans the first row, two cells share the second row, and the last cell spans the third row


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Usage ratios drawn at their true share

`/usage` SHALL draw the call type breakdown with the shared `AllocationBarList` with no emphasis and a 4px bar, where each row's bar width is the call type's tokens divided by the total tokens of all call types, times 100, with no minimum width. Each row SHALL show the token count and the percentage with one decimal as `data-figure` text. The period switch SHALL be an underline control whose selected option is marked by a 1px `--primary` underline and has no background fill. When the total is zero the breakdown SHALL show a desk empty state and draw no bar.

#### Scenario: True share

- **WHEN** call type tokens are 900, 90, and 10
- **THEN** the bar widths are 90%, 9%, and 1%, and no bar has a `--primary` background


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Alerts are called 警示 in Traditional Chinese

In `zh-TW` the navigation label of `/alerts`, its top bar title, its hidden `h1`, its document title, and the decision signal source type for alerts SHALL read 警示. The `zh` and `en` texts SHALL stay unchanged. The run flow severity label for warnings SHALL NOT change.

#### Scenario: Alerts navigation label

- **WHEN** the interface language is `zh-TW` and `/alerts` is open
- **THEN** the icon rail item for `/alerts` and the top bar title both read 警示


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Login, not found, and route error screens

The login screen SHALL render one opaque `--card` panel with a 1px `--border`, `var(--radius)` corners, and no shadow, holding its existing form heading as the only `h1`, its fields, and its submit button; it SHALL NOT render decorative background icons, pointer-driven parallax, uppercase letter-spaced taglines, or a version pill, and its sign-in and first-time password behavior SHALL stay unchanged. The not-found route SHALL render, inside the shell, a left-aligned desk empty state whose title is a visible `h1` reading 找不到這個頁面 (`zh-TW`), a one-sentence description, and a 回首頁 button that navigates to `/`; its texts and document title SHALL come from uiText. The route error screen SHALL render a left-aligned desk panel stating what failed, with 重新載入 and 回首頁 buttons, and its loading spinner SHALL NOT use the `--primary` color and SHALL NOT spin when `prefers-reduced-motion: reduce` is set.

#### Scenario: Not found

- **WHEN** the user opens `/no-such-page` in `zh-TW`
- **THEN** the document has one `h1` reading 找不到這個頁面 and activating 回首頁 navigates to `/`

#### Scenario: Plain login

- **WHEN** the login screen is rendered at 390×844
- **THEN** the document has exactly one `h1`, no element with text V3.X QUANTITATIVE SYSTEM is rendered, and `document.documentElement.scrollWidth` does not exceed `document.documentElement.clientWidth`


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
  - apps/dsa-web/src/utils/stockName.ts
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
  - apps/dsa-web/src/utils/__tests__/stockName.test.ts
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
  - apps/dsa-web/tests/tools-pages-styles.test.ts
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
### Requirement: Desk empty states across the app

Every empty, no-result, not-configured, or failed state that uses the shared `EmptyState` component SHALL get its single desk rendering, and no `<EmptyState` call in the application source SHALL pass `variant` or `icon`. Each empty, no-result, not-configured, or failed state on the tool pages SHALL state what will appear there and offer the next action when one exists. The `EmptyState` component SHALL accept `titleAs` with values `h1`, `h2`, or `h3`, defaulting to `h3`. The `DashboardStateBlock` component SHALL accept `align` with values `center` (default, current rendering unchanged) and `start` (left-aligned text, no icon circle).

#### Scenario: No variant or icon passed to EmptyState

- **WHEN** the governance test parses every `<EmptyState` opening tag in `apps/dsa-web/src` outside tests, including tags that span several lines
- **THEN** no tag contains a `variant` or an `icon` attribute

#### Scenario: Backtest without results

- **WHEN** `/backtest` is rendered with no backtest results
- **THEN** the results area shows an empty state with `data-variant="desk"` whose description tells the user to pick a stock and dates and run the backtest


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
### Requirement: Settings setup checks and import area are plain rows

The first-run setup panel on `/settings` SHALL list its checks as one list inside the panel: each check is a row with a 6px status dot (`--success` for the `configured` and `inherited` statuses, `--warning` for `needs_action`, `--muted-text` for `optional`), the check title in 14px `--foreground`, the status word (the existing `settings.setupStatus*` text) in 12px text of the dot's color with no background or border, and the message and next step as 12px `--secondary-text` lines; rows are separated by a 1px `--border` top rule. The list SHALL NOT render a bordered card per check, a status icon, or a status pill. The intelligent import area SHALL be one row with the supported-input hint and the choose-image and choose-file buttons, followed by the paste field and its parse button; at rest it SHALL have no dashed border and no border of its own, and while a file is dragged over it SHALL show a 1px solid `--ring` border on a `--hover` background. Dropping, choosing, and pasting SHALL keep their current behavior.

#### Scenario: Setup checks as a list

- **WHEN** `/settings` shows the setup panel with four checks whose statuses are configured, inherited, needs_action, and optional
- **THEN** the panel contains one list of four rows, no row has its own border box or an icon, and the needs_action row's status word color equals `--warning`

#### Scenario: Import area during drag

- **WHEN** a file is dragged over the intelligent import area
- **THEN** the area's computed border style is `solid`, its border color equals `--ring`, and when the drag leaves the area has no visible border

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
### Requirement: Alert form errors are tied to fields

When the `/alerts` rule form is submitted with invalid or missing values, every invalid field SHALL be reported at once: each invalid field SHALL carry `aria-invalid="true"` and `aria-describedby` pointing to its own 12px `--destructive` error text placed directly below the field, and focus SHALL move to the first invalid field instead of the page body. An empty price threshold SHALL be reported together with any other missing field in the same submit. The error text of a field SHALL disappear as soon as that field holds a valid value. After a rule is created, the success announcement SHALL name the rule by its `name`; when the created rule has no name, it SHALL name it by its target stock code followed by the display label of its alert type as shown in the form's type selector (for `price_cross`, the label of that option), and the text SHALL never show an unfilled placeholder such as `{name}`.

#### Scenario: Submitting an empty form

- **WHEN** the user submits the alert form with the stock code and the price threshold empty
- **THEN** both fields have `aria-invalid="true"` and an error text linked through `aria-describedby`, and the stock code field has focus

#### Scenario: Created rule without a name

- **WHEN** the API returns a created rule for PLTR of type `price_cross` and an empty `name`
- **THEN** the success toast names the rule as `PLTR` followed by the `price_cross` type label, and contains no `{` character

##### Example: Success text for created rules

| `name` | Target | Alert type | Announced rule label |
| ------ | ------ | ---------- | -------------------- |
| `PLTR 突破` | PLTR | `price_cross` | `PLTR 突破` |
| empty string | PLTR | `price_cross` | `PLTR` + the `price_cross` type label |
| absent | AAPL | `volume_spike` | `AAPL` + the `volume_spike` type label |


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
### Requirement: Usage period switch shows loading

On `/usage`, choosing another period SHALL mark the new period tab as selected immediately and SHALL, until that period's data arrives, set `aria-busy="true"` on the usage figures region and replace every figure and date range of the previous period with a flat `--hover` bar of the same height, keeping labels and headers in place so the layout does not shift. The previous period's numbers SHALL NOT be shown under the new period's tab. Activating 重新整理 for data already on screen SHALL keep the current figures visible, show the button's pending state, and update the freshness time when the data arrives. A failed load SHALL be shown inside the figures region per the action-result rule with a 重試 action.

#### Scenario: Switching from this month to today

- **WHEN** the user on `/usage` with 本月 selected activates 今日 and the request takes 1.5 seconds
- **THEN** within 100ms the 今日 tab is selected, the figures region has `aria-busy="true"`, no 本月 figure or date is visible, and after the response the 今日 figures appear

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