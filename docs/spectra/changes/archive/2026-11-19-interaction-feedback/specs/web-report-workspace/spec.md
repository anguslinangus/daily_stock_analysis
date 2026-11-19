## MODIFIED Requirements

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

## ADDED Requirements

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

---

### Requirement: History row selection is immediate

Activating a history row, a stock-bar row, or a watchlist row on the home route SHALL mark that row as selected (per the side-list row rule) in the same frame as the click or key press, before the report request resolves, and SHALL put the report area into a loading state that keeps the report layout and replaces its figures with flat `--hover` bars of the same height, with `aria-busy="true"` on the report region. If the report request fails, the selection SHALL return to the previously selected row and the failure SHALL be shown in the report area per the action-result rule, with a 重試 action. If the user activates another row while a request is pending, only the latest request's result SHALL be shown.

#### Scenario: Slow report load

- **WHEN** the user clicks the AAPL history row and the report request takes 1.5 seconds
- **THEN** within the same frame the AAPL row shows the selected marking, the report region has `aria-busy="true"`, and after the response the AAPL report replaces the loading bars

#### Scenario: Report load fails

- **WHEN** the user clicks the AAPL history row while PLTR is selected and the request fails
- **THEN** the PLTR row is selected again and the report area shows an alert with a 重試 action
