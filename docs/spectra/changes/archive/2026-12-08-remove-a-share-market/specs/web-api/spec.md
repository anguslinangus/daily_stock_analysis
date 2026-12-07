## ADDED Requirements

### Requirement: A-share writes are rejected

Every API request that creates or re-runs work for a stock (analysis, watchlist edits, alert rules, portfolio trades, decision signal creation, agent chat stock context) SHALL reject mainland A-share codes with HTTP 400 and the body `{"error_code": "unsupported_market_cn", "message": <message naming the code>}`. Request models SHALL NOT accept the market value `cn`; a request carrying it SHALL fail validation with HTTP 422. The Web client SHALL NOT offer `cn`, `CN`, or `BSE` as a market option and SHALL show the API message when the API rejects a code.

#### Scenario: Analyze an A-share code

- **WHEN** `POST /api/v1/analysis/analyze` is called with `stock_code` `600519`
- **THEN** the response is HTTP 400 with `error_code` `unsupported_market_cn` and no task is queued

#### Scenario: Web home input

- **WHEN** a user enters `600519` in the home analysis input and submits
- **THEN** the page shows the rejection message and no report is opened

### Requirement: Legacy A-share records stay readable

Response models SHALL keep accepting the stored market value `cn`. Reading analysis history, decision signals, portfolio accounts, positions, and trades that carry a mainland A-share code or market `cn` SHALL succeed and render; the Web client SHALL label such a market as 陸股（已停用） in zh-TW, 陆股（已停用） in zh, and `CN (retired)` in en. Re-analysing, adding trades to a `cn` account, or creating a new record for such a code SHALL be rejected as defined in "A-share writes are rejected". Deleting such records SHALL remain allowed. No stored row SHALL be migrated or deleted by this change.

#### Scenario: Open a stored A-share report

- **WHEN** the history detail for a stored `600519` analysis is requested
- **THEN** the response is HTTP 200 with the stored content, and the Web report page renders it

#### Scenario: Legacy cn account

- **WHEN** the portfolio page loads with a stored account whose market is `cn`
- **THEN** the account is listed with the retired market label, its positions are shown with CNY values and base currency equivalents, and the add-trade action for it is disabled

#### Scenario: Legacy cn decision signal

- **WHEN** the decision signal list contains a stored signal with market `cn`
- **THEN** it is listed with the retired market label and the market filter offers no `cn` option
