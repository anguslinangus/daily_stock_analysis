# web-research-pages Specification

## Purpose

Defines the night desk contract of the research pages of the DSA web workbench (問股 `/chat`, 決策訊號 `/decision-signals`, 持股 `/portfolio`): where their titles and page actions live, how chat sessions, strategies, composer and progress behave, how decision signals and holdings are listed, and how holdings allocation is charted, at desktop, tablet and phone widths in both the night and day themes.

## Requirements

### Requirement: Research pages place their title and page actions in the top bar

The routes `/chat`, `/decision-signals`, and `/portfolio` SHALL NOT render a visible in-page page title, eyebrow label, or page header card; the shell top bar SHALL be the only visible place that names the page. Each of these routes SHALL render exactly one `h1` whose text equals the top bar page title and which is visually hidden (`sr-only`). The navigation label and the top bar title of `/decision-signals` SHALL be 決策訊號 in `zh-TW`, 决策信号 in `zh`, and Signals in `en`. Page-level actions SHALL be placed in the top bar slot through `ShellSlotContext` while the route is mounted and the slot SHALL be cleared when the route unmounts:

- `/chat`: a 歷史對話 icon button (lucide `History`, visible only below 768px, opening the session list), 匯出會話 and an icon-only 傳送到通知 button (lucide `Send`, named by its `aria-label`, both only when the current session has messages; the latter keeps the existing send-to-notification behavior), and 新對話. The chat backend badge formerly in the page title SHALL appear in the status row of the input area.
- `/decision-signals`: 重新整理, which keeps its current behavior of reloading the signal list and outcome statistics.
- `/portfolio`: no slot content; its account, cost method, and currency controls SHALL stay in a toolbar row at the top of the page content.

Below 768px the slot SHALL wrap to the second top bar row defined by `web-workbench-shell`, and every slot control SHALL be at least 44px tall.

#### Scenario: Chat has one visible page name

- **WHEN** `/chat` is rendered at 1440×900 with an existing session
- **THEN** the only visible element whose text is 問股 is the top bar title, the document has exactly one `h1`, its text is 問股, and `[data-testid="shell-top-bar-slot"]` contains buttons named 匯出會話 and 新對話

#### Scenario: Slot cleared on leaving

- **WHEN** the user navigates from `/decision-signals` to `/`
- **THEN** the button named 重新整理 is no longer in the top bar slot

#### Scenario: Decision signals label

- **WHEN** the interface language is `zh-TW` and the user opens `/decision-signals`
- **THEN** the icon rail item, the top bar title, and the hidden `h1` all read 決策訊號, and no visible element reads AI 建議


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
### Requirement: Chat session list

The chat session list SHALL be a night desk panel (`--card` surface, 1px `--border`, `var(--radius)` corners, no resting shadow) of 264px width to the left of the conversation at widths of 768px and above. Each session row SHALL show the session title on line 1 (one line, truncated with an ellipsis) and, on line 2 in 12px `--muted-text`, the message count and the last active date; the count and the date SHALL be tabular IBM Plex Mono figures carrying `data-figure`. The current session row SHALL carry `aria-current="page"`, a `--hover` background, and a 1px `--primary` line on its left edge, and SHALL NOT have a background equal to `--primary`, `--primary-subtle`, or `--primary` at any partial opacity. Rows SHALL NOT move on hover. Below 768px the session list SHALL open in the shared `Drawer` with `side="left"` from the 歷史對話 top bar button; the drawer SHALL trap focus, close on Escape and on choosing a session, and return focus to the 歷史對話 button. The loading and empty states of the list SHALL use the desk empty state.

#### Scenario: Current session marked by a line

- **WHEN** `/chat` is rendered at 1440×900 in the night theme and in the day theme with three sessions and the second one open
- **THEN** the second row has `aria-current="page"`, its left border color equals `--primary`, its other borders do not equal `--primary`, and its background equals `--hover`

