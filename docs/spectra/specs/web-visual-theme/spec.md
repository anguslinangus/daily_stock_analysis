# web-visual-theme Specification

## Purpose

Defines the visual theme contract of the DSA web workbench: a neutral gray surface system with exactly one brand hue, a uniform visible focus indicator, finance and status colors that stay distinct and readable, and no decorative glow or gradient effects, in both the dark and light themes.

## Requirements

### Requirement: Neutral surfaces with a single brand hue

The web workbench SHALL render its page background, cards, popovers, hover states, borders, and text in neutral grays whose HSL saturation is at most 8%, in both the night theme (`<html class="dark">`, labelled 夜盤 in the UI) and the day theme (`<html class="light">`, labelled 日盤 in the UI). In the night theme the card surface (`--card`) SHALL be darker than the page background (`--background`); in the day theme the card surface SHALL be lighter than the page background. The theme SHALL define exactly one accent hue, the selection hue, exposed as the tokens `--primary`, `--primary-foreground`, `--primary-hover`, `--primary-active`, `--primary-text`, `--primary-subtle`, and `--ring` in both the `:root` and `.dark` blocks of `apps/dsa-web/src/index.css`. The selection hue SHALL lie within 205–220 degrees, and so SHALL NOT fall within 175–200 degrees (cyan) or 250–300 degrees (violet and purple). No rendered element on the home, report, chat, or settings views SHALL have a computed text, background, border, outline, fill, stroke, box-shadow, or background-image color whose hue falls within 175–200 or 250–300 degrees while its RGB channel spread (max minus min) is 40 or more.

#### Scenario: Night home view has no cyan or purple

- **WHEN** the home view with a stock report is rendered at 1440×900 in the night theme
- **THEN** a scan of every element's computed colors finds zero colors in the 175–200 or 250–300 degree hue ranges with a channel spread of 40 or more

#### Scenario: Selection tokens exist in both themes

- **WHEN** the token test parses the `:root` and `.dark` blocks of `apps/dsa-web/src/index.css`
- **THEN** both blocks define all seven selection tokens and the `--primary` hue is within 205–220 degrees

#### Scenario: Card depth direction per theme

- **WHEN** the token test compares the lightness of `--card` and `--background`
- **THEN** `--card` is darker than `--background` in the `.dark` block and lighter than `--background` in the `:root` block

##### Example: Surface and selection values

| Theme | `--background` | `--card` | `--foreground` | `--primary` / `--ring` | `--primary-foreground` |
| ----- | -------------- | -------- | -------------- | ---------------------- | ---------------------- |
| night (`.dark`) | `240 4% 9%` | `240 8% 7%` | `240 5% 96%` | `213 63% 56%` | `240 4% 9%` |
| day (`:root`) | `240 5% 96%` | `0 0% 100%` | `240 6% 7%` | `212 59% 45%` | `0 0% 100%` |


<!-- @trace
source: night-desk-foundation
updated: 2026-11-18
code:
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/index.css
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
### Requirement: Visible brand focus indicator

Every keyboard-focusable control SHALL show, when focused via keyboard, a solid outline at least 2px wide in the `--ring` color with a 2px offset. The `--ring` color SHALL have a contrast ratio of at least 3:1 against both `--background` and `--card` in each theme. Components SHALL NOT replace this indicator with a translucent ring.

#### Scenario: Analyze button focus

- **WHEN** the user tabs to the Analyze button on the home view in the dark theme
- **THEN** the focused element's computed `outline-style` is `solid`, `outline-width` is at least `2px`, and `outline-color` matches `--ring` within ±2 per RGB channel

#### Scenario: Ring contrast in light theme

- **WHEN** the token test computes the contrast of the light `--ring` against the light `--background`
- **THEN** the ratio is at least 3:1


<!-- @trace
source: neutral-palette-single-brand-color
updated: 2026-11-17
code:
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - apps/dsa-web/src/utils/decisionSignalTimeline.ts
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/layout/RouteBoundary.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/components/common/JsonViewer.tsx
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/types/analysis.ts
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/tailwind.config.js
  - apps/dsa-web/src/components/common/EmptyState.tsx
  - apps/dsa-web/src/components/common/StatusDot.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/components/common/Badge.tsx
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/common/Checkbox.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/pages/NotFoundPage.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowNodeDetails.tsx
  - apps/dsa-web/src/components/common/ConfirmDialog.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/common/Select.tsx
  - apps/dsa-web/src/components/common/InlineAlert.tsx
  - apps/dsa-web/src/components/common/Pagination.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx
  - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/report/MarketStructureCard.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - docs/CHANGELOG.md
tests:
  - apps/dsa-web/src/App.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalTimeline.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/tests/theme-palette-tokens.test.ts
  - apps/dsa-web/src/components/common/__tests__/JsonViewer.test.tsx
  - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/types/__tests__/analysis.test.ts
  - apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/decisionSignalTimeline.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
-->

---
### Requirement: WCAG AA contrast for theme tokens

In each theme, foreground, secondary, and muted text tokens SHALL have a contrast ratio of at least 4.5:1 against `--background`, `--card`, and `--hover`. `--foreground` and `--secondary-text` SHALL also have at least 4.5:1 against `--pressed`, because a pressed control keeps its label. `--primary-foreground` SHALL have at least 4.5:1 against `--primary`, `--primary-hover`, and `--primary-active`. `--primary-text` SHALL have at least 4.5:1 against `--card`, `--hover`, and `--primary-subtle`. `--background` SHALL have at least 4.5:1 against `--foreground`, because the inverse primary button draws background-colored text on a foreground-colored fill. `--success`, `--warning`, `--destructive`, `--market-up`, and `--market-down` SHALL each have at least 4.5:1 against `--card`, `--background`, and `--hover`, because signed figures and status text appear on selected rows. `--input` (form control boundaries and the hover outline of selectable rows) SHALL have at least 3:1 against `--card` and `--background`. `--ring` SHALL have at least 3:1 against `--background`, `--card`, and `--hover`. The token test SHALL compute these ratios from the HSL values in `apps/dsa-web/src/index.css` using the WCAG 2.x relative luminance formula.

