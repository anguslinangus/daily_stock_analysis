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
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - apps/dsa-web/src/components/settings/SettingsAlert.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - apps/dsa-web/src/utils/decisionSignalTimeline.ts
  - apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx
  - apps/dsa-web/src/components/theme/ThemeToggle.tsx
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
  - apps/dsa-web/src/components/common/ParticleBackground.tsx
  - apps/dsa-web/src/components/common/Card.tsx
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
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
  - apps/dsa-web/src/components/common/StatCard.tsx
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
  - apps/dsa-web/src/components/common/ScoreGauge.tsx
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
  - apps/dsa-web/src/components/common/__tests__/ScoreGauge.test.tsx
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/decisionSignalTimeline.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
-->

---
### Requirement: WCAG AA contrast for theme tokens

In each theme, foreground, secondary, and muted text tokens SHALL have a contrast ratio of at least 4.5:1 against `--background`, `--card`, and `--hover`. `--primary-foreground` SHALL have at least 4.5:1 against `--primary`, `--primary-hover`, and `--primary-active`. `--primary-text` SHALL have at least 4.5:1 against `--card` and `--primary-subtle`. `--background` SHALL have at least 4.5:1 against `--foreground`, because the inverse primary button draws background-colored text on a foreground-colored fill. `--success`, `--warning`, `--destructive`, `--market-up`, and `--market-down` SHALL each have at least 4.5:1 against `--card` and `--background`. `--input` (form control boundaries) SHALL have at least 3:1 against `--card` and `--background`. The token test SHALL compute these ratios from the HSL values in `apps/dsa-web/src/index.css` using the WCAG 2.x relative luminance formula.

#### Scenario: Muted text passes in night theme

- **WHEN** the token test computes `--muted-text` against `--hover` in the night theme
- **THEN** the ratio is at least 4.5:1

##### Example: Selected computed ratios

| Pair | Night | Day |
| ---- | ----- | --- |
| `--foreground` / `--card` | 17.27 | 18.89 |
| `--muted-text` / `--hover` | 4.88 | 4.83 |
| `--primary-foreground` / `--primary-active` | 4.62 | 7.25 |
| `--market-up` (green) / `--card` | 7.06 | 5.67 |
| `--market-down` (red) / `--card` | 5.35 | 5.55 |
| `--input` / `--background` | 3.72 | 3.29 |
| `--ring` / `--background` | 4.95 | 4.74 |

#### Scenario: A token edit that breaks contrast fails the test

- **WHEN** a contributor changes the day `--input` to `240 3% 70%`
- **THEN** the token test fails because the ratio against `--background` drops below 3:1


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

| Theme | `--market-up` (green) | `--market-down` (red) | up / card | down / card |
| ----- | --------------------- | --------------------- | --------- | ----------- |
| night | `153 48% 47%` | `350 73% 62%` | 7.06 | 5.35 |
| day   | `152 71% 27%` | `352 64% 47%` | 5.67 | 5.55 |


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
### Requirement: No glow or decorative gradients

Rendered views SHALL NOT use glow effects: no box-shadow, drop-shadow, or blurred element whose color has an RGB channel spread of 40 or more. Rendered views SHALL NOT use gradients on backgrounds, buttons, cards, borders, or text. Rendered views SHALL NOT use translucent blurred surfaces: no element SHALL have a computed `backdrop-filter` other than `none`, and the application source under `apps/dsa-web/src` SHALL NOT contain `backdrop-blur` or `backdrop-filter`. Cards and panels at rest SHALL NOT cast a shadow; they SHALL be separated from the page by one lightness step and a 1px `--border` edge. Shadows SHALL be limited to floating elements (menus, popovers, tooltips, dialogs, drawers, the mobile tab bar sheet) and SHALL use black with low opacity. The application source under `apps/dsa-web/src`, excluding test files and the `:root` and `.dark` token blocks of `index.css`, SHALL NOT contain the legacy names or literals `cyan`, `purple`, `violet`, `fuchsia`, `indigo`, `glow`, `bg-gradient`, `primary-gradient`, `drop-shadow-[`, `rgba(0, 212, 255`, `#00d4ff`, `#a855f7`, `hsl(247 84%`, `hsl(190 100%`, or `hsl(193 100%`, nor quoted hex color literals; `apps/dsa-web/tests/ui_governance.test.ts` SHALL enforce this together with the `backdrop-blur` and `backdrop-filter` ban.

#### Scenario: Settings view has no gradient, glow, or blur

- **WHEN** the settings view is rendered in either theme
- **THEN** no element's computed `background-image` contains `gradient`, no element's computed `box-shadow` contains a color with an RGB channel spread of 40 or more, and no element's computed `backdrop-filter` is other than `none`

#### Scenario: Reintroducing a glow class fails governance