#### Scenario: Phone session drawer

- **WHEN** the viewport is 390×844 and the user activates the 歷史對話 top bar button, then presses Escape
- **THEN** a `role="dialog"` containing the session rows opens from the left, closes on Escape, and focus returns to the 歷史對話 button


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
### Requirement: Chat strategy selection is a labelled multi-select

The chat strategy selector SHALL be a `fieldset` whose `legend` reads 策略 and SHALL keep the existing selection contract: zero to three concrete strategies, sent in selection order, where zero selected strategies means 通用分析. Each concrete strategy SHALL be a native checkbox with its strategy name as the label; the checked state SHALL show a check glyph drawn in `--background` on a `--foreground` square, the unchecked state an empty square with a 1px `--input` border, and neither state SHALL use `--primary`. 通用分析 SHALL NOT be a checkbox: when no strategy is selected the fieldset SHALL show the line 未選策略時使用通用分析; when one or more are selected it SHALL show 已選 N/3 (N as a tabular figure) and a text button 清除 that clears the selection. When three strategies are selected, every unchecked checkbox SHALL be disabled and SHALL reference, through `aria-describedby`, a visible hint 最多選 3 個. A strategy description SHALL be available on hover and on keyboard focus of its option. Below 768px the fieldset SHALL be collapsed behind a disclosure button at least 44px tall that names the current selection (the strategy names, or 通用分析) and carries `aria-expanded`.

#### Scenario: Selection count and limit

- **WHEN** the user checks 缠论, 波浪理论 and 趋势分析 in that order
- **THEN** the fieldset shows 已選 3/3, every other strategy checkbox is disabled with `aria-describedby` pointing at the element whose text is 最多選 3 個, and the next sent request carries `skills` in the order chan_theory, wave_theory, bull_trend

##### Example: Selection states

| Selected strategies | Status line | 清除 shown | Unchecked boxes disabled |
| ------------------- | ----------- | ---------- | ------------------------ |
| none | 未選策略時使用通用分析 | no | no |
| 缠论 | 已選 1/3 | yes | no |
| 缠论, 波浪理论 | 已選 2/3 | yes | no |
| 缠论, 波浪理论, 趋势分析 | 已選 3/3 | yes | yes |

#### Scenario: Clear returns to general analysis

- **WHEN** two strategies are selected and the user activates 清除
- **THEN** no checkbox is checked, the status line reads 未選策略時使用通用分析, and the next request is sent without concrete strategies

#### Scenario: Checked state is neutral

- **WHEN** a strategy checkbox is checked in the night theme and in the day theme
- **THEN** its computed background equals `--foreground`, it contains a check glyph, and no element in the fieldset has a background, border, or fill equal to `--primary`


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
### Requirement: Chat composer fits narrow phones

Below 768px the chat message input SHALL use a 16px font size and a minimum height of 44px. Below 1024px it SHALL use the short placeholder 輸入代碼或問題; at 1024px and above it SHALL use the placeholder 例如：分析 600519，或問「台積電現在適合買進嗎？」. At 768px and above it SHALL show the hint Enter 送出，Shift+Enter 換行 as 12px `--muted-text` text below the input, linked to the input by `aria-describedby`. At every width from 360px to 1440px the placeholder text SHALL fit inside the input's content box without being cut off. The 送出 button SHALL be the view's primary action (inverse neutral, as defined by `web-visual-theme`) and SHALL be at least 44px tall below 768px. The context compression toggle SHALL use the same neutral checkbox as the strategy selector. The page SHALL NOT scroll horizontally at 390px or 360px.

#### Scenario: Placeholder not truncated at 360

- **WHEN** `/chat` is rendered at 360×780 with an empty input
- **THEN** the measured width of the placeholder text in the input's computed font is at most the input's `clientWidth` minus its horizontal padding, the input's computed `font-size` is 16px, and `document.documentElement.scrollWidth` equals `innerWidth`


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
### Requirement: Chat messages and progress are neutral