#### Scenario: Muted text passes in night theme

- **WHEN** the token test computes `--muted-text` against `--hover` in the night theme
- **THEN** the ratio is at least 4.5:1

##### Example: Selected computed ratios

| Pair | Night | Day |
| ---- | ----- | --- |
| `--foreground` / `--card` | 17.27 | 18.89 |
| `--muted-text` / `--hover` | 4.61 | 4.61 |
| `--secondary-text` / `--pressed` | 4.99 | 5.07 |
| `--foreground` / `--pressed` | 11.40 | 12.76 |
| `--market-down` (red) / `--hover` | 4.61 | 4.78 |
| `--market-up` (green) / `--hover` | 5.36 | 4.77 |
| `--ring` / `--hover` | 3.94 | 3.89 |
| `--input` / `--card` | 3.90 | 3.61 |

#### Scenario: A token edit that breaks contrast fails the test

- **WHEN** a contributor changes the day `--input` to `240 3% 70%`
- **THEN** the token test fails because the ratio against `--background` drops below 3:1

#### Scenario: Status text on a selected row

- **WHEN** the token test computes the day `--destructive` against the day `--hover`
- **THEN** the ratio is at least 4.5:1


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
### Requirement: Market direction and status colors are separate tokens

The theme SHALL define `--market-up` and `--market-down` for signed financial values, separately from `--success`, `--warning`, and `--destructive` for system status. The web app SHALL use green-up, red-down coloring: `--market-up` SHALL be a green hue (130–160 degrees) and `--market-down` SHALL be a red hue (350–10 degrees) in both themes. Every colored signed price, change percentage, return, profit and loss, and up/down indicator SHALL use `--market-up` for positive values and `--market-down` for negative values; this covers the report overview change, the stock history trend drawer change, the screening hotspot leading-strength label, the backtest actual return column, the portfolio unrealized profit and loss amount and percentage, and the decision signal timeline bullish and defensive points. Zero or missing values SHALL NOT be colored with either market token. System status indicators (success and failure icons, win and loss counts, stop-loss and target-price labels, hit and miss rates) SHALL keep `--success` and `--destructive`. Values that are uncolored before this change SHALL remain uncolored.

#### Scenario: PLTR negative change renders red

- **WHEN** the PLTR report with a change of `-2.09%` is shown in either theme
- **THEN** the change text's computed color equals `--market-down` and its hue is within 350–10 degrees

#### Scenario: Positive change renders green

- **WHEN** the report overview renders a change percentage of `1.5`
- **THEN** the change text's color is `hsl(var(--market-up))` and the computed hue is within 130–160 degrees

#### Scenario: Zero change is uncolored

- **WHEN** the report overview renders a change percentage of `0`
- **THEN** the change text has no market color applied

#### Scenario: Backtest and portfolio use market tokens

- **WHEN** the backtest table shows an actual return of `+3.2%` and the portfolio table shows an unrealized profit and loss of `-120`
- **THEN** the return cell uses `--market-up` and the profit and loss cell uses `--market-down`

##### Example: Market token values

| Theme | `--market-up` (green) | `--market-down` (red) | up / card | down / card | up / hover | down / hover |
| ----- | --------------------- | --------------------- | --------- | ----------- | ---------- | ------------ |
| night | `153 48% 47%` | `350 73% 66%` | 7.06 | 6.08 | 5.36 | 4.61 |
| day   | `152 71% 25%` | `352 64% 43%` | 6.37 | 6.37 | 4.77 | 4.78 |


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
### Requirement: No glow or decorative gradients

Rendered views SHALL NOT use glow effects: no box-shadow, drop-shadow, or blurred element whose color has an RGB channel spread of 40 or more. Rendered views SHALL NOT use gradients on backgrounds, buttons, cards, borders, or text. Rendered views SHALL NOT use translucent blurred surfaces: no element SHALL have a computed `backdrop-filter` other than `none`, and the application source under `apps/dsa-web/src` SHALL NOT contain `backdrop-blur` or `backdrop-filter`. Cards, panels, list rows, and controls at rest and on hover SHALL NOT cast a shadow and SHALL NOT move (no `transform` on hover); they SHALL be separated from the page by one lightness step and a 1px `--border` edge. Shadows SHALL be limited to floating elements (menus, popovers, tooltips, dialogs, drawers, the autocomplete list, the mobile tab bar sheet) and SHALL use black with low opacity. The Tailwind configuration SHALL NOT define a `boxShadow` token, and `index.css` SHALL NOT define a shadow custom property for resting surfaces (`--shadow-soft-card`, `--shadow-soft-card-strong`, `--home-panel-shadow`, `--terminal-card-shadow`, and similar). The application source under `apps/dsa-web/src`, excluding test files and the `:root` and `.dark` token blocks of `index.css`, SHALL NOT contain the legacy names or literals `cyan`, `purple`, `violet`, `fuchsia`, `indigo`, `glow`, `bg-gradient`, `primary-gradient`, `drop-shadow-[`, `rgba(0, 212, 255`, `#00d4ff`, `#a855f7`, `hsl(247 84%`, `hsl(190 100%`, or `hsl(193 100%`, nor quoted hex color literals; `apps/dsa-web/tests/ui_governance.test.ts` SHALL enforce this together with the `backdrop-blur` and `backdrop-filter` ban.

