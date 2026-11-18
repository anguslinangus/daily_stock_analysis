## MODIFIED Requirements

### Requirement: Single-hue gauges and charts

The report sentiment score SHALL be drawn as a segmented bar of 20 equal segments instead of a circular gauge: the number of filled segments SHALL be `floor(score / 5)` for a score clamped to 0–100, filled segments SHALL use `--foreground`, empty segments SHALL use `--hover`, the bar SHALL be hidden from assistive technology, and the score SHALL be shown as text in IBM Plex Mono with tabular figures beside the action label and the sentiment label in `--secondary-text`. The score bar SHALL NOT use `--primary`, SVG gradients, or glow filters. `getSentimentColor` SHALL return the neutral `--muted-text` token for every score, so the history sentiment marker does not use the brand color. The portfolio allocation chart SHALL use the brand color for the largest slice and neutral gray steps for the remaining slices. In the report K-line chart, the selection hue `--primary` SHALL be used only for the MA20 line and the selected range marker; candles and volume SHALL use `--market-up` and `--market-down`, and MA5 and MA10 SHALL use `--foreground` and `--muted-text`.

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

### Requirement: Selection hue limited to selection lines, focus, links, and the main data series

The selection hue (`--primary`) SHALL be used only for: the 1px line that marks the current navigation item, tab, range, or selected row; the focus indicator; text links; and the main data series of a chart. Within the application shell (icon rail, top bar, bottom tab bar and its 更多 sheet), the shared controls in `apps/dsa-web/src/components/common`, and the default state of the `/chat`, `/backtest`, and `/settings` views, no rendered element SHALL have a computed background color equal to `--primary` while at rest. On the home route `/`, in every state (no report, stock report, market review report) and including its open drawers and popovers, no rendered element SHALL have a computed background color equal to `--primary` or `--primary-subtle`, or equal to `--primary` at any partial opacity; the inner tints of the 歷史趨勢 view (`StockHistoryTrendDrawer`) are excepted and SHALL be migrated by the change `night-desk-pages-research`. A selection line SHALL be drawn either as a 1px border or as a 1px `::after` or `::before` pseudo-element whose background is `--primary`; such a line is not a background fill of the element. Page-content accent chips, `bg-primary-subtle` and `bg-primary/N` tints, tab pills, and full-border selected cards inside pages other than home are out of this change's scope and SHALL be migrated by the changes `night-desk-pages-research` and `night-desk-pages-tools`. The primary action of a view SHALL be an inverse neutral button whose background is `--foreground` and whose text is `--background`. Secondary and outline buttons SHALL use neutral tokens with a `--input` border; ghost buttons SHALL have no visible border at rest and SHALL show a `--input` border on hover. The active navigation item SHALL use `--foreground` text, and its only accent SHALL be a 1px `--primary` line on the edge of the item.

#### Scenario: No accent fills on the home view

- **WHEN** the home view is rendered at 1440×900 in the night theme and in the day theme, once with no report and once with a stock report selected and the 分析選項 popover open
- **THEN** zero elements have a computed background color equal to the resolved `--primary` or `--primary-subtle` color

#### Scenario: Primary action is inverse neutral

- **WHEN** the Analyze button is rendered in either theme
- **THEN** its computed background color equals `--foreground` and its text color equals `--background`

#### Scenario: Active navigation item marked by a line

- **WHEN** the user is on the home route at 1440×900
- **THEN** the "首頁" rail item's text color equals `--foreground`, its background has an RGB channel spread under 40, and it shows a 1px line whose color equals `--primary`

### Requirement: Night desk typography

The web workbench SHALL set text in Public Sans. The figures of the shell market clock and every numeric figure on the home route (prices, changes, open/high/low/close, volume, chart ticks and tooltip values, scores, key level values and distances, counts, history times, scores, and change percents) SHALL be set in IBM Plex Mono with `font-variant-numeric: tabular-nums`, and the `font-mono` utility SHALL itself emit `tabular-nums`; the sweep of numeric figures on the other pages belongs to the changes `night-desk-pages-research` and `night-desk-pages-tools`. Both Latin families SHALL be bundled with the application from local font files, and rendering a view SHALL NOT request any font from `fonts.googleapis.com` or `fonts.gstatic.com`. Traditional Chinese text SHALL fall back to system faces in the order PingFang TC, Microsoft JhengHei, Noto Sans TC, and the generic `sans-serif`, and the application SHALL NOT bundle a CJK font file. Body text SHALL be at least 13px (the current body size is 14px). The 11px floor for supporting labels SHALL apply to the shell and the home route, and to the other pages in the later page changes.

#### Scenario: Figures use the mono face

- **WHEN** the report quote header shows the price `167.99`
- **THEN** the price element's computed `font-family` starts with `"IBM Plex Mono"` and its `font-variant-numeric` includes `tabular-nums`

#### Scenario: No external font requests

- **WHEN** the home view is loaded with network logging enabled
- **THEN** no request goes to `fonts.googleapis.com` or `fonts.gstatic.com`, and `document.fonts.check('13px "Public Sans"')` returns true after load

#### Scenario: CJK fallback order

- **WHEN** the computed `font-family` of the body text is read
- **THEN** it lists `Public Sans`, then `PingFang TC`, `Microsoft JhengHei`, `Noto Sans TC`, and ends with `sans-serif`
