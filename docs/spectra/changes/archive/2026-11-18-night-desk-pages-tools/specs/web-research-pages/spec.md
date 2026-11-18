## ADDED Requirements

### Requirement: Portfolio risk flags mark only active risk

Each portfolio risk flag row SHALL show a status dot and the flag name on the left and the flag value as a right-aligned `data-figure` on the right, with its detail as a subline, and SHALL NOT render a status badge. Only rows whose tone is `warning` or `danger` SHALL add a 12px status word after the name (注意 for warning and 警示 for danger in `zh-TW`) in the warning or destructive text color without a background fill. A row whose tone is `neutral` SHALL show a `--muted-text` em dash — as its value. Rows SHALL be ordered danger, warning, success, neutral, keeping the original order within a tone.

#### Scenario: Ordering and status words

- **WHEN** the risk flags have tones success, danger, neutral, and warning in that original order
- **THEN** the rows render in the order danger, warning, success, neutral, only the danger and warning rows have a status word, and no row contains a Badge element

##### Example: flag rows

| Original order (key: tone) | Rendered order | Status word | Value of neutral row |
|---|---|---|---|
| drawdown: success, stopLoss: danger, basis: neutral, aiRisk: warning | stopLoss, aiRisk, drawdown, basis | stopLoss 警示, aiRisk 注意 | — |
| drawdown: success, basis: success | drawdown, basis | none | n/a |
