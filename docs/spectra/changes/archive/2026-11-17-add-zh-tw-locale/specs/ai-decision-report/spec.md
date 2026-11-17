## ADDED Requirements

### Requirement: Traditional Chinese (Taiwan) report language

The system SHALL accept `REPORT_LANGUAGE=zh-TW` (case-insensitive; aliases `zh_tw`, `zh-hant`, `zh_hant`, `tw`) as a distinct report language. All decision logic, guardrails, and canonical mappings SHALL behave exactly as for `zh`; only the output script and terminology differ.

#### Scenario: Prompt requests Taiwan Traditional Chinese

- **WHEN** `REPORT_LANGUAGE=zh-TW` and a stock is analyzed
- **THEN** the LLM prompt's output-language directive instructs the model to write all text fields in Traditional Chinese using Taiwan financial terminology

#### Scenario: Deterministic text converted at output boundary

- **WHEN** `REPORT_LANGUAGE=zh-TW` and the report contains system-generated text (template headings, fallback reasons, integrity placeholders)
- **THEN** the saved analysis result, the rendered Markdown report, and every notification body contain that text converted by OpenCC `s2twp`

##### Example: Fallback reason conversion

- **GIVEN** `REPORT_LANGUAGE=zh-TW`
- **WHEN** the capital-flow fallback produces 资金流数据不可用
- **THEN** the stored and rendered text reads 資金流資料不可用

#### Scenario: Traditional LLM output still parses

- **WHEN** the LLM returns `operation_advice` as 觀望 or `trend_prediction` in Traditional characters
- **THEN** the canonical mapping resolves it to the same key as its Simplified form (觀望 → `watch`)

#### Scenario: Former alias behavior replaced

- **WHEN** `REPORT_LANGUAGE=zh-tw` was previously configured
- **THEN** reports are now produced in Traditional Chinese instead of Simplified Chinese

#### Scenario: Other languages unchanged

- **WHEN** `REPORT_LANGUAGE` is `zh`, `en`, or `ko`
- **THEN** prompts, parsing, and rendered output are byte-identical to the behavior before this change for the same LLM response
