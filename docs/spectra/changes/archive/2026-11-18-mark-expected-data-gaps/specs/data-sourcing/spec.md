## ADDED Requirements

### Requirement: Chip distribution market support

The system SHALL treat chip distribution as supported only for markets in a single support set, which currently contains only `cn`. When the analysis target's market is known and not in that set, the stock analysis pipeline SHALL NOT call the chip distribution fetcher and SHALL record `chip_not_supported: true` in the analysis artifacts metadata, so that the analysis context chip block reports `not_supported` with missing reason `chip_not_supported` instead of `missing`. When the market is `cn` or cannot be determined, the pipeline SHALL keep the existing behavior: call the fetcher, and leave `chip_not_supported` absent from the metadata, so a missing result stays `missing` with reason `chip_distribution_missing`.

#### Scenario: US stock skips chip fetch and is marked not supported

- **WHEN** a US stock such as `PLTR` is analysed and no chip data exists
- **THEN** the chip distribution fetcher is not called, the artifacts metadata contains `chip_not_supported: true`, and the chip block has status `not_supported` with missing reason `chip_not_supported`

#### Scenario: A-share keeps existing chip behavior

- **WHEN** A-share `600519` is analysed and every chip fetcher returns no data
- **THEN** the chip distribution fetcher is called, the artifacts metadata equals `{"query_id": ..., "trigger_source": ...}` without `chip_not_supported`, and the chip block has status `missing` with missing reason `chip_distribution_missing`

##### Example: support decision by market

| Market | Fetcher called | `chip_not_supported` in metadata | Chip block status when no data |
| ------ | -------------- | -------------------------------- | ------------------------------ |
| `cn` | yes | absent | `missing` |
| `None` (unrecognized) | yes | absent | `missing` |
| `us` | no | `true` | `not_supported` |
| `hk` | no | `true` | `not_supported` |
| `tw` | no | `true` | `not_supported` |

#### Scenario: Agent path marks unsupported market

- **WHEN** a US stock is analysed through the agent pipeline and its initial context has no chip distribution
- **THEN** the agent analysis artifacts metadata contains `chip_not_supported: true`

### Requirement: Realtime quote source role

Every realtime quote returned by the data fetcher manager SHALL carry a `source_role` field derived only from `fallback_from`: `fallback` when `fallback_from` is set, and `primary_for_market` otherwise. A quote obtained through a named fetcher SHALL also carry `source_provider`, the fetcher's realtime token (for example `yfinance`, `longbridge`, `akshare_hk`), and field supplementation from another fetcher SHALL NOT overwrite it. The existing `source` value of each provider SHALL remain unchanged.

#### Scenario: YFinance is the expected US primary

- **WHEN** Longbridge is not configured and the YFinance quote for `PLTR` succeeds
- **THEN** the returned quote has `fallback_from` absent, `source_role` equal to `primary_for_market`, `source_provider` equal to `yfinance`, and `source` still equal to `fallback`

#### Scenario: Real degradation after primary failure

- **WHEN** Longbridge is configured as the US primary, its quote fails, and YFinance supplies the quote
- **THEN** the returned quote has `fallback_from` equal to `longbridge`, `source_role` equal to `fallback`, and `source_provider` equal to `yfinance`
