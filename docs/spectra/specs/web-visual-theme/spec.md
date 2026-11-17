# web-visual-theme Specification

## Purpose

Defines the visual theme contract of the DSA web workbench: a neutral gray surface system with exactly one brand hue, a uniform visible focus indicator, finance and status colors that stay distinct and readable, and no decorative glow or gradient effects, in both the dark and light themes.

## Requirements

### Requirement: Neutral surfaces with a single brand hue

The web workbench SHALL render its page background, cards, popovers, hover states, borders, and text in neutral grays whose HSL saturation is at most 8%, in both the dark theme (`<html class="dark">`) and the light theme. The theme SHALL define exactly one brand hue, exposed as the tokens `--primary`, `--primary-foreground`, `--primary-hover`, `--primary-active`, `--primary-text`, `--primary-subtle`, and `--ring` in both the `:root` and `.dark` blocks of `apps/dsa-web/src/index.css`. The brand hue SHALL NOT fall within 175–200 degrees (cyan) or 250–300 degrees (violet and purple). No rendered element on the home, report, chat, or settings views SHALL have a computed text, background, border, outline, fill, stroke, box-shadow, or background-image color whose hue falls within 175–200 or 250–300 degrees while its RGB channel spread (max minus min) is 40 or more.

#### Scenario: Dark home view has no cyan or purple

- **WHEN** the home view with a stock report is rendered at 1440×900 in the dark theme
- **THEN** a scan of every element's computed colors finds zero colors in the 175–200 or 250–300 degree hue ranges with a channel spread of 40 or more

#### Scenario: Brand tokens exist in both themes

- **WHEN** the token test parses the `:root` and `.dark` blocks of `apps/dsa-web/src/index.css`
- **THEN** both blocks define all seven brand tokens and the `--primary` hue is outside 175–200 and 250–300 degrees

##### Example: Recommended brand values

| Theme | `--primary` | `--primary-foreground` | `--ring` |
| ----- | ----------- | ---------------------- | -------- |
| dark  | `220 85% 64%` | `220 6% 7%` | `220 85% 64%` |
| light | `222 72% 47%` | `0 0% 100%` | `222 72% 47%` |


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
### Requirement: Brand color limited to actions, selection, focus, and primary data

The brand color SHALL be used only for the primary action button of a view, the focus indicator, text links, the indicator of the currently selected tab or option, the main data series of a chart or gauge, and the product mark. Secondary, outline, ghost, and per-feature action buttons SHALL use neutral tokens. The active navigation item SHALL use a neutral surface with foreground text, and its icon SHALL be the only part of the item rendered in the brand color. On the home view at 1440×900 in the dark theme, at most two elements SHALL have a computed background color equal to `--primary`.

#### Scenario: Navigation active item is neutral

- **WHEN** the user is on the home route
- **THEN** the "首頁" navigation item's computed background color has an RGB channel spread under 40 and its text color equals the foreground token

#### Scenario: Primary fill count on home

- **WHEN** the home view is rendered at 1440×900 in the dark theme
- **THEN** no more than two elements (the Analyze button and the product mark) have a computed background color equal to `--primary`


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

In each theme, foreground, secondary, and muted text tokens SHALL have a contrast ratio of at least 4.5:1 against `--background`, `--card`, and `--hover`. `--primary-foreground` SHALL have at least 4.5:1 against `--primary`, `--primary-hover`, and `--primary-active`. `--primary-text` SHALL have at least 4.5:1 against `--card` and `--primary-subtle`. `--success`, `--warning`, `--destructive`, `--market-up`, and `--market-down` SHALL each have at least 4.5:1 against `--card` and `--background`. `--input` (form control boundaries) SHALL have at least 3:1 against `--card` and `--background`. The token test SHALL compute these ratios from the HSL values in `apps/dsa-web/src/index.css` using the WCAG 2.x relative luminance formula.

#### Scenario: Muted text passes in dark theme

- **WHEN** the token test computes `--muted-text` against `--card` in the dark theme
- **THEN** the ratio is at least 4.5:1

##### Example: Selected computed ratios

| Pair | Dark | Light |
| ---- | ---- | ----- |
| `--muted-text` / `--card` | 6.05 | 5.51 |
| `--primary-foreground` / `--primary` | 5.60 | 6.42 |
| `--market-up` (green) / `--card` | 7.31 | 5.76 |
| `--market-down` (red) / `--card` | 5.20 | 6.47 |
| `--ring` / `--background` | 5.60 | 6.00 |

#### Scenario: A token edit that breaks contrast fails the test

- **WHEN** a contributor changes light `--market-up` to `149 100% 42%`
- **THEN** the token test fails because the ratio against `--card` drops below 4.5:1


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
| dark  | `145 55% 48%` | `0 75% 64%` | 7.31 | 5.20 |
| light | `145 70% 27%` | `0 72% 42%` | 5.76 | 6.47 |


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
### Requirement: No glow or decorative gradients

Rendered views SHALL NOT use glow effects: no box-shadow, drop-shadow, or blurred element whose color has an RGB channel spread of 40 or more. Rendered views SHALL NOT use gradients on backgrounds, buttons, cards, borders, or text. Shadows SHALL be limited to floating elements (menus, popovers, tooltips, dialogs, drawers) and SHALL use black with low opacity. The application source under `apps/dsa-web/src`, excluding test files and the `:root` and `.dark` token blocks of `index.css`, SHALL NOT contain the legacy names or literals `cyan`, `purple`, `violet`, `fuchsia`, `indigo`, `glow`, `bg-gradient`, `primary-gradient`, `drop-shadow-[`, `rgba(0, 212, 255`, `#00d4ff`, `#a855f7`, `hsl(247 84%`, `hsl(190 100%`, or `hsl(193 100%`, nor quoted hex color literals; `apps/dsa-web/tests/ui_governance.test.ts` SHALL enforce this.

#### Scenario: Settings view has no gradient or glow

- **WHEN** the settings view is rendered in either theme
- **THEN** no element's computed `background-image` contains `gradient` and no element's computed `box-shadow` contains a color with an RGB channel spread of 40 or more

#### Scenario: Reintroducing a glow class fails governance

- **WHEN** a source file under `apps/dsa-web/src` adds the class `shadow-glow-cyan`
- **THEN** the governance test fails and names that file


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
### Requirement: Single-hue gauges and charts

The market sentiment gauge SHALL draw its value arc in the brand color on a neutral track, with the score in the foreground color and the sentiment label in the secondary text color, without SVG gradients or glow filters. `getSentimentColor` SHALL return the neutral `--muted-text` token for every score, so the history sentiment marker does not use the brand color. The portfolio allocation chart SHALL use the brand color for the largest slice and neutral gray steps for the remaining slices.

#### Scenario: Gauge at score 42

- **WHEN** the sentiment gauge renders a score of 42 (neutral)
- **THEN** the arc stroke equals `--primary`, the label "中性" color equals `--secondary-text`, and the gauge contains no `linearGradient` element

#### Scenario: Sentiment color is score-independent

- **WHEN** `getSentimentColor` is called with 10 and with 90
- **THEN** both calls return `hsl(var(--muted-text))`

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