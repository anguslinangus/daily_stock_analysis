## ADDED Requirements

### Requirement: History trend view uses desk styling

The 歷史趨勢 view of the home route (`StockHistoryTrendDrawer`) SHALL follow the home selection rules without exception. Its header SHALL show the view title and the stock name and code without an icon tile. Its four summary metrics (records, current advice, current score, model) SHALL be one night desk panel split by 1px `--border` dividers, with the record count, current score, and average score as tabular IBM Plex Mono figures carrying `data-figure`; below 768px the cells SHALL form a two-column grid. Its range options SHALL be an underline control: the selected option has `--foreground` text and a 1px `--primary` bottom line, the others `--secondary-text` text, and no option has a fill or full border. Its records table SHALL have no header fill band, 12px `--muted-text` headers, and right-aligned tabular IBM Plex Mono figures carrying `data-figure` for score, price, change percent, volume ratio, and turnover rate, with change percents signed and colored `--market-up` when positive, `--market-down` when negative, and `--muted-text` when zero or missing. The selected record row SHALL carry `aria-selected="true"`, a `--hover` background, and a 1px `--primary` left edge with neutral other edges. The per-row open action SHALL be a secondary or ghost button. No element of the view SHALL have a background, border, or ring equal to `--primary` at a partial opacity, and its containers SHALL use `var(--radius)` corners.

#### Scenario: Selected record and range

- **WHEN** the 歷史趨勢 view is open with the 近30天 range and the second record selected, in the night theme and in the day theme
- **THEN** the 近30天 option's bottom line color equals `--primary` and its background is transparent, the second record row has `aria-selected="true"`, a left border color equal to `--primary`, and a background equal to `--hover`, and no element in the view has a computed background equal to `--primary` at any opacity

#### Scenario: Governance exemption removed

- **WHEN** the UI governance test scans `components/history/StockHistoryTrendDrawer.tsx`
- **THEN** the file is checked by the home accent-fill guard and has no exemption entry

### Requirement: Market review summary as one desk panel

When a market review report has a summary, the home route SHALL show it as one night desk panel titled 復盤摘要 containing four label-and-value rows in this order: 復盤結論, 市場情緒, 輪動與資金, 風險與觀察. Labels SHALL be 12px `--muted-text` sentence case without letter spacing or uppercase transform; values SHALL be 14px `--foreground` text clamped to four lines. 市場情緒 SHALL show the score as a tabular IBM Plex Mono figure followed by /100 in `--muted-text`, with the 20-segment score bar used by the stock report. A missing value SHALL be a `--muted-text` dash, not a placeholder sentence. No row SHALL carry an icon tile. The breadth figures (上漲, 下跌, 漲停／跌停, 成交額) SHALL be one panel split by 1px dividers with tabular IBM Plex Mono values carrying `data-figure`. Market review section headings SHALL be 14px semibold text without an icon tile.

#### Scenario: Missing summary values

- **WHEN** a market review report has an analysis summary and a sentiment score of 58 but no operation advice and no trend prediction
- **THEN** the 復盤摘要 panel shows four rows, 市場情緒 reads 58 /100 with 11 filled segments, 輪動與資金 and 風險與觀察 each show a dash in `--muted-text`, and the panel contains no element with the `label-uppercase` class

### Requirement: Home start panel when no report is selected

When no stock report and no market review report is selected, the home center column SHALL show, at its top-left, a desk empty state titled 開始分析 with the sentence 在上方輸入股票代碼或名稱，按「分析」產生報告。 and a 輸入代碼 button that moves focus to the top bar stock search. When history exists, the panel SHALL list up to five most recent history records (stock name, code, and analysis time as a tabular figure) as buttons that open that report; below 768px this list SHALL be the existing phone recent-history list under the column (it already lists the latest records), so the start panel SHALL NOT repeat it there. The change percents of the 歷史趨勢 view SHALL take their sign and color from the value as displayed (two decimals). The panel SHALL NOT be vertically centered in the column and SHALL NOT use a dashed border.

#### Scenario: Focus moves to the search

- **WHEN** the home route has no selected report and the user activates 輸入代碼
- **THEN** focus moves to the input named 股票代碼 in the top bar slot

#### Scenario: Recent records listed

- **WHEN** the home route has no selected report and seven history records exist
- **THEN** the start panel lists the five most recent records in time order, and activating the first opens that record's report
