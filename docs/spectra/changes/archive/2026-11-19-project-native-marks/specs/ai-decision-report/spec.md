## MODIFIED Requirements

### Requirement: Prompt keeps free text plain

The decision dashboard system prompts (`SYSTEM_PROMPT`, `LEGACY_DEFAULT_SYSTEM_PROMPT`, `SYSTEM_PROMPT_EN`, `LEGACY_DEFAULT_SYSTEM_PROMPT_EN` in `src/analyzer.py`), the two agent dashboard prompts in `src/agent/executor.py`, and the decision agent prompt in `src/agent/agents/decision_agent.py` SHALL ask for `battle_plan.action_checklist` items prefixed with one of the native marks `■` (pass), `□` (check), or `◆` (fail), and SHALL state that legend in the prompt. The `signal_type` example SHALL list plain words (`买入信号/持有观望/卖出信号/风险警告`, or `Buy Signal/Hold and Watch/Sell Signal/Risk Warning` in English) without emoji, and `_signal_to_signal_type` in `src/agent/orchestrator.py` SHALL return the same plain words. Every prompt SHALL instruct the model that all other free-text fields (for example `risk_alerts`, `positive_catalysts`, `latest_news`, `sentiment_summary`, `one_sentence`) SHALL state importance in words and SHALL NOT start with or contain emoji or decorative symbols, and risks SHALL be ordered by importance rather than visually marked. The full prompt text, including section headings, condition lists, and the data context assembled for the model, SHALL contain no character matched by `src.report_marks.EMOJI_RE`.

#### Scenario: Prompt text

- **WHEN** the Chinese and English decision dashboard prompts are formatted for a US stock
- **THEN** each contains the checklist example `■/□/◆ 检查项1` (or `■/□/◆ Check 1` in English), the legend for the three marks, the plain-text rule for the other free-text fields, and no character matched by `EMOJI_RE`

#### Scenario: Agent signal type

- **WHEN** `_signal_to_signal_type` maps `buy`, `hold`, `sell`, and an unknown value
- **THEN** it returns `买入信号`, `持有观望`, `卖出信号`, and `风险警告` with no emoji

## ADDED Requirements

### Requirement: Checklist item parsing accepts native marks, words, and legacy emoji

The backend SHALL provide `parse_checklist_item(text)` in `src/report_marks.py`, returning a state (`pass`, `check`, `fail`, or `none`) and the item body. It SHALL recognise, at the start of the item after optional `- ` and `**`, the native marks `■`/`□`/`◆` (with an optional following state label), the word prefixes 通过/通過/待查/不符/Pass/Check/Fail followed by `：`, `:` or a space, and the legacy emoji ✅ ✔ ☑ ✓ (pass), ⚠ (check), ❌ ✖ ✗ 🚨 ❗ (fail), with any variation selector. The body SHALL have the 检查项N： / 檢查項N： / Check N: prefix removed. Legacy emoji SHALL be written as escape sequences in source. Every backend consumer of `action_checklist` that needs a state (push renderers, `report_renderer` failed checks, share image) SHALL use this function.

#### Scenario: Equivalent prefixes

- **WHEN** `parse_checklist_item` receives each input in the example table
- **THEN** it returns the listed state and body

##### Example: prefix table

| Input | State | Body |
| ----- | ----- | ---- |
| `■ 检查项1：多头排列` | pass | 多头排列 |
| `◆ 不符 檢查項2：乖離率合理` | fail | 乖離率合理 |
| `□ Check 3: volume confirms` | check | volume confirms |
| `✅ 检查项1：多头排列` | pass | 多头排列 |
| `⚠️ 检查项3：量能配合` | check | 量能配合 |
| `- **❌ 检查项4：无重大利空**` | fail | 无重大利空 |
| `通過：籌碼健康` | pass | 籌碼健康 |
| `估值合理` | none | 估值合理 |