Chat message bubbles SHALL use `var(--radius)` corners, a 1px `--border`, no shadow, and no `--primary` tint; the user message SHALL sit on `--hover` and the assistant message on `--card`. The strategy used by an assistant message SHALL be shown as 12px `--muted-text` text (策略：name), not as a colored badge. Thinking steps SHALL be rows without a background fill whose 6px status dot is `--secondary-text` while running, `--success` when done, and `--destructive` when failed, with the step text in text tokens and each tool duration as a right-aligned tabular figure carrying `data-figure`. While a reply is pending, the pending message SHALL show the current stage text and three 4px `--muted-text` dots whose opacity cycles in turn; under `prefers-reduced-motion: reduce` the dots SHALL be static. No chat progress element SHALL use `--primary` or `--primary-subtle` as a background or border. The 有新消息 jump button SHALL have a 1px `--border` and a `--card` background and no shadow. When a session has no messages, the conversation area SHALL show a desk empty state at its top-left with the quick questions as a list of text buttons, not a centered card.

#### Scenario: Running and finished steps

- **WHEN** the thinking details of a reply list one finished tool step of 2.4s and one running step
- **THEN** neither row has a background other than transparent, the finished row's dot background equals `--success`, the running row's dot background equals `--secondary-text`, and the text 2.4s is set in IBM Plex Mono

#### Scenario: Reduced motion

- **WHEN** a reply is pending and the user agent reports `prefers-reduced-motion: reduce`
- **THEN** the three pending dots have no running animation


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
### Requirement: Decision signals listed as rows

The decision signal list and the latest-signals block of `/decision-signals` SHALL render signals as rows of one table at widths of 1180px and above, with the columns 標的 (stock name on line 1 and code in `--muted-text` on line 2), 動作, 狀態, 分數, 信心, 進場區間, 停損, 目標, and 建立時間; from 768px to 1179px the table SHALL keep the columns 標的, 動作, 分數, 信心, and 建立時間, with the status beside the action and the entry range, stop loss, and target as a 12px tabular subline under the code; the table headers SHALL be 12px `--muted-text` sentence case with no fill band. Numeric columns (分數, 信心, 進場區間, 停損, 目標, 建立時間) SHALL be right-aligned tabular IBM Plex Mono figures carrying `data-figure`, and their headers SHALL be right-aligned. A missing value SHALL be a `--muted-text` dash. Rows SHALL be separated by 1px `--border` lines with no zebra striping. Activating a row SHALL open the existing detail drawer for that signal; the row whose detail is open SHALL carry `aria-selected="true"`, a `--hover` background, and a 1px `--primary` left edge. Below 768px each signal SHALL be a two-line row: line 1 the stock name and the action, line 2 in 13px `--muted-text` the code, status, score, and created time; no field shown on desktop SHALL be dropped from the detail drawer. The reason, catalyst, watch conditions, risk, and invalidation texts SHALL remain available in the detail drawer.

#### Scenario: Selected signal row

- **WHEN** the user activates the row of 600519 at 1440×900
- **THEN** the detail drawer opens for 600519, that row has `aria-selected="true"`, its left border color equals `--primary`, and no row has a background equal to `--primary` or `--primary-subtle`

#### Scenario: Phone rows

- **WHEN** `/decision-signals` is rendered at 390×844 with ten signals
- **THEN** each signal occupies one two-line row, no table element is horizontally scrollable, and `document.documentElement.scrollWidth` equals `innerWidth`

##### Example: Figure formatting

| Field | Value | Shown |
| ----- | ----- | ----- |
| score | 72 | 72 |
| confidence | 0.645 | 64.5% |
| stop loss | null | — |
| entry range | 165.2–168 | 165.2–168 |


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
### Requirement: Decision signal timeline encodes action family without the selection hue

