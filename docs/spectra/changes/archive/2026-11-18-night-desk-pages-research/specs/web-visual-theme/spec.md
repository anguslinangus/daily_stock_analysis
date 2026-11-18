## MODIFIED Requirements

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
