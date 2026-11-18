## MODIFIED Requirements

### Requirement: Top bar with page title, market time, and page slot

At every width the shell SHALL show a top bar above the page content that contains the current page title, the current time in New York (美東) and Taipei (台北) as 24-hour `HH:mm` in IBM Plex Mono, the theme switch, and the language switch. At widths below 768px the market time SHALL be hidden and the theme and language switches SHALL move into the 更多 sheet. From 768px to 1179px the market time SHALL show the New York time only; at 1180px and above it SHALL show both times. While a page slot has content, the theme and language switches SHALL be icon-only below 1440px, keeping their accessible names. The top bar SHALL render a slot into which the current page can place its own controls through a shell context; when a page places nothing, the slot SHALL take no width. Below 768px, when the slot has content, the slot SHALL render as a second row of the top bar spanning its full width below the page title; at 768px and above the top bar SHALL stay a single row. The shell context SHALL also let the current page provide a market phase summary; when one is provided and the market time is visible, the clock SHALL show before the zone times a 6px status dot and a label made of the prefix 報告時 (zh-TW; en: "At report") and the value returned by `getMarketPhaseSummaryValue` in the interface language. From 768px to 1179px the label text SHALL be visually hidden (the dot stays) and SHALL remain in the clock group's accessible name, so the page slot fits in English and Chinese. The dot SHALL be `--market-up` for `intraday`, `--color-warning` for `premarket`, `lunch_break`, `closing_auction`, and `postmarket`, and `--muted-text` for any other phase. When the page clears the summary or the route changes, the label SHALL disappear. The top bar SHALL be opaque, using `--background`, with a 1px `--border` bottom edge.

#### Scenario: Market time uses both time zones

- **WHEN** the top bar renders at the instant 2026-11-16T09:54:00Z
- **THEN** it shows 美東 `04:54` and 台北 `17:54`

##### Example: Daylight saving boundary

| Instant (UTC) | 美東 | 台北 |
| ------------- | ---- | ---- |
| 2026-11-16T09:54:00Z | 04:54 | 17:54 |
| 2026-07-01T13:30:00Z | 09:30 | 21:30 |

#### Scenario: Top bar has no horizontal overflow at 360px

- **WHEN** any route is rendered at 360×780
- **THEN** `document.documentElement.scrollWidth` equals 360

#### Scenario: Phase label from the page

- **WHEN** the current page provides the market phase summary `{market: "us", phase: "premarket"}`, the interface language is zh-TW, and the viewport is 1440×900
- **THEN** the clock group shows 報告時 US · 盤前 with a `--color-warning` dot before the 美東 and 台北 times

##### Example: Phase dot color

| Phase | Dot token |
| ----- | --------- |
| `intraday` | `--market-up` |
| `premarket` | `--color-warning` |
| `postmarket` | `--color-warning` |
| `non_trading` | `--muted-text` |
| `unknown` | `--muted-text` |

#### Scenario: Compact clock on tablets

- **WHEN** a page provides a market phase summary and the viewport is 1024×768
- **THEN** the clock shows the phase dot and the 美東 time, does not show the 台北 time or the phase text, and the clock group's accessible name includes 報告時 US · 盤前

#### Scenario: Slot becomes a second row on phones

- **WHEN** a page places controls in the slot and the viewport is 390×844
- **THEN** the slot's top edge is below the page title's bottom edge, the slot spans the top bar's content width, and `document.documentElement.scrollWidth` equals 390
