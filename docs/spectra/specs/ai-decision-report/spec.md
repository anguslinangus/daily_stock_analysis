# ai-decision-report Specification

## Purpose

定義 LLM 產生的「決策儀表盤」報告結構、模型 fallback 與完整性檢查規則。實作位於 `src/analyzer.py`（`GeminiAnalyzer`、`AnalysisResult`）、`src/llm/`、`templates/`、`src/formatters.py`。

## Requirements

### Requirement: 決策儀表盤結構

Every stock analysis result SHALL contain `sentiment_score` (0–100), `trend_prediction`, `operation_advice`, `decision_type` (buy/hold/sell), `confidence_level`, and a `dashboard` object with `core_conclusion` (one-line conclusion, signal type, holding/flat advice), `data_perspective` (trend, price levels, volume), `intelligence` (latest news, `risk_alerts[]`, `positive_catalysts[]`), and `battle_plan` (`sniper_points`: ideal buy, secondary buy, stop loss, take profit; position strategy; action checklist). New results SHALL NOT contain `data_perspective.chip_structure`; the field SHALL stay optional in the schema so stored results that have it still parse and render.

#### Scenario: 產出完整報告

- **WHEN** the LLM returns valid JSON
- **THEN** the result contains all the fields above, including the four price levels, and is stored in `analysis_history`

#### Scenario: Stored chip section still renders

- **WHEN** a stored result whose `data_perspective` has `chip_structure` is opened in history
- **THEN** it parses without error and its chip section is shown as stored

---
### Requirement: 完整性檢查與重試

系統 SHALL 檢查報告必要欄位：評分、操作建議、分析摘要、一句話結論、`risk_alerts` 為陣列；`decision_type` 為 buy 或 hold 時 SHALL 有停損價。缺漏時 SHALL 重試最多 `REPORT_INTEGRITY_RETRY` 次，仍缺則以佔位值補齊。

#### Scenario: 缺停損價

- **WHEN** 決策為 buy 但未給停損價
- **THEN** 系統重新請求 LLM；重試用盡後填入佔位值

---
### Requirement: LLM 模型 fallback

系統 SHALL 依序嘗試 `[LITELLM_MODEL] + LITELLM_FALLBACK_MODELS`；每個模型先試串流，再試非串流。空回應或無效 JSON 視為該模型失敗並換下一個。

#### Scenario: 主模型失敗

- **WHEN** 主模型逾時或回傳無效 JSON
- **THEN** 系統改用下一個 fallback 模型

#### Scenario: 未設定任何金鑰

- **WHEN** 沒有可用的 LLM API Key
- **THEN** 結果 `success=False`，評分 50、建議 hold、信心 low

---
### Requirement: 決策護欄後處理

After parsing the LLM response the system SHALL apply, in order: price-level completion, structure stabilisation, phase decision guardrail, and daily market context guardrail. Chip availability normalisation SHALL NOT run.

#### Scenario: 護欄調整

- **WHEN** the LLM advice clearly conflicts with the technical structure or the market context
- **THEN** the guardrail adjusts the decision by its rules and keeps the reason

---
### Requirement: 報告渲染

系統 SHALL 依 `report_type` 產生報告：`brief` 產生精簡版，其他產生完整儀表盤版；啟用 `report_renderer_enabled` 時使用 `templates/` 下的 Jinja 模板。

#### Scenario: 精簡報告

- **WHEN** `report_type=brief`
- **THEN** 系統產生精簡版報告而非完整儀表盤

---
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