#### Scenario: Settings view has no gradient, glow, or blur

- **WHEN** the settings view is rendered in either theme
- **THEN** no element's computed `background-image` contains `gradient`, no element's computed `box-shadow` contains a color with an RGB channel spread of 40 or more, and no element's computed `backdrop-filter` is other than `none`

#### Scenario: Reintroducing a glow class fails governance

- **WHEN** a source file under `apps/dsa-web/src` adds the class `shadow-glow-cyan`
- **THEN** the governance test fails and names that file

#### Scenario: Reintroducing a blur class fails governance

- **WHEN** a source file under `apps/dsa-web/src` adds the class `backdrop-blur-sm`
- **THEN** the governance test fails and names that file and line

#### Scenario: Hovered report card does not lift

- **WHEN** the pointer hovers a hoverable `Card` in the report overview in either theme
- **THEN** the card's computed `transform` is `none` and its computed `box-shadow` is `none`


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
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
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - docs/web-design-system.md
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
-->

---
### Requirement: Single-hue gauges and charts

The report sentiment score SHALL be drawn as a segmented bar of 20 equal segments instead of a circular gauge: the number of filled segments SHALL be `floor(score / 5)` for a score clamped to 0–100, filled segments SHALL use `--foreground`, empty segments SHALL use `--hover`, the bar SHALL be hidden from assistive technology, and the score SHALL be shown as text in IBM Plex Mono with tabular figures beside the action label and the sentiment label in `--secondary-text`. The score bar SHALL NOT use `--primary`, SVG gradients, or glow filters. `getSentimentColor` SHALL return the neutral `--muted-text` token for every score, so the history sentiment marker does not use the brand color. The portfolio allocation chart SHALL be the ranked bar list defined by the `web-research-pages` capability: the largest row's bar SHALL use `--primary` and every other bar SHALL use `--muted-text`, and no pie or donut chart SHALL be drawn. The decision signal timeline SHALL use `--market-up`, `--market-down`, `--foreground`, and `--muted-text` for its points and SHALL NOT use `--primary`. In the report K-line chart, the selection hue `--primary` SHALL be used only for the MA20 line and the selected range marker; candles and volume SHALL use `--market-up` and `--market-down`, and MA5 and MA10 SHALL use `--foreground` and `--muted-text`.

#### Scenario: Score bar at 42

- **WHEN** the score panel renders a score of 42 with the label 觀望 and the sentiment 中性
- **THEN** 8 segments have a computed background equal to `--foreground`, 12 segments have a computed background equal to `--hover`, the text 42 is set in IBM Plex Mono, and no element in the panel has a background, fill, or stroke equal to `--primary`

##### Example: Filled segment count

| Score | Filled segments |
| ----- | --------------- |
| 0 | 0 |
| 4 | 0 |
| 42 | 8 |
| 99 | 19 |
| 100 | 20 |
| 130 | 20 |

#### Scenario: Sentiment color is score-independent

- **WHEN** `getSentimentColor` is called with 10 and with 90
- **THEN** both calls return `hsl(var(--muted-text))`

#### Scenario: K-line uses market colors and one selection-hue series

- **WHEN** the K-line chart renders in the night theme and in the day theme
- **THEN** every candle and volume bar uses `--market-up` or `--market-down`, the MA20 line stroke equals `--primary`, and no other chart element has a fill or stroke equal to `--primary` except the selected range marker

#### Scenario: Allocation uses one selection-hue bar

- **WHEN** the portfolio concentration list renders four sectors in the night theme and in the day theme
- **THEN** exactly one bar has a background equal to `--primary`, it belongs to the largest sector, the other three bars have a background equal to `--muted-text`, and the page contains no recharts pie sector element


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
### Requirement: Selection hue limited to selection lines, focus, links, and the main data series

The selection hue (`--primary`) SHALL be used only for: the 1px line that marks the current navigation item, tab, range, or selected row; the focus indicator; text links; and the main data series of a chart. On every route of the workbench (the shell, `/`, `/chat`, `/screening`, `/portfolio`, `/decision-signals`, `/backtest`, `/alerts`, `/data`, `/usage`, `/settings`, the login screen, the not-found screen, and the route error screen), in every state (including no data, loaded data, a selected row, the 歷史趨勢 view of home, the run-flow view, and every open drawer, popover, menu, and dialog), no rendered element SHALL have a computed background color equal to `--primary` or `--primary-subtle`, or equal to `--primary` at any partial opacity, except the largest bar of the portfolio allocation list, which is that chart's main data series. A selection line SHALL be drawn either as a 1px border or as a 1px `::after` or `::before` pseudo-element whose background is `--primary`; such a line is not a background fill of the element. The selected option of the theme and language menus SHALL be marked by a check icon and `--foreground` text on a neutral background. The primary action of a view SHALL be an inverse neutral button whose background is `--foreground` and whose text is `--background`. Secondary and outline buttons SHALL use neutral tokens with a `--input` border; ghost buttons SHALL have no visible border at rest and SHALL show a `--input` border on hover. The `Button` component SHALL offer exactly the variants `primary`, `secondary`, `outline`, `ghost`, `danger`, and `danger-subtle`. The active navigation item SHALL use `--foreground` text, and its only accent SHALL be a 1px `--primary` line on the edge of the item.

#### Scenario: No accent fills on the home view