The decision signal timeline SHALL color bullish actions (buy, add, hold) with `--market-up`, defensive actions (sell, reduce, avoid) with `--market-down`, neutral actions (watch, alert) with `--foreground`, and terminal-status signals with `--muted-text`; it SHALL NOT use `--primary` for any point. The legend SHALL show three entries whose swatches are drawn with the same shape, fill, and stroke as the points they explain. The tooltip SHALL be a plain box with a 1px `--border`, `var(--radius)` corners, and no shadow, with its figures in tabular IBM Plex Mono. Gridlines SHALL be horizontal only.

#### Scenario: Neutral point color

- **WHEN** the timeline renders a watch signal that is active
- **THEN** its point fill resolves to `--foreground`, the 中性 legend swatch has the same fill, and no point or swatch has a fill or stroke equal to `--primary`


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
### Requirement: Portfolio summary and holdings table

The portfolio summary SHALL be one night desk panel split by 1px `--border` dividers into four cells (總權益, 總市值, 總現金, 匯率狀態, labelled by the existing `featureText` portfolio strings); 總權益 SHALL be the lead figure at 30px and the other values at 20px, all in tabular IBM Plex Mono with `data-figure`. Below 768px the cells SHALL form a two-column grid. The holdings table SHALL right-align every numeric column (quantity, average cost, last price, market value, unrealized profit and loss, return) with tabular IBM Plex Mono figures carrying `data-figure`, right-aligned headers, and 1px `--border` row lines. Profit and loss values SHALL carry an explicit sign; the sign and color SHALL be decided by the value as displayed (rounded to its shown decimals, so 0.004 shown as 0.00 and −0 are zero): a positive value SHALL use `--market-up`, a negative value `--market-down`, and a zero or missing value `--muted-text` (missing shown as a dash). Numeric cells SHALL NOT wrap. From 768px to 1179px the table SHALL keep the columns code, quantity, last price, market value, unrealized profit and loss, and action: the account, the decision signal summary, the average cost, and the return SHALL move to sublines (under the code, the quantity, and the profit and loss); when every holding shares one valuation currency the money headers SHALL name it (for example 市值（CNY）) and the money cells SHALL show bare figures. Below 768px each holding SHALL be a two-line row (line 1: symbol and market value; line 2 in 13px `--muted-text`: quantity, last price, unrealized profit and loss, return) with its row actions kept, and the page SHALL NOT scroll horizontally.

#### Scenario: Signed and colored profit and loss

- **WHEN** the holdings table shows rows with unrealized profit and loss of 1234.5, −88, and 0
- **THEN** they read +1,234.50 in `--market-up`, −88.00 in `--market-down`, and 0.00 in `--muted-text`, each right-aligned in IBM Plex Mono

#### Scenario: Rounded zero is neutral

- **WHEN** the holdings table shows an unrealized profit and loss of 0.004 and of −0.004
- **THEN** both read 0.00 in `--muted-text` without a sign

#### Scenario: Phone holdings

- **WHEN** `/portfolio` is rendered at 360×780 with five holdings
- **THEN** each holding is a two-line row and `document.documentElement.scrollWidth` equals `innerWidth`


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
### Requirement: Portfolio allocation drawn as ranked bars

The portfolio concentration view SHALL be a ranked horizontal bar list instead of a pie chart: one row per sector (or per position when sector data is absent), sorted by weight descending, at most six rows, with any further parts folded into one final row 其他 whose weight is their sum. Each row SHALL show the name on the left and the weight as a right-aligned tabular percentage with one decimal; under the name a 6px bar on a `--hover` track SHALL have a width equal to the weight's share of 100%. The largest row's bar SHALL use `--primary` and every other bar `--muted-text`. A weight of zero SHALL draw no bar. The list SHALL expose each row's name and weight as text (no information only in color or hover). The exposure lists of the risk dashboard SHALL use the same component with 4px `--muted-text` bars and no `--primary`; their weights keep two decimals (the existing exposure precision), while concentration weights use one decimal. The chart SHALL NOT use recharts `Pie` or a legend separate from the rows.