- **WHEN** a source file under `apps/dsa-web/src` adds the class `shadow-glow-cyan`
- **THEN** the governance test fails and names that file

#### Scenario: Reintroducing a blur class fails governance

- **WHEN** a source file under `apps/dsa-web/src` adds the class `backdrop-blur-sm`
- **THEN** the governance test fails and names that file and line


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

The selection hue (`--primary`) SHALL be used only for: the 1px line that marks the current navigation item, tab, range, or selected row; the focus indicator; text links; and the main data series of a chart. Within the application shell (icon rail, top bar, bottom tab bar and its 更多 sheet), the shared controls in `apps/dsa-web/src/components/common`, and the default state of the `/backtest` and `/settings` views, no rendered element SHALL have a computed background color equal to `--primary` while at rest. On the home route `/` and on the routes `/chat`, `/decision-signals`, and `/portfolio`, in every state (including no data, loaded data, a selected row, the 歷史趨勢 view of home, and every open drawer, popover, and dialog), no rendered element SHALL have a computed background color equal to `--primary` or `--primary-subtle`, or equal to `--primary` at any partial opacity, except the largest bar of the portfolio allocation list, which is that chart's main data series. A selection line SHALL be drawn either as a 1px border or as a 1px `::after` or `::before` pseudo-element whose background is `--primary`; such a line is not a background fill of the element. Page-content accent chips, `bg-primary-subtle` and `bg-primary/N` tints, tab pills, and full-border selected cards inside the remaining pages (選股, 回測, 設定, 告警, 資料中心, 用量, 登入, 404) are out of this change's scope and SHALL be migrated by the change `night-desk-pages-tools`. The primary action of a view SHALL be an inverse neutral button whose background is `--foreground` and whose text is `--background`. Secondary and outline buttons SHALL use neutral tokens with a `--input` border; ghost buttons SHALL have no visible border at rest and SHALL show a `--input` border on hover. The active navigation item SHALL use `--foreground` text, and its only accent SHALL be a 1px `--primary` line on the edge of the item.

#### Scenario: No accent fills on the home view

- **WHEN** the home view is rendered at 1440×900 in the night theme and in the day theme, once with no report, once with a stock report selected and the 分析選項 popover open, and once with the 歷史趨勢 view open and a record selected
- **THEN** zero elements have a computed background color equal to the resolved `--primary` or `--primary-subtle` color or to `--primary` at a partial opacity

#### Scenario: No accent fills on the research pages

- **WHEN** `/chat` (with a session open, strategies selected, and a reply pending), `/decision-signals` (with a row selected and its detail drawer open), and `/portfolio` (with holdings and concentration data) are rendered at 1440×900 and 390×844 in both themes
- **THEN** zero elements have a computed background color equal to `--primary`, `--primary-subtle`, or `--primary` at a partial opacity, apart from the largest bar of the portfolio allocation list

#### Scenario: Primary action is inverse neutral

- **WHEN** the Analyze button is rendered in either theme
- **THEN** its computed background color equals `--foreground` and its text color equals `--background`

#### Scenario: Active navigation item marked by a line

- **WHEN** the user is on the home route at 1440×900
- **THEN** the "首頁" rail item's text color equals `--foreground`, its background has an RGB channel spread under 40, and it shows a 1px line whose color equals `--primary`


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
### Requirement: Night desk typography

The web workbench SHALL set text in Public Sans. The figures of the shell market clock, every numeric figure on the home route (prices, changes, open/high/low/close, volume, chart ticks and tooltip values, scores, key level values and distances, counts, history times, scores, and change percents), and every numeric figure on the routes `/chat`, `/decision-signals`, and `/portfolio` (session counts and dates, tool durations, signal scores, confidences, prices and times, holdings quantities, prices, values, profit and loss, percentages, summary values, allocation weights, and chart ticks and tooltip values) SHALL be set in IBM Plex Mono with `font-variant-numeric: tabular-nums` and SHALL carry the `data-figure` attribute, and the `font-mono` utility SHALL itself emit `tabular-nums`; the sweep of numeric figures on the remaining pages belongs to the change `night-desk-pages-tools`. Both Latin families SHALL be bundled with the application from local font files, and rendering a view SHALL NOT request any font from `fonts.googleapis.com` or `fonts.gstatic.com`. Traditional Chinese text SHALL fall back to system faces in the order PingFang TC, Microsoft JhengHei, Noto Sans TC, and the generic `sans-serif`, and the application SHALL NOT bundle a CJK font file. Body text SHALL be at least 13px (the current body size is 14px). The 11px floor for supporting labels SHALL apply to the shell, the home route, and the routes `/chat`, `/decision-signals`, and `/portfolio`, and to the remaining pages in the change `night-desk-pages-tools`.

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