<!-- @trace
source: add-zh-tw-locale
updated: 2026-11-17
code:
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
  - apps/dsa-web/src/i18n/zhTwInline.generated.ts
  - apps/dsa-web/src/components/report/ReportNews.tsx
  - apps/dsa-web/src/components/report/ReportSummary.tsx
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - .spectra.yaml
  - apps/dsa-web/src/components/report/ReportDiagnostics.tsx
  - apps/dsa-web/package.json
  - .agents/skills/spectra-apply/SKILL.md
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - src/core/pipeline.py
  - apps/dsa-web/src/locales/reportComponents.ts
  - .agents/skills/spectra-propose/SKILL.md
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - api/v1/endpoints/history.py
  - .agents/skills/spectra-discuss/SKILL.md
  - src/report_language.py
  - docs/CHANGELOG.md
  - .agents/skills/spectra-ingest/SKILL.md
  - apps/dsa-web/src/pages/TokenUsagePage.tsx
  - apps/dsa-web/src/utils/marketPhase.zhTW.generated.ts
  - src/services/history_service.py
  - .agents/skills/spectra-verify/SKILL.md
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - src/services/analysis_service.py
  - src/storage.py
  - api/v1/endpoints/analysis.py
  - .agents/skills/spectra-audit/SKILL.md
  - requirements.txt
  - .agents/skills/spectra-review/SKILL.md
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/settings/SettingsField.tsx
  - apps/dsa-web/src/i18n/pickText.ts
  - apps/dsa-web/src/utils/uiLanguage.ts
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - AGENTS.md
  - apps/dsa-web/src/locales/settingsHelp.ts
  - src/config.py
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - src/analyzer.py
  - src/core/config_registry.py
  - api/v1/schemas/analysis.py
  - apps/dsa-web/src/contexts/UiLanguageContext.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - src/core/market_review.py
  - .agents/skills/spectra-debug/SKILL.md
  - .agents/skills/spectra-commit/SKILL.md
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - .agents/skills/spectra-drift/SKILL.md
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/ChatPage.tsx
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/components/report/ShareImageButton.tsx
  - apps/dsa-web/src/components/report/ReportDetails.tsx
  - .env.example
  - apps/dsa-web/src/components/report/MarketStructureCard.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
  - docs/full-guide_EN.md
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/components/settings/NotificationTestPanel.tsx
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - docs/full-guide.md
  - src/report_language_zh_tw.py
  - .agents/skills/spectra-archive/SKILL.md
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/notification.py
  - apps/dsa-web/src/utils/marketPhase.ts
  - src/agent/orchestrator.py
  - .agents/skills/spectra-analyze/SKILL.md
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/scripts/generate-zh-tw.mjs
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx
tests:
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - tests/test_analysis_history.py
  - apps/dsa-web/src/utils/__tests__/uiLanguage.test.ts
  - tests/test_system_config_service.py
  - apps/dsa-web/src/components/settings/__tests__/NotificationTestPanel.test.tsx
  - apps/dsa-web/src/utils/__tests__/marketPhase.test.ts
  - apps/dsa-web/src/locales/settingsHelp.test.ts
  - apps/dsa-web/src/contexts/__tests__/UiLanguageContext.test.tsx
  - apps/dsa-web/src/i18n/__tests__/zhTw.test.ts
  - apps/dsa-web/tests/system_config_i18n.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/components/i18n/__tests__/UiLanguageToggle.test.tsx
  - tests/test_report_language_prompt_directives.py
  - tests/test_report_language_zh_tw.py
  - apps/dsa-web/src/i18n/__tests__/pickText.test.ts
  - apps/dsa-web/src/utils/__tests__/reportLanguage.test.ts
-->

---
### Requirement: Web report Markdown carries no decorative emoji

The single-stock Markdown that `HistoryService.get_markdown_report` builds for the web report view and the share image SHALL contain no character matching `\p{Extended_Pictographic}` that the generator itself writes: headings, labels, table cells, the signal line, the bias and chip health cells, and the signal attribution lines SHALL use words only (for example `是`／`否` for the bullish alignment cell and the localized health word without a prefix symbol). Text copied verbatim from the stored LLM result (for example risk alert items) is outside this rule and is handled by the web renderer. Because this Markdown is rebuilt from the stored `raw_result` on every request, historical records SHALL also be served without generator emoji. Push notification output (`src/notification.py`, `templates/*.j2`) and the stored market review Markdown SHALL keep their current content.

#### Scenario: Rebuilt historical report