- **WHEN** the home view is rendered at 1440×900 in the night theme and in the day theme, once with no report, once with a stock report selected and the 分析選項 popover open, and once with the 歷史趨勢 view open and a record selected
- **THEN** zero elements have a computed background color equal to the resolved `--primary` or `--primary-subtle` color or to `--primary` at a partial opacity

#### Scenario: No accent fills on any route

- **WHEN** each route listed in this requirement is rendered at 1440×900 and 390×844 in both themes, with the theme menu open once on `/settings`
- **THEN** zero elements have a computed background color equal to `--primary`, `--primary-subtle`, or `--primary` at a partial opacity, apart from the largest bar of the portfolio allocation list

#### Scenario: Primary action is inverse neutral

- **WHEN** the Analyze button is rendered in either theme
- **THEN** its computed background color equals `--foreground` and its text color equals `--background`

#### Scenario: Active navigation item marked by a line

- **WHEN** the user is on the home route at 1440×900
- **THEN** the "首頁" rail item's text color equals `--foreground`, its background has an RGB channel spread under 40, and it shows a 1px line whose color equals `--primary`

#### Scenario: Legacy button variant rejected by the type checker

- **WHEN** a source file renders `<Button variant="settings-primary">`
- **THEN** `npm run build` fails with a type error naming that file


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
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
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - docs/web-design-system.md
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
-->

---
### Requirement: Night desk typography

The web workbench SHALL set text in Public Sans. The figures of the shell market clock and every numeric figure on every route of the workbench (prices, changes, open/high/low/close, volume, chart ticks and tooltip values, scores, confidences, key level values and distances, counts, dates and times, durations, quantities, money values, profit and loss, percentages, weights, ranks, and summary values) SHALL be set in IBM Plex Mono with `font-variant-numeric: tabular-nums` and SHALL carry the `data-figure` attribute, and the `font-mono` utility SHALL itself emit `tabular-nums`. Both Latin families SHALL be bundled with the application from local font files, and rendering a view SHALL NOT request any font from `fonts.googleapis.com` or `fonts.gstatic.com`. Traditional Chinese text SHALL fall back to system faces in the order PingFang TC, Microsoft JhengHei, Noto Sans TC, and the generic `sans-serif`, and the application SHALL NOT bundle a CJK font file. Body text SHALL be at least 13px (the current body size is 14px), and no visible text on any route SHALL be smaller than 11px.

#### Scenario: Figures use the mono face

- **WHEN** the report quote header shows the price `167.99`
- **THEN** the price element's computed `font-family` starts with `"IBM Plex Mono"` and its `font-variant-numeric` includes `tabular-nums`

#### Scenario: Research page figures use the mono face

- **WHEN** `/portfolio` shows a holding with market value 12,345.60 and `/decision-signals` shows a signal with confidence 64.5%
- **THEN** both figure elements carry `data-figure`, their computed `font-family` starts with `"IBM Plex Mono"`, their `font-variant-numeric` includes `tabular-nums`, and no text element on either route has a computed font size under 11px

#### Scenario: No external font requests

- **WHEN** the home view is loaded with network logging enabled
- **THEN** no request goes to `fonts.googleapis.com` or `fonts.gstatic.com`, and `document.fonts.check('13px "Public Sans"')` returns true after load

#### Scenario: CJK fallback order

- **WHEN** the computed `font-family` of the body text is read
- **THEN** it lists `Public Sans`, then `PingFang TC`, `Microsoft JhengHei`, `Noto Sans TC`, and ends with `sans-serif`


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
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
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - docs/web-design-system.md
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
-->

---
### Requirement: Minimum readable text size

No visible text in the web workbench SHALL render smaller than 11px in either theme. The Tailwind configuration SHALL NOT define a font size below 11px, application sources SHALL NOT use arbitrary font size utilities below 11px, and `index.css` SHALL NOT set a `font-size` below 11px.

#### Scenario: No text below 11px

- **WHEN** any route of the workbench is rendered at 1440×900 and 390×844 in the night and day themes
- **THEN** every element with visible text has a computed `font-size` of at least 11px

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
### Requirement: Signed and missing figures

Every negative figure shown on any route SHALL use the minus sign U+2212 (`−`) and every positive change SHALL carry `+`, produced by `formatSignedNumber` in `apps/dsa-web/src/utils/signedNumber.ts` or by a formatter built on it; a value that rounds to zero at its display precision SHALL show no sign. A change figure (price change, change percent, drawdown, profit and loss) SHALL take its color from `signedToneClass`: `--market-up` above zero, `--market-down` below zero, `--muted-text` at zero or when missing. Drawdown, which the risk API reports as a non-negative loss, SHALL be shown in the loss direction: it is negated before formatting and coloring, so a drawdown above zero reads with U+2212 in `--market-down`. A missing or not-applicable figure SHALL be shown as a single em dash `—` in `--muted-text` at the size of the surrounding label, never as `--` or `-`. Application source under `apps/dsa-web/src` outside tests SHALL NOT contain the string literal `'--'`, `"--"`, `'-'`, or `"-"` used as a display value.

#### Scenario: Portfolio drawdown is signed and colored

- **WHEN** `/portfolio` shows a current drawdown of 0.40 percent (the API reports drawdown as a non-negative loss)
- **THEN** the figure text is `−0.40%` with U+2212, its color equals `--market-down`, and it carries `data-figure`

#### Scenario: Missing weight shows an em dash

- **WHEN** `/portfolio` has no concentration data
- **THEN** the Top1 weight figure reads `—` in `--muted-text`

##### Example: Signed formatting

