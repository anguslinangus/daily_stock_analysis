## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Home page heading without a stock report

The home route SHALL render exactly one `h1` in every state. When a stock report is shown, the `h1` SHALL be the report title in the quote panel. When no stock report title is shown (no report selected, a report loading, or a market review selected), the home route SHALL render a visually hidden `h1` whose text equals the top bar page title.

#### Scenario: No report selected

- **WHEN** the home route is rendered with no selected report in `zh-TW`
- **THEN** the document has exactly one `h1`, it is visually hidden, and its text equals the top bar title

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