#### Scenario: Fold to Other

- **WHEN** the concentration data has eight sectors
- **THEN** the list shows seven rows: the six largest sectors in descending weight and 其他 with the sum of the remaining two

##### Example: Bar rows

| Input weights | Rows shown | Bar colors |
| ------------- | ---------- | ---------- |
| 半導體 42.0, 金融 18.5, 其他產業 0 | 半導體 42.0%, 金融 18.5%, 其他產業 0.0% | `--primary`, `--muted-text`, none |
| A 20, B 20, C 15, D 15, E 10, F 10, G 6, H 4 | A, B, C, D, E, F, 其他 10.0% | `--primary` on A only |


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
### Requirement: Desk empty state on research pages

The shared `EmptyState` component SHALL have a single rendering: left-aligned content inside a 1px solid `--border` box with `var(--radius)` corners on `--card`, a 14px semibold title, an optional 13px `--secondary-text` description, an optional action row aligned left, and no icon. The rendered root SHALL carry `data-variant="desk"`. The component SHALL NOT accept a `variant` or an `icon` prop. Every empty, no-result, and not-configured state on `/chat`, `/decision-signals`, and `/portfolio` SHALL use `EmptyState`, and each SHALL say what will appear and offer the next action when one exists.

#### Scenario: Single rendering

- **WHEN** `EmptyState` is rendered with a title, a description, and an action
- **THEN** its root has `data-variant="desk"`, its computed `text-align` is `left` or `start`, its border style is solid, and it contains no icon element

#### Scenario: Desk empty state on research pages

- **WHEN** `/decision-signals` is rendered with no signals
- **THEN** the empty state has `data-variant="desk"`, its text is left-aligned, its border style is solid, and it contains no icon tile


<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - src/schemas/analysis_context_pack.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - src/analysis_context_pack_overview.py
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - data_provider/realtime_types.py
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
  - src/core/trading_calendar.py
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - docs/architecture/api_spec.json
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - data_provider/base.py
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
  - src/core/pipeline.py
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - docs/analysis-context-pack.md
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - api/v1/schemas/history.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - docs/CHANGELOG.md
  - src/services/analysis_context_builder.py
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
  - tests/test_pipeline_realtime_indicators.py
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - tests/test_analysis_context_builder.py
  - tests/test_realtime_quote_fallback_logging.py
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
  - tests/test_trading_calendar.py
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
  - tests/test_pipeline_market_phase_context.py
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - tests/test_analysis_context_pack_overview.py
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/tests/tools-pages-styles.test.ts
-->

---
### Requirement: Portfolio risk flags mark only active risk

Each portfolio risk flag row SHALL show a status dot and the flag name on the left and the flag value as a right-aligned `data-figure` on the right, with its detail as a subline, and SHALL NOT render a status badge. Only rows whose tone is `warning` or `danger` SHALL add a 12px status word after the name (注意 for warning and 警示 for danger in `zh-TW`) in the warning or destructive text color without a background fill. A row whose tone is `neutral` SHALL show a `--muted-text` em dash — as its value. Rows SHALL be ordered danger, warning, success, neutral, keeping the original order within a tone.

#### Scenario: Ordering and status words

- **WHEN** the risk flags have tones success, danger, neutral, and warning in that original order
- **THEN** the rows render in the order danger, warning, success, neutral, only the danger and warning rows have a status word, and no row contains a Badge element

##### Example: flag rows

| Original order (key: tone) | Rendered order | Status word | Value of neutral row |
|---|---|---|---|
| drawdown: success, stopLoss: danger, basis: neutral, aiRisk: warning | stopLoss, aiRisk, drawdown, basis | stopLoss 警示, aiRisk 注意 | — |
| drawdown: success, basis: success | drawdown, basis | none | n/a |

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
### Requirement: Portfolio risk details in one panel