| Value | Decimals | Text | Tone class |
| ----- | -------- | ---- | ---------- |
| -0.4 | 2 | −0.40 | text-market-down |
| 1.234 | 2 | +1.23 | text-market-up |
| -0.004 | 2 | 0.00 | text-muted-text |
| null | 2 | — | text-muted-text |


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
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
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - docs/web-design-system.md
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
-->

---
### Requirement: Status badges stay readable on hovered rows

The shared `Badge` component SHALL draw no background fill in any variant. The `success`, `warning`, and `danger` variants SHALL use the status token as text color with a 1px border of the same token at 40% opacity; the `default`, `info`, and `history` variants SHALL use `--secondary-text` text with a 1px `--input` border. Badge corners SHALL be 2px. In both themes, the text color of every variant SHALL have a contrast ratio of at least 4.5:1 against `--card` and against `--hover`, so a badge stays readable on a hovered or selected row.

#### Scenario: Danger badge on a hovered day row

- **WHEN** the token test computes the contrast of the day `--destructive` against the day `--hover`
- **THEN** the ratio is at least 4.5:1

##### Example: Measured contrast of badge text (interaction-feedback token values)

| Theme | Variant | Against `--hover` | Against `--card` |
| ----- | ------- | ----------------- | ---------------- |
| day | success | 4.77 | 6.37 |
| day | warning | 4.73 | 6.31 |
| day | danger | 4.78 | 6.37 |
| night | success | 5.36 | 7.06 |
| night | warning | 6.36 | 8.38 |
| night | danger | 4.61 | 6.08 |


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
### Requirement: Legacy tokens, classes, and components removed

Every custom property declared in `apps/dsa-web/src/index.css` SHALL be referenced at least once, either through `var(<name>)` in `index.css` or by name in a `.ts` or `.tsx` file under `apps/dsa-web/src` or in `apps/dsa-web/tailwind.config.js`. Every class selector in `index.css` SHALL be used as a class name in a `.ts` or `.tsx` file under `apps/dsa-web/src`; a class whose name starts with a template-literal prefix found in source (for example `chat-progress-dot-${state}`) counts as used. Every key in the `zh` table of `apps/dsa-web/src/i18n/uiText.ts` SHALL be referenced from application source as a quoted literal or through a template-literal prefix. The names `--settings-`, `--chat-avatar-`, `--shell-sidebar-border`, `--nav-indicator-`, `--surface-1`, `--surface-2`, `--surface-3`, `--overlay-hover`, `--overlay-selected`, `shadow-soft-card`, `glass-card`, `glass-panel`, `terminal-card-hover`, `home-accent-`, and `dashboard-card` SHALL NOT appear in application source or `index.css`. The components `PageHeader`, `StatCard`, `Toolbar`, `Collapsible`, `ParticleBackground`, and `ReportStrategy` SHALL NOT exist. The governance test SHALL report each unused token, class, and key by name.

#### Scenario: Unused token reported

- **WHEN** the census helper is given an `index.css` that declares `--chat-avatar-ai-bg` and no file references it
- **THEN** it returns `--chat-avatar-ai-bg`

#### Scenario: Template-literal class counts as used

- **WHEN** the census helper is given `index.css` with `.chat-progress-dot-running` and a source file containing `` `chat-progress-dot-${state}` ``
- **THEN** it does not report `chat-progress-dot-running`


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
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
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - docs/web-design-system.md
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
-->

---
### Requirement: App-wide night desk governance guard

`apps/dsa-web/tests/ui_governance.test.ts` SHALL check every `.ts` and `.tsx` file under `apps/dsa-web/src` outside tests, with no per-page path list, and SHALL fail with `file:line match` for each of the following:

- a `bg-primary` utility (including `bg-primary/N` and `bg-primary-subtle`) that is not prefixed by `after:` or `before:`, except in `components/common/AllocationBarList.tsx`;
- `accent-primary`, `ring-primary`, or a `border-primary/N` tint;
- `rounded-xl`, `rounded-2xl`, `rounded-3xl`, or `rounded-[…]` other than `rounded-[var(--radius)]` and `rounded-[2px]`;
- `glass-card` or `glass-panel`;
- a resting shadow utility (`shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`, `shadow-card`, `shadow-soft-card`, or `shadow-[…]` other than `shadow-[inset…]`), except in the floating component files `components/common/Drawer.tsx`, `components/common/ConfirmDialog.tsx`, `components/common/Tooltip.tsx`, `components/StockAutocomplete/SuggestionsList.tsx`, `components/layout/MobileTabBar.tsx`, `components/theme/ThemeToggle.tsx`, `components/i18n/UiLanguageToggle.tsx`, `components/layout/DesktopUpdateIndicator.tsx`, `components/market-review/MarketReviewRegionSelector.tsx`, `components/settings/SettingsAlert.tsx`, and `components/settings/SettingsHelpButton.tsx`; a bare `shadow`, a `[box-shadow:…]` arbitrary property, and an inline `boxShadow` style count as resting shadows, and an arbitrary shadow is allowed only when every layer is `inset`;
- `text-xxs`, `text-[Npx]` with N below 11, or `text-[Nrem]` below 0.6875rem;
- an `<EmptyState` opening tag (including multi-line tags) that passes `variant` or `icon`;
- a `title=` attribute on any lowercase (intrinsic) JSX element, including when the tag spans several lines;
- a `'--'`, `"--"`, `'-'`, or `"-"` string literal used as a display value (a dash passed to a string operation such as `replace(x, '-')` or `split('-')` is not a display value);
- a removed legacy name (`--settings-`, `--chat-avatar-`, `--shell-sidebar-border`, `--nav-indicator-`, `--surface-1/2/3`, `--overlay-hover`, `--overlay-selected`, `shadow-soft-card`, `glass-card`, `glass-panel`, `terminal-card-hover`, `home-accent-`, `dashboard-card`);
- a `bg-`, `text-`, or `border-` color class whose color is defined neither in the Tailwind theme, the default palette, nor `index.css`.

