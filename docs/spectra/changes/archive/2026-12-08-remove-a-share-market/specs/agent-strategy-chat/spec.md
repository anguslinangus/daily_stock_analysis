## MODIFIED Requirements

### Requirement: 工具呼叫迴圈

The system SHALL answer questions with a ReAct loop: call the LLM, run the tools it requests (realtime quote, daily K-line, trend analysis, moving averages, volume, patterns, market indices, news search, holdings, backtest summary, and so on), feed the results back to the LLM, for at most `AGENT_MAX_STEPS` (default 10) steps. The chip distribution, capital flow, and sector ranking tools SHALL NOT be registered, and the market indices tool SHALL accept the regions `hk`, `us`, `jp`, `kr`, and `tw` with default `us`.

#### Scenario: 超過步數

- **WHEN** the loop reaches the maximum steps without an answer
- **THEN** it returns an error that suggests raising `AGENT_MAX_STEPS`

#### Scenario: A-share tools are not offered

- **WHEN** the tool list sent to the LLM is built
- **THEN** it contains no `get_chip_distribution`, `get_capital_flow`, or `get_sector_rankings` tool, and the `get_market_indices` region enum is `hk, us, jp, kr, tw`
