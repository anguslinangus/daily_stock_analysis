## ADDED Requirements

### Requirement: Home side lists are plain rows

Each item of the history list (`HistoryListItem`), the stock bar (`StockBarItem`), and the watchlist workspace (`HomeStockWorkspace` rows) on the home route SHALL be a plain list row, following the history list of the chosen reference `c-night-desk.html`: a two-column grid whose first line holds the name (14px, weight 600, `--foreground`, truncating per the existing full-name rule) on the left and the score with its action word (for example `42 觀望`) as a right-aligned `data-figure` on the right, and whose second line holds the code and the last analysis time as 12px `--muted-text` mono text on the left and the signed change percent of the record (`changePct`, formatted per the signed-figures rule, `—` when missing) as a right-aligned `data-figure` on the right. When the record source carries no change percent (the `/stock-bar` endpoint), the stock-bar row omits the change figure instead of showing `—`. Further facts (analysis count, market phase, watchlist signals, running task) SHALL follow as 12px `--secondary-text` text joined by 「・」 on additional lines. Rows SHALL be separated by a 1px `--border` top rule and SHALL have a 1px transparent left edge that becomes `--primary` with a `--hover` background when the row is selected. A row SHALL NOT render a colored stripe or bar, a `Badge`, a pill, a dot separator element, a card border on its own, or a background other than `--card` at rest and `--hover` on hover or selection. The containers of these lists SHALL be panels with a 1px `--border` edge, `var(--radius)` corners, and `--card` background, and SHALL NOT use `glass-card`.

#### Scenario: History row content and order

- **WHEN** the history list renders a record for PLTR with score 42, action 觀望, time 2026-11-16 17:57, and change percent -2.09
- **THEN** the first line reads PLTR then `42 觀望`, the second line ends with `−2.09%` in `--market-down`, and the row contains no element with a non-neutral background and no `Badge`

#### Scenario: Market review row has no stripe

- **WHEN** the history list renders a 大盤復盤 record with no change percent
- **THEN** its change figure reads `—`, and no descendant of the row has a computed background color whose RGB channel spread is 40 or more

##### Example: Row second-line figure

| `changePct` | Figure text | Color |
| ----------- | ----------- | ----- |
| -2.09 | −2.09% | `--market-down` |
| 0.5 | +0.50% | `--market-up` |
| 0 | 0.00% | `--muted-text` |
| undefined | — | `--muted-text` |