The guard SHALL also fail when `index.css` sets a `font-size` below 11px, when an `index.css` rule outside the `:root` and `.dark` token blocks sets a background or border to `--primary-subtle` or to `--primary` at a partial opacity, when an `index.css` rule that is not an interaction state (`:hover`, `:focus`, `:focus-visible`, `:focus-within`, `:active`) and does not style a floating element (a selector naming a tooltip, popover, menu, dropdown, dialog, drawer, suggestion list, or toast) sets a `box-shadow` other than `none` or an `inset` line, when a `:hover` rule sets a `transform` or a selection-hue border, and when `index.css` or application source contains one of the removed legacy names. The `::selection` rule (text selection highlight, not an element background) is exempt from the tint rule. The guard SHALL NOT carry a list of known violations.

#### Scenario: Violation on a page that had no guard before

- **WHEN** the guard helper is given `components/run-flow/RunFlowGraph.tsx` containing `className="px-3 py-2 shadow-soft-card"` on line 4
- **THEN** it returns `components/run-flow/RunFlowGraph.tsx:4 shadow-soft-card`

#### Scenario: Allowed forms pass

- **WHEN** the guard helper is given `pages/HomePage.tsx` containing `className="after:bg-primary rounded-[var(--radius)]"`, and `components/common/Drawer.tsx` containing `shadow-2xl`
- **THEN** it returns no violation

##### Example: Guard decisions

| File | Source | Reported |
| ---- | ------ | -------- |
| `components/run-flow/RunFlowEventList.tsx` | `bg-primary` | yes |
| `components/common/AllocationBarList.tsx` | `bg-primary` | no |
| `pages/SettingsPage.tsx` | `before:bg-primary` | no |
| `components/theme/ThemeToggle.tsx` | `bg-primary-subtle` | yes |
| `components/history/StockHistoryTrendDrawer.tsx` | `<p className="truncate" title={title}>` | yes |
| `components/report/KLineChart.tsx` | `rounded-[2px]` | no |
| `components/common/Loading.tsx` | `shadow-soft-card` | yes |
| `components/common/Tooltip.tsx` | `shadow-[0_8px_24px_rgba(0,0,0,0.2)]` | no |
| `pages/PortfolioPage.tsx` | `: '--'` | yes |
| `pages/AlertsPage.tsx` | `<EmptyState variant="desk"` | yes |

<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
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
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/utils/decisionSignalLabels.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - docs/web-design-system.md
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
-->

---
### Requirement: Hover and pressed surface steps

Both the `:root` (day) and `.dark` (night) blocks of `apps/dsa-web/src/index.css` SHALL define `--hover` and a new `--pressed` token as neutral HSL triplets (saturation at most 8%). `--hover` SHALL differ from `--popover` and from `--elevated` in each theme. Computed with the WCAG 2.x relative luminance formula, the contrast ratio between `--hover` and each of `--card`, `--background`, and `--popover` SHALL be at least 1.2 in each theme; between `--hover` and `--elevated` it SHALL be at least 1.1; and between `--pressed` and `--hover` it SHALL be at least 1.1. The `--pressed` step SHALL lie on the far side of `--hover` from `--card` (lighter than `--hover` at night, darker than `--hover` by day), so pressing reads as a deeper version of hovering. `apps/dsa-web/tests/theme-palette-tokens.test.ts` SHALL assert these thresholds and SHALL fail when any of them is broken.

#### Scenario: Night hover is visible on every surface

- **WHEN** the token test computes the night `--hover` against `--card`, `--background`, and `--popover`
- **THEN** each ratio is at least 1.2

#### Scenario: Equal hover and popover fails

- **WHEN** a contributor sets the night `--popover` to the same triplet as the night `--hover`
- **THEN** the token test fails and names `--hover` and `--popover`

##### Example: Interaction token values and steps

| Theme | `--hover` | `--pressed` | `--popover` | `--elevated` | hover / card | hover / background | hover / popover | pressed / hover |
| ----- | --------- | ----------- | ----------- | ------------ | ------------ | ------------------ | --------------- | --------------- |
| night | `240 4% 17%` | `240 4% 21%` | `240 4% 10%` | `240 4% 13%` | 1.32 | 1.26 | 1.23 | 1.15 |
| day | `240 6% 88%` | `240 6% 84%` | `0 0% 100%` | `0 0% 100%` | 1.33 | 1.22 | 1.33 | 1.11 |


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
### Requirement: Pointer cursor on every interactive control

The base layer of `apps/dsa-web/src/index.css` SHALL set `cursor: pointer` on enabled `button`, `[role="button"]`, `[role="tab"]`, `[role="menuitem"]`, `[role="menuitemradio"]`, `[role="option"]`, `[role="switch"]`, `summary`, `select`, `a[href]`, and `label` elements that contain a checkbox or radio input, and SHALL set `cursor: not-allowed` on the same elements when they are `:disabled` or `[aria-disabled="true"]`. The plot area of the report K-line chart SHALL use `cursor: crosshair`. No component SHALL override these with `cursor: default` or `cursor: auto` on an enabled control.

#### Scenario: Every enabled control shows a pointer

