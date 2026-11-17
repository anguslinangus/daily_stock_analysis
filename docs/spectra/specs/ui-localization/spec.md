# ui-localization Specification

## Purpose

Defines which interface languages the DSA Web workspace supports, how the initial language is chosen, how the choice persists, and where Traditional Chinese (Taiwan) text comes from. It exists so Taiwan users get a Traditional Chinese interface with Taiwan terminology without breaking the existing Simplified Chinese and English interfaces.

## Requirements

### Requirement: Supported interface languages

The Web workspace SHALL support exactly three interface languages: `zh` (Simplified Chinese), `zh-TW` (Traditional Chinese, Taiwan), and `en` (English). The language toggle SHALL let the user switch among all three.

#### Scenario: Switch to Traditional Chinese

- **WHEN** the user selects 繁體 in the language toggle
- **THEN** all navigation labels, page titles, buttons, and status cards render in Traditional Chinese with Taiwan terminology

#### Scenario: Existing languages unchanged

- **WHEN** the user selects `zh` or `en`
- **THEN** every text renders exactly as it did before this change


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
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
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
  - apps/dsa-web/src/components/common/ScoreGauge.tsx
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
### Requirement: Initial language selection

The Web workspace SHALL choose the initial language in this order: the stored preference under localStorage key `dsa.uiLanguage`; otherwise the first browser language that maps to a supported language; otherwise `zh-TW`. Browser languages `zh-TW`, `zh-HK`, `zh-MO`, and any `zh-Hant*` SHALL map to `zh-TW`; `zh-CN`, `zh-SG`, and `zh-Hans*` SHALL map to `zh`; a bare `zh` SHALL map to `zh-TW`; `en*` SHALL map to `en`.

#### Scenario: Taiwan browser on first visit

- **WHEN** a user with browser language `zh-TW` opens the workspace with no stored preference
- **THEN** the interface renders in `zh-TW`

##### Example: Browser language mapping

| navigator.languages | Stored value | Result |
| ------------------- | ------------ | ------ |
| `["zh-TW"]` | none | `zh-TW` |
| `["zh-Hant-HK"]` | none | `zh-TW` |
| `["zh-CN"]` | none | `zh` |
| `["zh"]` | none | `zh-TW` |
| `["en-US"]` | none | `en` |
| `["fr-FR"]` | none | `zh-TW` |
| `["zh-CN"]` | `en` | `en` |

#### Scenario: Stored preference wins

- **WHEN** localStorage `dsa.uiLanguage` is `zh` and the browser language is `zh-TW`
- **THEN** the interface renders in `zh`

#### Scenario: Unknown stored value

- **WHEN** localStorage `dsa.uiLanguage` holds an unsupported value
- **THEN** the stored value is ignored and browser-language mapping applies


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
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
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
  - apps/dsa-web/src/components/common/ScoreGauge.tsx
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
### Requirement: Traditional Chinese text source

Every `zh-TW` string SHALL be derived from the corresponding `zh` string by OpenCC `s2twp` conversion, then replaced by an entry in the manual override table when one exists. Every UI text key that has a `zh` value SHALL have a `zh-TW` value; a missing `zh-TW` value SHALL fail the frontend test suite.

#### Scenario: Financial term override

- **WHEN** a `zh` string contains 止损 or 市盈率
- **THEN** the `zh-TW` string contains 停損 or 本益比 respectively

#### Scenario: Missing translation detected

- **WHEN** a developer adds a new `zh` text key without regenerating `zh-TW` text
- **THEN** the completeness test fails and names the missing key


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
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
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
  - apps/dsa-web/src/components/common/ScoreGauge.tsx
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
### Requirement: No Simplified text leaks in zh-TW

When the interface language is `zh-TW`, inline text that previously used `language === 'en' ? english : chinese` SHALL resolve to its Traditional Chinese form.

#### Scenario: Inline label in settings

- **WHEN** the interface language is `zh-TW` and the notification test panel is open
- **THEN** the channel labels read 企業微信, 飛書, 釘釘, 郵件 instead of 企业微信, 飞书, 钉钉, 邮件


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
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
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
  - apps/dsa-web/src/components/common/ScoreGauge.tsx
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
### Requirement: Report area labels follow Traditional Chinese interface

When the interface language is `zh-TW` and the report language normalizes to `zh`, every report-area label (summary, overview, strategy, news, details, Markdown panel and drawer, share image button, market structure card, analysis context summary, report diagnostics, market review view) SHALL render in Traditional Chinese. When the report language is `en` or `ko`, report-area labels SHALL follow the report language regardless of interface language.

#### Scenario: Chinese report viewed in Traditional interface

- **WHEN** the interface language is `zh-TW` and a report whose report language is `zh` is opened
- **THEN** the report labels read 停損價位 and 操作建議 instead of 止损价位 and 操作建议

##### Example: Label language resolution

| Interface language | Report language | Report labels |
| ------------------ | --------------- | ------------- |
| `zh-TW` | `zh` | Traditional Chinese |
| `zh` | `zh` | Simplified Chinese |
| `en` | `zh` | Simplified Chinese |
| `zh-TW` | `en` | English |
| `zh-TW` | `ko` | Korean |

#### Scenario: Data status card in Traditional interface

- **WHEN** the interface language is `zh-TW` and the analysis context summary is shown for a US stock
- **THEN** the card titles and status badges render in Traditional Chinese (for example 籌碼 instead of 筹码)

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
  - apps/dsa-web/src/components/report/ReportStrategy.tsx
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
  - apps/dsa-web/src/components/common/ScoreGauge.tsx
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