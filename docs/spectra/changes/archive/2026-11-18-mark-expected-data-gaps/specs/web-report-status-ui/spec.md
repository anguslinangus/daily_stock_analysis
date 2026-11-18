## ADDED Requirements

### Requirement: Expected data source choices are not reported as degradation

The analysis context quote block SHALL be `fallback` when the quote has `fallback_from`, or when its `source` is `fallback` and its `source_role` is not `primary_for_market`; otherwise it SHALL be `available` (an explicit stale marker still takes precedence as `stale`). When the quote `source` is `fallback` and `source_provider` is present, the block source SHALL be the `source_provider` value. Each block of the persisted analysis context pack overview and of the history API response SHALL expose an optional `source_role` limited to `primary_for_market` or `fallback`, and any other or absent value SHALL be `null`. Overviews persisted before this field existed SHALL be returned and rendered with their stored statuses and counts unchanged, without reinterpretation by market or source. The web report data status summary SHALL render the resulting statuses through its existing tier mapping without frontend changes.

#### Scenario: New US report with expected sources

- **WHEN** a new report is produced for `PLTR` with Longbridge not configured, the YFinance quote succeeds, and no chip data exists
- **THEN** the overview quote block has status `available`, source `yfinance`, `source_role` `primary_for_market` and no `realtime_provider_fallback` warning, the chip block has status `not_supported`, and the summary line counts quote as OK and chip as not applicable

#### Scenario: Legacy quote artifact without source role

- **WHEN** the context builder receives a quote `{"source": "fallback", "price": 1870.0}` with no `source_role` and no `fallback_from`
- **THEN** the quote block status is `fallback` and its warnings contain `realtime_provider_fallback`

##### Example: quote block status decision

| `source` | `fallback_from` | `source_role` | Block status | Block source |
| -------- | --------------- | ------------- | ------------ | ------------ |
| `fallback` | absent | `primary_for_market` | `available` | value of `source_provider` |
| `fallback` | `longbridge` | `fallback` | `fallback` | value of `source_provider` |
| `fallback` | absent | absent | `fallback` | `fallback` |
| `akshare_em` | absent | `primary_for_market` | `available` | `akshare_em` |

#### Scenario: Stored overview without source role

- **WHEN** a report persisted before this change is opened whose overview has quote=`fallback` and chip=`missing` and no `source_role` on any block
- **THEN** the history API returns the overview with the same statuses and counts, every block `source_role` is `null`, and the summary line renders as it did before