- **WHEN** the measurement script `.claude/reviews/ux-test/20261119/raw/audit.js` runs on each workbench route at 1440×900 in both themes
- **THEN** every enabled element it reports that is not a text field (`input` of a text-like type or `textarea`) has `cursor` equal to `pointer`, except the K-line plot area whose cursor is `crosshair`

#### Scenario: Disabled control shows not-allowed

- **WHEN** the 分析 button on the home route is disabled because the stock code field is empty
- **THEN** its computed `cursor` is `not-allowed`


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
### Requirement: Shared controls give hover, pressed, and focus feedback

Every variant of the shared `Button` component (`primary`, `secondary`, `outline`, `ghost`, `danger`, `danger-subtle`) and the shell top-bar slot button class (`SHELL_SLOT_BUTTON_CLASS`) SHALL change its appearance on hover, on press, and on keyboard focus, using only background, border, and text color, the 2px focus outline, and opacity: neutral variants SHALL show a `--hover` background on hover and a `--pressed` background with a `--foreground` border at 40% opacity while pressed; `primary` and `danger` SHALL step their fill on hover and step it further while pressed. Pressed styles SHALL use the `:active` pseudo-class without a hover media query, so they also appear on touch screens where hover never applies. Keyboard focus on these controls SHALL use the global 2px `--ring` outline; `SHELL_SLOT_BUTTON_CLASS` SHALL NOT replace it with a 1px ring. Text links SHALL underline on hover and keep their color, instead of changing to a lower-contrast color. Hover and pressed states SHALL NOT use `transform`, `box-shadow` other than an `inset` 1px line, `backdrop-filter`, or a `--primary` fill.

#### Scenario: Pressing an outline button on a phone

- **WHEN** the 加入自選 outline button is pressed at 390×844 with touch emulation in the night theme
- **THEN** while pressed its computed background equals `--pressed`, and its computed `transform` is `none`

#### Scenario: Shell slot focus uses the global outline

- **WHEN** the 介面語言 top-bar button receives keyboard focus
- **THEN** its computed outline is 2px solid `--ring` and its computed `box-shadow` is `none`

#### Scenario: Screening refresh link on hover

- **WHEN** the pointer hovers the 重新整理 text link on `/screening`
- **THEN** its computed `text-decoration-line` is `underline` and its color is unchanged from rest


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
### Requirement: Hover is distinct from selection

Selectable items — list rows that drive a detail view (the home history, stock bar, and watchlist rows), the settings category list at 1024px and above, the screening hotspot rows, selected tool-table rows, and toggle buttons that carry `aria-pressed` (for example the backtest 強制重跑 and 1 日驗證 toggles) — SHALL mark selection with a `--hover` background plus a 1px `--primary` line on one edge, and SHALL mark hover on an unselected item with a 1px `--input` outline (an `inset` 1px line or a border-color change) while the background stays at its rest color. Hovering a selected item SHALL NOT change its appearance. An unselected hovered item and a selected item SHALL therefore never share the same background color.

#### Scenario: Hovered history row differs from the selected row

- **WHEN** the history list shows PLTR selected and the pointer hovers the unselected AAPL row in either theme
- **THEN** the AAPL row's background equals `--card` and it shows a 1px `--input` outline, and the PLTR row's background equals `--hover` with a 1px `--primary` left edge

#### Scenario: Pressed backtest toggle

- **WHEN** the backtest 強制重跑 toggle has `aria-pressed="true"` and the 1 日驗證 toggle is unpressed and hovered
- **THEN** the pressed toggle's background equals `--hover` and the hovered toggle's background does not equal `--hover`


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
### Requirement: Underline tabs share one interaction style

Every underline tab group — the report tabs, the home 歷史／自選／今日 switch, the `/usage` period switch, the K-line range switch, and the settings category tabs below 1024px — SHALL render through the shared `UnderlineTabs` component in `apps/dsa-web/src/components/common/UnderlineTabs.tsx`. An unselected tab SHALL use `--secondary-text`; on hover its text SHALL become `--foreground` and a 1px `--input` underline SHALL appear; while pressed it SHALL show a `--pressed` background; the selected tab SHALL use `--foreground` text and a 1px `--primary` underline. Tabs SHALL be ARIA tabs (`role="tablist"`, `role="tab"`, `aria-selected`) or, when they filter rather than switch panels, buttons with `aria-pressed`; arrow keys SHALL move between tabs. Below 768px every tab SHALL be at least 44px tall and 44px wide.

#### Scenario: Hovering an unselected report tab

- **WHEN** the pointer hovers the unselected 新聞 report tab
- **THEN** its text color equals `--foreground` and its bottom edge shows a 1px `--input` line, while the selected tab keeps its 1px `--primary` line

#### Scenario: Report tab width on a phone

- **WHEN** the report tabs render at 390×844
- **THEN** every tab's bounding box is at least 44px wide and 44px tall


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
### Requirement: Disabled controls show why

A `Button` that is disabled for a reason the user can fix SHALL receive that reason through a `disabledReason` prop; the button SHALL then render the reason as visible 12px `--muted-text` text next to or below the button, SHALL reference it with `aria-describedby`, and SHALL keep the `disabled` attribute. Disabled buttons SHALL NOT use `pointer-events: none`, so the `not-allowed` cursor shows. Disabled controls SHALL stay legible: their label contrast against the surface SHALL be at least 3:1. The reason text SHALL come from `uiText` keys. This applies at least to: the home 分析 button, the `/portfolio` 提交交易, 提交資金流水, 提交公司行動, 解析檔案, and 提交匯入 buttons, the `/decision-signals` 查詢時間線 and 檢視股票 buttons, and the `/settings` 儲存 AI 設定 button.

