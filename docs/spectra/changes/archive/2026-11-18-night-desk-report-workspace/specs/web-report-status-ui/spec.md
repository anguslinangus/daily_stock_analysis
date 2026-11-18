## MODIFIED Requirements

### Requirement: Report data status summary line

When a stock report carries an analysis context pack overview with at least one block, the web report view SHALL render a single collapsed summary line inside the core conclusion panel, directly below the conclusion sentence, so that it is visible on first load whichever report tab is selected. The line SHALL group every block into one of four tiers and show the count of each non-empty tier, derived from the overview's `blocks` array so that the tier counts sum to the number of blocks. Tier mapping SHALL be: `available` → ok; `fallback`, `stale`, `estimated`, `partial` → limited; `missing`, `fetch_failed`, and any unrecognized status → unavailable; `not_supported` → not applicable. The not-applicable tier SHALL use neutral styling and SHALL NOT be presented as a problem. The summary line SHALL NOT render status badges in danger styling; its single status indicator SHALL take its tone from `dataQuality.level` (`good` → success, `usable` → neutral, `limited` → warning, `poor` → danger), and when `dataQuality.level` is absent the tone SHALL be warning if any block is unavailable and neutral otherwise. When the overview is absent or has no blocks, the view SHALL render nothing for this component and the core conclusion panel SHALL end with the conclusion sentence.

#### Scenario: US stock report with fallback quote and missing chips

- **WHEN** a report is opened whose overview has blocks quote=`fallback`, daily_bars=`available`, technical=`partial`, chip=`missing`, fundamentals=`available`, news=`available` and `dataQuality.level`=`usable`
- **THEN** the core conclusion panel shows, below the conclusion sentence, one line reading the ok, limited and unavailable counts with a neutral status indicator and no danger-styled badge

##### Example: summary text per interface language

| Interface language | Report language | Summary text |
| ------------------ | --------------- | ------------ |
| `zh-TW` | `zh` | 分析資料：3 項正常・2 項有限制・1 項未取得 |
| `zh` | `zh` | 分析资料：3 项正常・2 项有限制・1 项未取得 |
| `zh-TW` | `en` | Data: 3 OK · 2 limited · 1 unavailable |

#### Scenario: Not supported block shown as not applicable

- **WHEN** a report's overview has chip=`not_supported` and all other blocks `available`
- **THEN** the summary line shows the ok count and a not-applicable count, and the status indicator is not warning or danger

#### Scenario: All blocks available

- **WHEN** every block in the overview is `available` and there are 6 blocks
- **THEN** the summary line reads that all 6 items are normal (zh-TW: 6 項全部正常)

#### Scenario: Overview missing

- **WHEN** a report has no analysis context pack overview or its `blocks` array is empty
- **THEN** no data status summary line is rendered and the core conclusion panel ends with the conclusion sentence

#### Scenario: Visible on a non-default tab

- **WHEN** the user selects the 原始資料 tab of a report whose overview has blocks
- **THEN** the data status summary line is still visible in the core conclusion panel
