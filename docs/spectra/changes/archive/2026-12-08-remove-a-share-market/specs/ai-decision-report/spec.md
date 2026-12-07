## MODIFIED Requirements

### Requirement: 決策儀表盤結構

Every stock analysis result SHALL contain `sentiment_score` (0–100), `trend_prediction`, `operation_advice`, `decision_type` (buy/hold/sell), `confidence_level`, and a `dashboard` object with `core_conclusion` (one-line conclusion, signal type, holding/flat advice), `data_perspective` (trend, price levels, volume), `intelligence` (latest news, `risk_alerts[]`, `positive_catalysts[]`), and `battle_plan` (`sniper_points`: ideal buy, secondary buy, stop loss, take profit; position strategy; action checklist). New results SHALL NOT contain `data_perspective.chip_structure`; the field SHALL stay optional in the schema so stored results that have it still parse and render.

#### Scenario: 產出完整報告

- **WHEN** the LLM returns valid JSON
- **THEN** the result contains all the fields above, including the four price levels, and is stored in `analysis_history`

#### Scenario: Stored chip section still renders

- **WHEN** a stored result whose `data_perspective` has `chip_structure` is opened in history
- **THEN** it parses without error and its chip section is shown as stored

### Requirement: 決策護欄後處理

After parsing the LLM response the system SHALL apply, in order: price-level completion, structure stabilisation, phase decision guardrail, and daily market context guardrail. Chip availability normalisation SHALL NOT run.

#### Scenario: 護欄調整

- **WHEN** the LLM advice clearly conflicts with the technical structure or the market context
- **THEN** the guardrail adjusts the decision by its rules and keeps the reason
