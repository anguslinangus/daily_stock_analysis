# ai-decision-report Specification

## Purpose

定義 LLM 產生的「決策儀表盤」報告結構、模型 fallback 與完整性檢查規則。實作位於 `src/analyzer.py`（`GeminiAnalyzer`、`AnalysisResult`）、`src/llm/`、`templates/`、`src/formatters.py`。

## Requirements

### Requirement: 決策儀表盤結構

每份個股分析結果 SHALL 包含：`sentiment_score`（0–100）、`trend_prediction`、`operation_advice`、`decision_type`（buy/hold/sell）、`confidence_level`，以及 `dashboard` 物件，含 `core_conclusion`（一句話結論、信號類型、持倉/空倉建議）、`data_perspective`（趨勢、價位、量能、籌碼）、`intelligence`（最新消息、`risk_alerts[]`、`positive_catalysts[]`）、`battle_plan`（`sniper_points`：理想買點、次佳買點、停損、停利；倉位策略；操作檢查清單）。

#### Scenario: 產出完整報告

- **WHEN** LLM 成功回傳有效 JSON
- **THEN** 結果包含上述全部欄位並存入 `analysis_history`，含四個點位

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

系統 SHALL 在解析 LLM 回應後依序套用：籌碼可用性正規化、價位補齊、結構穩定化、階段決策護欄、每日大盤情境護欄。

#### Scenario: 護欄調整

- **WHEN** LLM 建議與技術結構或大盤情境明顯衝突
- **THEN** 護欄依規則調整決策並保留原因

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
  - tests/test_notification_output_unchanged.py
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->

---
### Requirement: Prompt keeps free text plain

The decision dashboard system prompts (`SYSTEM_PROMPT`, `LEGACY_DEFAULT_SYSTEM_PROMPT`, `SYSTEM_PROMPT_EN`, `LEGACY_DEFAULT_SYSTEM_PROMPT_EN` in `src/analyzer.py`) SHALL keep the `✅/⚠️/❌` prefix format for `battle_plan.action_checklist` items, because the web checklist parser and the push renderer read the state from it. Every prompt SHALL also instruct the model that all other free-text fields (for example `risk_alerts`, `positive_catalysts`, `latest_news`, `sentiment_summary`, `one_sentence`) SHALL state importance in words and SHALL NOT start with or contain emoji or decorative symbols. The instruction that risks be "醒目標出" SHALL be expressed as ordering by importance rather than visual marking.

#### Scenario: Prompt text

- **WHEN** the Chinese and English decision dashboard prompts are formatted for a US stock
- **THEN** each still contains the checklist example `✅/⚠️/❌ 检查项1` (or its English equivalent) and contains the plain-text rule for the other free-text fields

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
  - tests/test_notification_output_unchanged.py
  - apps/dsa-web/src/components/report/__tests__/ReportMarkdownDrawer.test.tsx
-->