The risk detail section of `/portfolio` SHALL be one panel titled by the new `riskDetailsTitle` entry of `PORTFOLIO_TEXT` in `apps/dsa-web/src/locales/featureText.ts` (zh 风险明细, zh-TW 風險明細, en "Risk details") instead of separate panels for drawdown, stop loss, scope, and AI risk signals. The panel SHALL list its facts as a definition list in four groups headed by the existing labels `drawdownMonitor`, `stopLossWarning`, `scope`, and `aiRiskSignals` of `PORTFOLIO_TEXT` (zh-TW 回撤監控, 停損接近預警, 口徑, AI 風險訊號), each group a 12px `--secondary-text` heading followed by rows with the label on the left and the value as a right-aligned `data-figure` on the right. The risk API reports drawdown as a non-negative loss ((peak − equity) / peak × 100), so drawdown values SHALL be shown in the loss direction: the value is negated before formatting and then follows the signed-figures rule (U+2212, `--market-down` for a drawdown above zero, `0.00%` in `--muted-text` for no drawdown); unavailable values SHALL be `—`; the 是／否 alert values and the unavailable note SHALL be plain text with no status color except `--warning` text on the AI risk unavailable note. From 768px the groups SHALL sit in two columns and from 1180px in four columns; below 768px they SHALL stack in one column. The panel SHALL keep every fact and value shown before this change.

#### Scenario: Four groups in one panel

- **WHEN** `/portfolio` is rendered at 1440×900 with risk data
- **THEN** the risk detail section contains exactly one panel, titled 風險明細, whose four group headings read 回撤監控, 停損接近預警, 口徑, and AI 風險訊號

#### Scenario: Drawdown values are signed

- **WHEN** the risk data has a maximum drawdown of 3.2 percent and a current drawdown of 0.4 percent (the API reports drawdown as a non-negative loss)
- **THEN** the rows read `−3.20%` and `−0.40%` with U+2212, both in `--market-down`

<!-- @trace
source: night-desk-contract
updated: 2026-11-18
code:
  - apps/dsa-web/src/components/common/Collapsible.tsx
  - src/schemas/analysis_context_pack.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - src/analysis_context_pack_overview.py
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - data_provider/realtime_types.py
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
  - src/core/trading_calendar.py
  - apps/dsa-web/src/components/common/Button.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/components/settings/SettingsLoading.tsx
  - apps/dsa-web/src/components/common/StatCard.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - docs/architecture/api_spec.json
  - apps/dsa-web/src/components/layout/ShellHeader.tsx
  - apps/dsa-web/src/components/common/Toolbar.tsx
  - data_provider/base.py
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
  - src/core/pipeline.py
  - apps/dsa-web/src/components/common/SectionCard.tsx
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/src/components/history/HistoryList.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/history/StockBar.tsx
  - apps/dsa-web/src/components/layout/Shell.tsx
  - apps/dsa-web/src/components/settings/GenerationBackendStatusPanel.tsx
  - apps/dsa-web/src/components/common/Loading.tsx
  - docs/analysis-context-pack.md
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/components/layout/SidebarNav.tsx
  - apps/dsa-web/src/utils/signedNumber.ts
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - api/v1/schemas/history.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/layout/MobileTabBar.tsx
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - docs/CHANGELOG.md
  - src/services/analysis_context_builder.py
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
  - tests/test_pipeline_realtime_indicators.py
  - apps/dsa-web/src/utils/__tests__/signedNumber.test.ts
  - tests/test_analysis_context_builder.py
  - tests/test_realtime_quote_fallback_logging.py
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
  - tests/test_trading_calendar.py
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
  - tests/test_pipeline_market_phase_context.py
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - tests/test_analysis_context_pack_overview.py
  - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
  - apps/dsa-web/tests/app-icon.test.ts
  - apps/dsa-web/tests/tools-pages-styles.test.ts
-->