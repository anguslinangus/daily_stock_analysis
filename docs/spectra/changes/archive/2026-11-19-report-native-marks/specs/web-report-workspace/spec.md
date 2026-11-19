## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Native status marks

The web workbench SHALL provide one shared `StatusMark` component (`apps/dsa-web/src/components/common/StatusMark.tsx`) for pass / check / fail / none states, and report surfaces SHALL use it wherever a state was previously shown by an emoji. The mark SHALL be drawn with CSS only, not with an emoji, a Unicode symbol glyph, or an icon font: `pass` is a filled 6×6px square in `--success`; `check` is a 6×6px square with a 1px `--warning` border and no fill; `fail` is a filled 6×6px square rotated 45 degrees in `--destructive`; `none` is an em dash in `--muted-text` with no shape. Shapes SHALL have square corners and no shadow or tinted background box. The root element SHALL carry `data-status="<state>"`. When the component is given `showLabel`, it SHALL render the shape followed by the state's uiText label (`report.checklist.pass` 通過, `report.checklist.check` 待查, `report.checklist.fail` 不符) at 12px weight 500 in the same status color, the shape SHALL be `aria-hidden="true"`, and the label SHALL be the accessible text. Without `showLabel`, only the shape SHALL be visible: the shape SHALL be `aria-hidden="true"` and the state's label SHALL be rendered as screen-reader-only text. Status colors SHALL keep at least 4.5:1 contrast against `--card`, `--background`, and `--hover` in both themes, as already enforced for status tokens.

#### Scenario: Labelled mark in a panel row

- **WHEN** a `StatusMark` with state `fail` and `showLabel` renders in the night theme
- **THEN** the root has `data-status="fail"`, the visible and accessible label reads 不符 in `--destructive`, the shape is `aria-hidden`, and the root contains no character matching `\p{Extended_Pictographic}`

#### Scenario: Shape differs by state, not only by color

- **WHEN** marks for `pass`, `check`, and `fail` render side by side
- **THEN** `pass` is a filled square, `check` is an unfilled square with a 1px border, and `fail` is a filled square rotated 45 degrees, so the three are distinguishable in grayscale

### Requirement: Verdict cells for operation advice and trend prediction

The 報告 tab SHALL present the report's operation advice and trend prediction as two label-and-value cells inside one panel with a 1px `--border` edge and `--card` background. Each cell SHALL show its label (操作建議 / 趨勢預測) as 12px sentence-case `--secondary-text` text with no letter-spacing and no uppercase transform, followed by the value. The operation advice cell SHALL show the action word (`summary.actionLabel`, falling back to `summary.operationAdvice`) at 16px weight 600 in the status color returned by `getDecisionActionTone` (`success` → `--success`, `warning` → `--warning`, `danger` → `--destructive`, neutral → `--foreground`), and when `summary.operationAdvice` differs from the action word it SHALL show the full advice below at 14px in `--secondary-text`. The trend prediction cell SHALL show `summary.trendPrediction` at 16px weight 600 in `--foreground`. A missing value SHALL show the existing no-advice / no-prediction text in `--muted-text`. At 768px and wider the two cells SHALL sit side by side separated by a 1px `--border` vertical rule; below 768px they SHALL stack separated by a 1px `--border` top rule. The cells SHALL NOT contain an icon, an icon inside a tinted or rounded box, a colored background, or a colored side stripe, and because they are not interactive they SHALL NOT change border or background on hover.

#### Scenario: Reduce advice with a bearish trend

- **WHEN** the selected report has action `reduce`, action label 減碼, operation advice 減碼, and trend prediction 看空
- **THEN** the 操作建議 cell shows 減碼 in `--destructive` (`getDecisionActionTone` maps reduce to danger), the 趨勢預測 cell shows 看空 in `--foreground`, and neither cell contains an `svg` element or an element whose background is a status or primary color

#### Scenario: Longer advice text

- **WHEN** the action label is 觀望 and the operation advice is 觀望，等待回測 MA20 確認
- **THEN** the cell shows 觀望 as the value and 觀望，等待回測 MA20 確認 below it in `--secondary-text`

### Requirement: Action plan checklist uses status marks

The 作戰計畫 tab SHALL render `dashboard.battle_plan.action_checklist` with the same parsing and the same labelled `StatusMark` rows as the entry checklist panel, so the item text has its leading status emoji and 檢查項N： prefix removed. The tab SHALL NOT print any checklist item text that still begins with an emoji.

#### Scenario: Plan tab checklist

- **WHEN** the selected report's checklist is `["❌ 檢查項1：多頭排列", "✅ 檢查項2：乖離率合理", "⚠️ 檢查項3：量能配合"]` and the user opens the 作戰計畫 tab
- **THEN** the checklist section shows 不符 多頭排列, 通過 乖離率合理, 待查 量能配合 and no ❌, ✅, or ⚠️ character appears in the tab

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

### Requirement: Report notes and load failures carry no emoji or icon tiles

The home report's empty-news disclosure SHALL be shown as an unlabelled `check` `StatusMark` followed by the disclosure text with its leading emoji removed. When the full report Markdown or the report Markdown drawer chunk fails to load, the failure SHALL be shown with the shared `EmptyState` (left-aligned, 1px `--border` frame, no icon) inside a `role="alert"` container, showing the existing failure message as its title and keeping the view's existing dismiss button as its action. When the market review Markdown fails to load (the view has no dismiss button), the failure SHALL be shown as a `danger` `InlineAlert` (`role="alert"`). No failure view SHALL render an icon inside a tinted box.

#### Scenario: News disclosure

- **WHEN** the report details carry `⚠️ 未配置搜索渠道，本次分析未纳入新闻面证据。`
- **THEN** the note shows a `check` `StatusMark` followed by text that does not start with ⚠

#### Scenario: Markdown load failure

- **WHEN** fetching the full report Markdown fails
- **THEN** the panel shows an `EmptyState` inside a `role="alert"` container with the failure sentence and the existing dismiss button as its action, and the panel contains no element that combines a status-color translucent background with a centered icon