- **WHEN** `get_markdown_report` is called for a stored stock analysis record whose result has a reduce signal, intelligence with earnings outlook, risk alerts, catalysts, and latest news, and a full battle plan
- **THEN** the returned Markdown contains the headings 業績預期, 風險警報, 利多催化, 最新動態, and 核心結論 (in the record's report language) with no emoji before them, and the signal line reads 減碼 | 看空 without a colored circle

#### Scenario: Push notification unchanged

- **WHEN** the same reduce-signal result is rendered by `NotificationService` for a push notification
- **THEN** the notification text still contains the `🟠` signal emoji before the 減碼 signal text, exactly as before this change


<!-- @trace
source: report-native-marks
updated: 2026-11-19
code:
  - apps/dsa-web/src/components/report/EntryChecklistPanel.tsx
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - apps/dsa-web/src/utils/reportMarks.ts
  - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
  - src/services/history_service.py
  - apps/dsa-web/src/components/report/ReportMarkdownBody.tsx
  - docs/CHANGELOG.md
  - src/agent/agents/decision_agent.py
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - src/agent/executor.py
  - apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx
  - apps/dsa-web/src/components/common/index.ts
  - apps/dsa-web/src/components/common/StatusMark.tsx
  - apps/dsa-web/src/components/common/Input.tsx
  - apps/dsa-web/src/index.css
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/utils/reportDesk.ts
  - docs/web-design-system.md
  - src/analyzer.py
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/report/ReportPlanPanel.tsx
  - apps/dsa-web/src/utils/reportLanguage.ts
tests:
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownBody.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - tests/test_analysis_history.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownPanel.test.tsx
  - apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/src/components/common/__tests__/StatusMark.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/tests/ui_governance.test.ts
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Prompt keeps free text plain

The decision dashboard system prompts (`SYSTEM_PROMPT`, `LEGACY_DEFAULT_SYSTEM_PROMPT`, `SYSTEM_PROMPT_EN`, `LEGACY_DEFAULT_SYSTEM_PROMPT_EN` in `src/analyzer.py`), the two agent dashboard prompts in `src/agent/executor.py`, and the decision agent prompt in `src/agent/agents/decision_agent.py` SHALL ask for `battle_plan.action_checklist` items prefixed with one of the native marks `■` (pass), `□` (check), or `◆` (fail), and SHALL state that legend in the prompt. The `signal_type` example SHALL list plain words (`买入信号/持有观望/卖出信号/风险警告`, or `Buy Signal/Hold and Watch/Sell Signal/Risk Warning` in English) without emoji, and `_signal_to_signal_type` in `src/agent/orchestrator.py` SHALL return the same plain words. Every prompt SHALL instruct the model that all other free-text fields (for example `risk_alerts`, `positive_catalysts`, `latest_news`, `sentiment_summary`, `one_sentence`) SHALL state importance in words and SHALL NOT start with or contain emoji or decorative symbols, and risks SHALL be ordered by importance rather than visually marked. The full prompt text, including section headings, condition lists, and the data context assembled for the model, SHALL contain no character matched by `src.report_marks.EMOJI_RE`.

#### Scenario: Prompt text

- **WHEN** the Chinese and English decision dashboard prompts are formatted for a US stock
- **THEN** each contains the checklist example `■/□/◆ 检查项1` (or `■/□/◆ Check 1` in English), the legend for the three marks, the plain-text rule for the other free-text fields, and no character matched by `EMOJI_RE`

#### Scenario: Agent signal type

- **WHEN** `_signal_to_signal_type` maps `buy`, `hold`, `sell`, and an unknown value
- **THEN** it returns `买入信号`, `持有观望`, `卖出信号`, and `风险警告` with no emoji


<!-- @trace
source: project-native-marks
updated: 2026-11-19
code:
  - src/report_language_zh_tw.py
  - src/analyzer.py
  - README.md
  - src/notification_sender/email_sender.py
  - tests/fixtures/push_golden/template_markdown.en.md
  - bot/commands/analyze.py
  - templates/report_brief.j2
  - tests/fixtures/push_golden/telegram.zh.md
  - docs/full-guide_EN.md
  - src/notification_sender/gotify_sender.py
  - apps/dsa-web/src/utils/reportMarks.ts
  - bot/commands/chat.py
  - src/agent/agents/decision_agent.py
  - .github/workflows/network-smoke.yml
  - scripts/generate_stock_index.py
  - tests/fixtures/checklist_prefix_cases.json
  - src/notification.py
  - bot/report_text.py
  - docs/notifications.md
  - src/notification_sender/ntfy_sender.py
  - scripts/check_env.py
  - src/services/empty_news.py
  - .github/workflows/00-daily-analysis.yml
  - src/services/report_renderer.py
  - tests/fixtures/push_samples.py
  - bot/models.py
  - docs/README_CHT.md
  - src/share_image.py
  - .github/scripts/ai_review.py
  - tests/fixtures/push_golden/dashboard_report.md
  - scripts/generate_index_from_csv.py
  - src/agent/executor.py
  - templates/_macros.j2
  - docs/CONTRIBUTING_EN.md
  - tests/fixtures/push_golden/telegram.en.md
  - docs/FAQ.md
  - src/core/pipeline.py
  - src/notification_sender/custom_webhook_sender.py
  - src/notification_sender/serverchan3_sender.py
  - docs/full-guide.md
  - docs/share-images.md
  - src/report_language.py
  - tests/fixtures/push_golden/wechat_summary.md
  - src/agent/events.py
  - .github/ISSUE_TEMPLATE/bug_report.md
  - bot/commands/help.py
  - main.py
  - src/services/social_sentiment_service.py
  - docs/DEPLOY_EN.md
  - templates/report_wechat.j2
  - tests/fixtures/push_golden/single_stock_report.md
  - tests/fixtures/push_golden/daily_report.md
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - docs/FAQ_EN.md
  - docs/web-design-system.md
  - src/notification_sender/feishu_sender.py
  - templates/report_markdown.j2
  - docs/DEPLOY.md
  - bot/commands/ask.py
  - src/market_analyzer.py
  - src/stock_analyzer.py
  - tests/fixtures/push_golden/template_brief.md
  - bot/commands/market.py
  - .github/ISSUE_TEMPLATE/config.yml
  - .github/workflows/pr-review.yml
  - docs/data-source-stability.md
  - src/storage.py
  - src/report_marks.py
  - .github/workflows/ci.yml
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - .github/release.yml
  - src/formatters.py
  - bot/commands/history.py
  - scripts/test.sh
  - src/notification_sender/pushover_sender.py
  - bot/commands/strategies.py
  - docs/CHANGELOG.md
  - docs/README_EN.md
  - bot/commands/research.py
  - tests/fixtures/push_golden/brief_report.md
  - src/agent/orchestrator.py
  - bot/commands/status.py
  - tests/fixtures/push_golden/template_markdown.zh.md
  - src/agent/agents/portfolio_agent.py
  - src/notification_sender/pushplus_sender.py
  - tests/fixtures/push_golden/template_wechat.md
  - bot/commands/batch.py
  - tests/fixtures/push_golden/wechat_dashboard.md
  - data_provider/__init__.py
  - api/v1/schemas/history.py
  - .github/workflows/stale.yml
  - docs/CONTRIBUTING.md
  - src/search_service.py
  - .agents/skills/spectra-archive/SKILL.md
  - tests/fixtures/push_golden/template_markdown.zh-TW.md
  - src/core/market_review.py
tests:
  - tests/test_main_portfolio.py
  - tests/test_multi_agent.py
  - tests/test_decision_stability.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_report_renderer.py
  - tests/test_llm_usage.py
  - apps/dsa-web/tests/checklist_prefix_cases.test.ts
  - tests/test_analysis_history.py
  - tests/test_report_marks.py
  - tests/agent/test_runtime_facts.py
  - tests/test_notification_empty_news_disclosure.py
  - tests/test_notification.py
  - tests/test_bot_market_command.py
  - tests/test_ci_workflow_contract.py
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - tests/test_formatters.py
  - tests/test_ask_command.py
  - tests/test_smoke_bot_index_entry.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - tests/test_market_review.py
  - tests/test_report_language.py
  - tests/test_pipeline_index_targets.py
  - tests/test_no_emoji_governance.py
  - tests/test_agent_executor.py
  - tests/test_market_analyzer_generate_text.py
  - tests/test_report_language_fallbacks_ko.py
  - tests/test_check_env_output.py
  - tests/test_feishu_stream.py
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalDisplay.test.tsx
  - tests/test_notification_sender.py
  - tests/test_analysis_api_contract.py
  - tests/test_main_schedule_mode.py
  - tests/test_market_review_plain_text.py
  - tests/test_push_golden_output.py
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - tests/test_bot_status_command.py
  - tests/test_report_schema.py
  - tests/test_bot_analyze_command.py
  - tests/test_share_image.py
-->

---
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

<!-- @trace
source: project-native-marks
updated: 2026-11-19
code:
  - src/report_language_zh_tw.py
  - src/analyzer.py
  - README.md
  - src/notification_sender/email_sender.py
  - tests/fixtures/push_golden/template_markdown.en.md
  - bot/commands/analyze.py
  - templates/report_brief.j2
  - tests/fixtures/push_golden/telegram.zh.md
  - docs/full-guide_EN.md
  - src/notification_sender/gotify_sender.py
  - apps/dsa-web/src/utils/reportMarks.ts
  - bot/commands/chat.py
  - src/agent/agents/decision_agent.py
  - .github/workflows/network-smoke.yml
  - scripts/generate_stock_index.py
  - tests/fixtures/checklist_prefix_cases.json
  - src/notification.py
  - bot/report_text.py
  - docs/notifications.md
  - src/notification_sender/ntfy_sender.py
  - scripts/check_env.py
  - src/services/empty_news.py
  - .github/workflows/00-daily-analysis.yml
  - src/services/report_renderer.py
  - tests/fixtures/push_samples.py
  - bot/models.py
  - docs/README_CHT.md
  - src/share_image.py
  - .github/scripts/ai_review.py
  - tests/fixtures/push_golden/dashboard_report.md
  - scripts/generate_index_from_csv.py
  - src/agent/executor.py
  - templates/_macros.j2
  - docs/CONTRIBUTING_EN.md
  - tests/fixtures/push_golden/telegram.en.md
  - docs/FAQ.md
  - src/core/pipeline.py
  - src/notification_sender/custom_webhook_sender.py
  - src/notification_sender/serverchan3_sender.py
  - docs/full-guide.md
  - docs/share-images.md
  - src/report_language.py
  - tests/fixtures/push_golden/wechat_summary.md
  - src/agent/events.py
  - .github/ISSUE_TEMPLATE/bug_report.md
  - bot/commands/help.py
  - main.py
  - src/services/social_sentiment_service.py
  - docs/DEPLOY_EN.md
  - templates/report_wechat.j2
  - tests/fixtures/push_golden/single_stock_report.md
  - tests/fixtures/push_golden/daily_report.md
  - apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx
  - docs/FAQ_EN.md
  - docs/web-design-system.md
  - src/notification_sender/feishu_sender.py
  - templates/report_markdown.j2
  - docs/DEPLOY.md
  - bot/commands/ask.py
  - src/market_analyzer.py
  - src/stock_analyzer.py
  - tests/fixtures/push_golden/template_brief.md
  - bot/commands/market.py
  - .github/ISSUE_TEMPLATE/config.yml
  - .github/workflows/pr-review.yml
  - docs/data-source-stability.md
  - src/storage.py
  - src/report_marks.py
  - .github/workflows/ci.yml
  - apps/dsa-web/src/utils/remarkReportMarks.ts
  - .github/release.yml
  - src/formatters.py
  - bot/commands/history.py
  - scripts/test.sh
  - src/notification_sender/pushover_sender.py
  - bot/commands/strategies.py
  - docs/CHANGELOG.md
  - docs/README_EN.md
  - bot/commands/research.py
  - tests/fixtures/push_golden/brief_report.md
  - src/agent/orchestrator.py
  - bot/commands/status.py
  - tests/fixtures/push_golden/template_markdown.zh.md
  - src/agent/agents/portfolio_agent.py
  - src/notification_sender/pushplus_sender.py
  - tests/fixtures/push_golden/template_wechat.md
  - bot/commands/batch.py
  - tests/fixtures/push_golden/wechat_dashboard.md
  - data_provider/__init__.py
  - api/v1/schemas/history.py
  - .github/workflows/stale.yml
  - docs/CONTRIBUTING.md
  - src/search_service.py
  - .agents/skills/spectra-archive/SKILL.md
  - tests/fixtures/push_golden/template_markdown.zh-TW.md
  - src/core/market_review.py
tests:
  - tests/test_main_portfolio.py
  - tests/test_multi_agent.py
  - tests/test_decision_stability.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_report_renderer.py
  - tests/test_llm_usage.py
  - apps/dsa-web/tests/checklist_prefix_cases.test.ts
  - tests/test_analysis_history.py
  - tests/test_report_marks.py
  - tests/agent/test_runtime_facts.py
  - tests/test_notification_empty_news_disclosure.py
  - tests/test_notification.py
  - tests/test_bot_market_command.py
  - tests/test_ci_workflow_contract.py
  - apps/dsa-web/src/utils/__tests__/remarkReportMarks.test.ts
  - tests/test_formatters.py
  - tests/test_ask_command.py
  - tests/test_smoke_bot_index_entry.py
  - tests/test_analyzer_prompt_plain_text.py
  - apps/dsa-web/src/components/report/__tests__/ReportPlanPanel.test.tsx
  - tests/test_market_review.py
  - tests/test_report_language.py
  - tests/test_pipeline_index_targets.py
  - tests/test_no_emoji_governance.py
  - tests/test_agent_executor.py
  - tests/test_market_analyzer_generate_text.py
  - tests/test_report_language_fallbacks_ko.py
  - tests/test_check_env_output.py
  - tests/test_feishu_stream.py
  - apps/dsa-web/src/components/decision-signals/__tests__/DecisionSignalDisplay.test.tsx
  - tests/test_notification_sender.py
  - tests/test_analysis_api_contract.py
  - tests/test_main_schedule_mode.py
  - tests/test_market_review_plain_text.py
  - tests/test_push_golden_output.py
  - apps/dsa-web/src/utils/__tests__/reportMarks.test.ts
  - tests/test_bot_status_command.py
  - tests/test_report_schema.py
  - tests/test_bot_analyze_command.py
  - tests/test_share_image.py
-->
