## MODIFIED Requirements

### Requirement: 多維度情報蒐集

The main analysis flow SHALL collect up to 5 dimensions through `search_comprehensive_intel`: latest news, market analysis, risk check, earnings, and industry; each dimension keeps 3 results and dimensions rotate providers. The A-share announcement dimension SHALL NOT be collected.

#### Scenario: No announcement dimension

- **WHEN** a US stock such as `AAPL` is analysed
- **THEN** the intel contains no announcement dimension and no query targets A-share announcement sites

#### Scenario: 美股社群情緒

- **WHEN** a US stock is analysed and the social sentiment API is configured
- **THEN** the system appends Reddit / X / Polymarket sentiment to the news context

### Requirement: 新鮮度與查詢語言

The system SHALL filter old news by `NEWS_MAX_AGE_DAYS` and the investment horizon (ultra-short 1 day, short 3 days, medium 7 days, long 30 days). Queries SHALL keep the existing per-market query rules for hk, us, jp, kr, and tw stocks (foreign stocks query by English name); the rule that A-shares query by Chinese name SHALL be removed and no query SHALL assume a mainland A-share.

#### Scenario: 過濾後無結果

- **WHEN** a provider succeeds but every result is filtered out
- **THEN** the search returns success with empty results and `provider="Filtered"`

#### Scenario: 全部失敗

- **WHEN** every provider fails
- **THEN** the search returns `success=False` and `provider="None"`
