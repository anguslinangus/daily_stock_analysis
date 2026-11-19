## ADDED Requirements

### Requirement: Web report Markdown carries no decorative emoji

The single-stock Markdown that `HistoryService.get_markdown_report` builds for the web report view and the share image SHALL contain no character matching `\p{Extended_Pictographic}` that the generator itself writes: headings, labels, table cells, the signal line, the bias and chip health cells, and the signal attribution lines SHALL use words only (for example `是`／`否` for the bullish alignment cell and the localized health word without a prefix symbol). Text copied verbatim from the stored LLM result (for example risk alert items) is outside this rule and is handled by the web renderer. Because this Markdown is rebuilt from the stored `raw_result` on every request, historical records SHALL also be served without generator emoji. Push notification output (`src/notification.py`, `templates/*.j2`) and the stored market review Markdown SHALL keep their current content.

#### Scenario: Rebuilt historical report

- **WHEN** `get_markdown_report` is called for a stored stock analysis record whose result has a reduce signal, intelligence with earnings outlook, risk alerts, catalysts, and latest news, and a full battle plan
- **THEN** the returned Markdown contains the headings 業績預期, 風險警報, 利多催化, 最新動態, and 核心結論 (in the record's report language) with no emoji before them, and the signal line reads 減碼 | 看空 without a colored circle

#### Scenario: Push notification unchanged

- **WHEN** the same reduce-signal result is rendered by `NotificationService` for a push notification
- **THEN** the notification text still contains the `🟠` signal emoji before the 減碼 signal text, exactly as before this change

### Requirement: Prompt keeps free text plain

The decision dashboard system prompts (`SYSTEM_PROMPT`, `LEGACY_DEFAULT_SYSTEM_PROMPT`, `SYSTEM_PROMPT_EN`, `LEGACY_DEFAULT_SYSTEM_PROMPT_EN` in `src/analyzer.py`) SHALL keep the `✅/⚠️/❌` prefix format for `battle_plan.action_checklist` items, because the web checklist parser and the push renderer read the state from it. Every prompt SHALL also instruct the model that all other free-text fields (for example `risk_alerts`, `positive_catalysts`, `latest_news`, `sentiment_summary`, `one_sentence`) SHALL state importance in words and SHALL NOT start with or contain emoji or decorative symbols. The instruction that risks be "醒目標出" SHALL be expressed as ordering by importance rather than visual marking.

#### Scenario: Prompt text

- **WHEN** the Chinese and English decision dashboard prompts are formatted for a US stock
- **THEN** each still contains the checklist example `✅/⚠️/❌ 检查项1` (or its English equivalent) and contains the plain-text rule for the other free-text fields