#### Scenario: Empty stock code on home

- **WHEN** the home stock code field is empty
- **THEN** the 分析 button is disabled, its `aria-describedby` points to visible text that says a stock code is required, and its computed `pointer-events` is not `none`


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
### Requirement: Pending controls keep their width

While a `Button` is loading (`isLoading`), it SHALL keep the width it had at rest, or the width of its loading label if that is wider, for the whole pending period: the rest label and the loading label SHALL occupy the same grid cell so the wider one sets the width. The loading label SHALL name the action in progress (for example 加入中… for 加入自選, 送出中… for 分析) instead of the generic 處理中..., through `loadingText` and `uiText` keys. The button SHALL set `aria-busy="true"` while loading.

#### Scenario: Add to watchlist does not shift the price block

- **WHEN** 加入自選 is activated on the report header and the request is pending
- **THEN** the button's width equals its width at rest within 0.5px, the label reads 加入中…, and the price block next to it does not move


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
### Requirement: Touch targets at phone widths

Below 768px, every `Button` size, the shell top-bar slot buttons, drawer close buttons, underline tabs, and checkbox labels in the `/portfolio` and `/settings` lists SHALL present a hit area at least 44px tall and 44px wide; a checkbox whose box is smaller SHALL extend its hit area through its label or padding without changing the visible box size.

#### Scenario: Phone hit areas on home and the More drawer

- **WHEN** the home route and the 更多 drawer render at 390×844
- **THEN** the 加入自選 and 分享 buttons, every report tab, and the drawer close button each have a bounding box at least 44px tall and 44px wide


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
### Requirement: Interaction feedback governance guard

`apps/dsa-web/tests/ui_governance.test.ts` SHALL fail when: the base layer of `index.css` lacks the pointer cursor rule or the `not-allowed` rule of the pointer-cursor requirement; any `Button` variant style or `SHELL_SLOT_BUTTON_CLASS` lacks an `active:` background or border utility; any application source file under `apps/dsa-web/src` combines a `disabled:` variant with `pointer-events-none` on a button; any application source sets `cursor-default` or `cursor-auto` on an element with an `onClick` handler; an `index.css` rule for a selectable-item class (one whose name contains `item`, `row`, or `category` and that has a `-selected` or `[aria-pressed="true"]` sibling rule) sets the same background on `:hover` as on its selected rule; or a `role="tab"` element is rendered outside `UnderlineTabs`. The guard SHALL report each violation with its file and line, and SHALL NOT carry a list of known violations.

#### Scenario: A button that blocks its cursor

- **WHEN** a component adds a button with the classes `disabled:pointer-events-none disabled:opacity-50`
- **THEN** the governance test fails and names that file and line

#### Scenario: Hover painted like selection

- **WHEN** `index.css` sets `.home-history-item:hover { background: hsl(var(--hover)); }` while `.home-history-item-selected` also uses `--hover`
- **THEN** the governance test fails and names the `:hover` rule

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
### Requirement: No emoji or icon tiles in application source

Application source under `apps/dsa-web/src` (every `.ts` and `.tsx` file except files under `__tests__` and `*.test.*`, including `*.generated.ts`, plus `index.css`) SHALL contain no literal emoji: no character matched by the renderer's `EMOJI_PATTERN` (`\p{Extended_Pictographic}` and the Dingbats block U+2700–U+27BF, for example ✅ ❌ ⚠ ✕ ✓, and regional-indicator flags), excluding text symbols such as © ® ™, the arrows block, circled digits and U+2794–U+27BF. Code that must recognize such characters in backend or LLM text SHALL write them as `\u{…}` escapes and SHALL keep them in `apps/dsa-web/src/utils/reportMarks.ts`; an emoji escape (`\u{1F…}`, `\u{26…}`, `\u{27…}`, or a U+D83C–U+D83E surrogate) anywhere else is a violation. UI text sources (`src/i18n/uiText.ts`, `src/locales/*.ts`) are covered by the same rule. Application source SHALL also contain no icon tile: an element whose class list (all string literals of one `className={…}` or `cn(…)` expression, across lines) combines a fixed square size (`h-N w-N` with equal N including arbitrary values, or `size-N`), centered content (`items-center` and `justify-center`, or `place-items-center`), and an unprefixed translucent status or selection background (`bg-success/N`, `bg-warning/N`, `bg-danger/N`, `bg-destructive/N`, `bg-primary/N`, `bg-market-up/N`, `bg-market-down/N`, with numeric or arbitrary opacity, or an arbitrary `bg-[…--success…/…]` value). Interaction-state prefixes such as `hover:` and `active:` are outside this rule. `apps/dsa-web/tests/ui_governance.test.ts` SHALL enforce both rules app-wide with no allow-list, reporting each violation with its file path, line number, and the offending text, and SHALL include a deliberate-violation unit case for each rule.

#### Scenario: Emoji literal in a component

- **WHEN** a component under `src/components` contains the JSX text `✅ 通過`
- **THEN** the governance test fails and names that file, its line, and the character ✅

#### Scenario: Escaped matcher is allowed

- **WHEN** `src/utils/reportMarks.ts` declares the pass emoji as `'\u{2705}'`
- **THEN** the governance test passes

#### Scenario: Icon tile

- **WHEN** a component renders `<div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-success/10">` around an icon
- **THEN** the governance test fails and names that file and line as an icon tile

#### Scenario: Hover tint on a close button

- **WHEN** a button's class list is `flex h-7 w-7 items-center justify-center hover:bg-warning/15`
- **THEN** the icon tile rule does not report it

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
  - tests/test_notification_output_unchanged.py
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->