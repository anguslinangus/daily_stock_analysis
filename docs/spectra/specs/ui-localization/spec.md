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

When the report language normalizes to `zh`, every report-area label (summary, overview, strategy, news, details, Markdown panel and drawer, share image button, market structure card, analysis context summary, report diagnostics, market review view) SHALL follow the interface language: Traditional Chinese for `zh-TW`, Simplified Chinese for `zh`, and English for `en`. When the report language is `en` or `ko`, report-area labels SHALL follow the report language regardless of interface language. Report body text produced by the model SHALL stay in the report language.

#### Scenario: Chinese report viewed in Traditional interface

- **WHEN** the interface language is `zh-TW` and a report whose report language is `zh` is opened
- **THEN** the report labels read 停損價位 and 操作建議 instead of 止损价位 and 操作建议

#### Scenario: Chinese report viewed in English interface

- **WHEN** the interface language is `en` and a report whose report language is `zh` is opened
- **THEN** the analysis context summary region label and the take-profit label render in English, and neither 本次分析资料状态 nor 止盈目标 appears as visible text

##### Example: Label language resolution

| Interface language | Report language | Report labels |
| ------------------ | --------------- | ------------- |
| `zh-TW` | `zh` | Traditional Chinese |
| `zh` | `zh` | Simplified Chinese |
| `en` | `zh` | English |
| `zh-TW` | `en` | English |
| `zh-TW` | `ko` | Korean |

#### Scenario: Data status card in Traditional interface

- **WHEN** the interface language is `zh-TW` and the analysis context summary is shown for a US stock
- **THEN** the card titles and status badges render in Traditional Chinese (for example 籌碼 instead of 筹码)


<!-- @trace
source: localize-hardcoded-copy
updated: 2026-11-18
code:
  - apps/dsa-web/src/utils/marketReviewRow.ts
  - apps/dsa-web/src/api/stocks.ts
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/hooks/useRunFlowSnapshot.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/hooks/useSystemConfig.ts
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowNodeDetails.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - docs/LLM_CONFIG_GUIDE_EN.md
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/types/systemConfig.ts
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwInline.generated.ts
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/api/agent.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/utils/chatFollowUp.ts
  - apps/dsa-web/src/utils/constants.ts
  - docs/web-design-system.md
  - api/v1/schemas/system_config.py
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/types/analysis.ts
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/contexts/AuthContext.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/settings/llmProviderTemplates.ts
  - apps/dsa-web/src/utils/validation.ts
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/components/run-flow/topologyViewModel.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/desktop/updateState.ts
  - apps/dsa-web/src/utils/setupCheckText.ts
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - src/services/system_config_service.py
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/components/settings/ChangePasswordCard.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/LLM_CONFIG_GUIDE.md
  - apps/dsa-web/src/utils/chatExport.ts
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/api/analysis.ts
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/api/systemConfig.ts
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/utils/decisionAction.ts
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/utils/format.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
tests:
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - tests/test_system_config_api.py
  - apps/dsa-web/tests/parsed_error_governance.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - tests/test_web_i18n_snapshots.py
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useRunFlowSnapshot.test.tsx
  - apps/dsa-web/tests/zh_literal_governance.test.ts
  - apps/dsa-web/src/stores/__tests__/stockPoolStore.test.ts
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - tests/test_system_config_service.py
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowEventList.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/tests/config_registry_i18n_coverage.test.ts
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertTriggerHistory.test.tsx
  - apps/dsa-web/src/i18n/__tests__/zhTw.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useSystemConfig.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/format.test.ts
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/utils/__tests__/decisionAction.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsHelpButton.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertNotificationHistory.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/tests/setup_check_templates.test.ts
  - apps/dsa-web/src/utils/__tests__/reportLanguage.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/runFlowLabels.test.ts
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/contexts/__tests__/AuthContext.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/utils/__tests__/chatExport.test.ts
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/tests/fixtures/setupCheckSnapshot.json
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
-->

---
### Requirement: Interface copy is never hard-coded Chinese

Every user-visible string rendered by the Web workspace (JSX text, attribute values such as `placeholder`, `title`, and `aria-label`, toast and dialog text, error messages, document titles, and text written into exported files) SHALL come from a localization source: `UI_TEXT` in `apps/dsa-web/src/i18n/uiText.ts`, a table in `apps/dsa-web/src/locales/featureText.ts`, `apps/dsa-web/src/locales/screening.ts`, `apps/dsa-web/src/locales/reportComponents.ts`, `apps/dsa-web/src/locales/settingsHelp.ts`, `apps/dsa-web/src/utils/systemConfigI18n.ts`, `apps/dsa-web/src/utils/reportLanguage.ts`, `apps/dsa-web/src/utils/marketPhase.ts`, or the `zh` argument of `pickText`. Each such string SHALL have a `zh` and an `en` value, and its `zh-TW` value SHALL be generated by `npm run i18n:zh-tw`.

A string literal containing Han characters SHALL be allowed outside those sources only when it is used to match data and is never rendered as is; the statement that declares it SHALL carry a leading comment that starts with `// zh-match:` and names the data it matches. Console messages, regular expression literals, comments, test files, and `*.generated.ts` files are exempt. The `// zh-match:` exemption SHALL NOT apply to JSX text or JSX attribute values.

The frontend test `apps/dsa-web/tests/zh_literal_governance.test.ts` SHALL enforce this rule by parsing every `.ts` and `.tsx` file under `apps/dsa-web/src` and SHALL fail with the file path, line number, and literal text of each violation. A literal counts as Chinese when its decoded text contains a Han character, a CJK symbol or punctuation mark (U+3000–U+303F), or a fullwidth form (U+FF00–U+FFEF), including characters written as `\u` escapes.

#### Scenario: New hard-coded literal rejected

- **WHEN** a developer adds `<button>保存</button>` to `apps/dsa-web/src/pages/PortfolioPage.tsx`
- **THEN** `npx vitest run tests/zh_literal_governance.test.ts` fails and its message names `pages/PortfolioPage.tsx`, the line number, and `保存`

#### Scenario: Data matching table allowed

- **WHEN** a constant listing backend action words such as 买入 and 卖出 is declared with a leading `// zh-match: backend operation_advice keywords` comment
- **THEN** the governance test does not report those literals

#### Scenario: Unmarked matching table rejected

- **WHEN** the same constant is declared without the `// zh-match:` comment
- **THEN** the governance test reports each of its Han-character literals

#### Scenario: Escaped or punctuation-only literal rejected

- **WHEN** a developer adds `'\u4fdd\u5b58'` or a standalone `'：'` literal to a non-allowed file
- **THEN** the governance test reports it

#### Scenario: zh-match does not exempt JSX text

- **WHEN** a JSX element with text 保存 is preceded by a `// zh-match:` comment
- **THEN** the governance test still reports 保存

##### Example: Literal classification

| Literal location | Reported |
| ---------------- | -------- |
| JSX text `暂无历史对话` in `pages/ChatPage.tsx` | yes |
| `placeholder="输入股票代码或名称"` in `components/StockAutocomplete/StockAutocomplete.tsx` | yes |
| `zh` property of `pickText(language, { zh: '高', en: 'High' })` | no |
| value in `UI_TEXT.zh` inside `i18n/uiText.ts` | no |
| argument of `console.warn` | no |
| statement with leading `// zh-match: screening progress messages` | no |
| file under `__tests__/` or named `*.test.tsx` | no |


<!-- @trace
source: localize-hardcoded-copy
updated: 2026-11-18
code:
  - apps/dsa-web/src/utils/marketReviewRow.ts
  - apps/dsa-web/src/api/stocks.ts
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/hooks/useRunFlowSnapshot.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/hooks/useSystemConfig.ts
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowNodeDetails.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - docs/LLM_CONFIG_GUIDE_EN.md
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/types/systemConfig.ts
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwInline.generated.ts
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/api/agent.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/utils/chatFollowUp.ts
  - apps/dsa-web/src/utils/constants.ts
  - docs/web-design-system.md
  - api/v1/schemas/system_config.py
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/types/analysis.ts
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/contexts/AuthContext.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/settings/llmProviderTemplates.ts
  - apps/dsa-web/src/utils/validation.ts
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/components/run-flow/topologyViewModel.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/desktop/updateState.ts
  - apps/dsa-web/src/utils/setupCheckText.ts
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - src/services/system_config_service.py
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/components/settings/ChangePasswordCard.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/LLM_CONFIG_GUIDE.md
  - apps/dsa-web/src/utils/chatExport.ts
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/api/analysis.ts
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/api/systemConfig.ts
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/utils/decisionAction.ts
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/utils/format.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
tests:
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - tests/test_system_config_api.py
  - apps/dsa-web/tests/parsed_error_governance.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - tests/test_web_i18n_snapshots.py
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useRunFlowSnapshot.test.tsx
  - apps/dsa-web/tests/zh_literal_governance.test.ts
  - apps/dsa-web/src/stores/__tests__/stockPoolStore.test.ts
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - tests/test_system_config_service.py
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowEventList.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/tests/config_registry_i18n_coverage.test.ts
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertTriggerHistory.test.tsx
  - apps/dsa-web/src/i18n/__tests__/zhTw.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useSystemConfig.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/format.test.ts
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/utils/__tests__/decisionAction.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsHelpButton.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertNotificationHistory.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/tests/setup_check_templates.test.ts
  - apps/dsa-web/src/utils/__tests__/reportLanguage.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/runFlowLabels.test.ts
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/contexts/__tests__/AuthContext.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/utils/__tests__/chatExport.test.ts
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/tests/fixtures/setupCheckSnapshot.json
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
-->

---
### Requirement: Traditional Chinese output uses Taiwan terminology

The generated `zh-TW` text SHALL use Taiwan terminology where OpenCC `s2twp` produces a mainland or incorrect term. The phrase override table `ZH_TW_PHRASE_OVERRIDES` in `apps/dsa-web/src/i18n/zhTwOverrides.ts` SHALL contain the overrides in the example below, and the frontend test suite SHALL fail when any generated `zh-TW` value contains a banned term, except for keys listed in an explicit per-key allowlist kept next to the test. The run flow severity label `runFlow.severity.warning` and the run flow problems filter `runFlow.events.filter.problems` SHALL keep 告警 in `zh-TW`.

#### Scenario: Alert pages use 警示

- **WHEN** the interface language is `zh-TW` and the user opens `/alerts`
- **THEN** the rule list title, the create-rule form title, and the empty states read 警示 instead of 告警, for example 警示規則 and 建立警示規則

#### Scenario: Adverb 只 is not converted to a measure word

- **WHEN** a `zh` string reads 只影响本次手动运行
- **THEN** its `zh-TW` value reads 只影響本次手動執行 and does not contain 隻

#### Scenario: Banned term detected

- **WHEN** a developer adds a `zh` string containing 类型 and an override for it is missing
- **THEN** the zh-TW terminology test fails and names the key whose `zh-TW` value contains 型別

##### Example: Required overrides and banned terms

| `zh` phrase | OpenCC `s2twp` result | Required `zh-TW` | Banned in generated output |
| ----------- | --------------------- | ---------------- | -------------------------- |
| 类型 | 型別 | 類型 | 型別 |
| 访问 | 訪問 | 存取 | 訪問 |
| 只 (adverb) | 隻 | 只 | 隻 |
| 只股票 | 隻股票 | 檔股票 | 隻 |
| 计划 | 計劃 | 計畫 | 計劃 |
| 工作台 | 工作臺 | 工作台 | 工作臺 |
| 身份凭证 | 身份憑證 | 登入憑證 | 身份憑證 |
| 告警 | 告警 | 警示 | 告警 (outside the allowlisted run flow keys) |
| 渠道 | 渠道 | 通道 | 渠道 |
| 默认 | 默認 (in some contexts) | 預設 | 默認 |
| 加载 | 加載 (in some contexts) | 載入 | 加載 |
| 数据 | 數據 (in some contexts) | 資料 | 數據 |
| 程序 | 程序 | 程式 | 程序 |
| 未配置 / 已配置 / 配置检查 / 模型配置 / 保存配置 | 未配置 / 已配置 / 配置檢查 / 模型配置 / 儲存配置 | 未設定 / 已設定 / 設定檢查 / 模型設定 / 儲存設定 | none (配置 stays valid in 資產配置) |


<!-- @trace
source: localize-hardcoded-copy
updated: 2026-11-18
code:
  - apps/dsa-web/src/utils/marketReviewRow.ts
  - apps/dsa-web/src/api/stocks.ts
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/hooks/useRunFlowSnapshot.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/hooks/useSystemConfig.ts
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowNodeDetails.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - docs/LLM_CONFIG_GUIDE_EN.md
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/types/systemConfig.ts
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwInline.generated.ts
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/api/agent.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/utils/chatFollowUp.ts
  - apps/dsa-web/src/utils/constants.ts
  - docs/web-design-system.md
  - api/v1/schemas/system_config.py
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/types/analysis.ts
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/contexts/AuthContext.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/settings/llmProviderTemplates.ts
  - apps/dsa-web/src/utils/validation.ts
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/components/run-flow/topologyViewModel.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/desktop/updateState.ts
  - apps/dsa-web/src/utils/setupCheckText.ts
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - src/services/system_config_service.py
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/components/settings/ChangePasswordCard.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/LLM_CONFIG_GUIDE.md
  - apps/dsa-web/src/utils/chatExport.ts
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/api/analysis.ts
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/api/systemConfig.ts
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/utils/decisionAction.ts
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/utils/format.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
tests:
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - tests/test_system_config_api.py
  - apps/dsa-web/tests/parsed_error_governance.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - tests/test_web_i18n_snapshots.py
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useRunFlowSnapshot.test.tsx
  - apps/dsa-web/tests/zh_literal_governance.test.ts
  - apps/dsa-web/src/stores/__tests__/stockPoolStore.test.ts
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - tests/test_system_config_service.py
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowEventList.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/tests/config_registry_i18n_coverage.test.ts
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertTriggerHistory.test.tsx
  - apps/dsa-web/src/i18n/__tests__/zhTw.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useSystemConfig.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/format.test.ts
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/utils/__tests__/decisionAction.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsHelpButton.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertNotificationHistory.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/tests/setup_check_templates.test.ts
  - apps/dsa-web/src/utils/__tests__/reportLanguage.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/runFlowLabels.test.ts
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/contexts/__tests__/AuthContext.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/utils/__tests__/chatExport.test.ts
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/tests/fixtures/setupCheckSnapshot.json
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
-->

---
### Requirement: Backend identifiers are labeled by the frontend

When the backend returns a stable identifier together with a display string, the Web workspace SHALL render a label looked up by that identifier in the current interface language and SHALL fall back to the backend display string only when the identifier has no entry. This SHALL apply to: agent skill names and descriptions from `/api/v1/agent/skills` (by `id`), built-in screening strategy names and descriptions (by strategy id), market review history rows (by stock code `MARKET`, for the stock name, operation advice, and trend prediction), backtest evaluation status (by `eval_status`, including `completed`, `insufficient`, `insufficient_data`, `unable`, `error`), data center dataset and provider status and warnings (by status value and warning code, including `unknown`, `unconfigured`, `runtime_probe_not_performed`), settings field option labels (by field key and option value, including `FEISHU_DOMAIN` and `FEISHU_RECEIVE_ID_TYPE`), and settings documentation link labels (by the backend label text). No API response field SHALL be renamed or removed for this purpose.

#### Scenario: Built-in skill in Traditional Chinese

- **WHEN** the interface language is `zh-TW` and `/api/v1/agent/skills` returns `{ "id": "bull_trend", "name": "默认多头趋势" }`
- **THEN** the chat strategy picker shows 預設多頭趨勢

#### Scenario: Built-in skill in English

- **WHEN** the interface language is `en` and the same skill is returned
- **THEN** the chat strategy picker shows Bull Trend

#### Scenario: Custom skill falls back

- **WHEN** the backend returns a skill whose `id` has no frontend entry and whose `name` is 我的策略
- **THEN** the picker shows 我的策略 unchanged in every interface language

#### Scenario: Market review row in Traditional Chinese

- **WHEN** the interface language is `zh-TW` and the history list contains a row with code `MARKET` whose stored operation advice is 查看复盘
- **THEN** the row shows 大盤復盤 as its name and, when the row renders an action label next to its score, that label reads 查看復盤

#### Scenario: Raw status value is not shown

- **WHEN** the interface language is `zh-TW` and a data center provider reports status `unconfigured` with warning `runtime_probe_not_performed`
- **THEN** the provider row shows a Traditional Chinese status label and warning text, and neither `unconfigured` nor `runtime_probe_not_performed` appears as visible text


<!-- @trace
source: localize-hardcoded-copy
updated: 2026-11-18
code:
  - apps/dsa-web/src/utils/marketReviewRow.ts
  - apps/dsa-web/src/api/stocks.ts
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/hooks/useRunFlowSnapshot.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/hooks/useSystemConfig.ts
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowNodeDetails.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - docs/LLM_CONFIG_GUIDE_EN.md
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/types/systemConfig.ts
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwInline.generated.ts
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/api/agent.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/utils/chatFollowUp.ts
  - apps/dsa-web/src/utils/constants.ts
  - docs/web-design-system.md
  - api/v1/schemas/system_config.py
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/types/analysis.ts
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/contexts/AuthContext.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/settings/llmProviderTemplates.ts
  - apps/dsa-web/src/utils/validation.ts
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/components/run-flow/topologyViewModel.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/desktop/updateState.ts
  - apps/dsa-web/src/utils/setupCheckText.ts
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - src/services/system_config_service.py
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/components/settings/ChangePasswordCard.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/LLM_CONFIG_GUIDE.md
  - apps/dsa-web/src/utils/chatExport.ts
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/api/analysis.ts
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/api/systemConfig.ts
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/utils/decisionAction.ts
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/utils/format.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
tests:
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - tests/test_system_config_api.py
  - apps/dsa-web/tests/parsed_error_governance.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - tests/test_web_i18n_snapshots.py
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useRunFlowSnapshot.test.tsx
  - apps/dsa-web/tests/zh_literal_governance.test.ts
  - apps/dsa-web/src/stores/__tests__/stockPoolStore.test.ts
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - tests/test_system_config_service.py
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowEventList.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/tests/config_registry_i18n_coverage.test.ts
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertTriggerHistory.test.tsx
  - apps/dsa-web/src/i18n/__tests__/zhTw.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useSystemConfig.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/format.test.ts
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/utils/__tests__/decisionAction.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsHelpButton.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertNotificationHistory.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/tests/setup_check_templates.test.ts
  - apps/dsa-web/src/utils/__tests__/reportLanguage.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/runFlowLabels.test.ts
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/contexts/__tests__/AuthContext.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/utils/__tests__/chatExport.test.ts
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/tests/fixtures/setupCheckSnapshot.json
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
-->

---
### Requirement: Setup check messages carry stable codes

Each entry of `checks` in the response of `GET /api/v1/system/config/setup/status` SHALL keep its existing fields `key`, `title`, `category`, `required`, `status`, `message`, and `next_step` with unchanged values, and SHALL additionally carry `message_code` (string), `message_params` (object of string or number values, empty when the message has no variable part), and `next_step_code` (string, or null when `next_step` is null). Every distinct message branch in `SystemConfigService.get_setup_status` SHALL have its own `message_code`. The settings page SHALL render the check title from `key` and the message and next step from their codes and params in the current interface language, and SHALL fall back to `title`, `message`, and `next_step` when a code has no frontend entry.

#### Scenario: Stock list check in Traditional Chinese

- **WHEN** the interface language is `zh-TW` and the stock list check returns `key` `stock_list`, `status` `configured`, `message_code` `stock_list.configured`, and `message_params` `{ "count": 3 }`
- **THEN** the setup check card reads 自選股 as its title and a Traditional Chinese message containing 3

#### Scenario: zh template equals backend message

- **WHEN** any branch of `SystemConfigService.get_setup_status` returns a `message_code` and `message_params`
- **THEN** the frontend `zh` template for that code, filled with those params, equals the backend `message` exactly, and the same holds for `next_step_code` and `next_step`

#### Scenario: Unknown code falls back

- **WHEN** the backend returns a `message_code` that the frontend does not know
- **THEN** the card shows the backend `message` text unchanged

#### Scenario: Older client unaffected

- **WHEN** a client that ignores unknown fields reads the setup status response
- **THEN** it receives the same `title`, `message`, and `next_step` values as before this change

<!-- @trace
source: localize-hardcoded-copy
updated: 2026-11-18
code:
  - apps/dsa-web/src/utils/marketReviewRow.ts
  - apps/dsa-web/src/api/stocks.ts
  - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
  - apps/dsa-web/src/hooks/useRunFlowSnapshot.ts
  - apps/dsa-web/src/utils/reportLanguage.ts
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - apps/dsa-web/src/utils/reportLanguage.zhTW.generated.ts
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - apps/dsa-web/src/hooks/useSystemConfig.ts
  - apps/dsa-web/src/api/error.ts
  - apps/dsa-web/src/components/home/SetupReminderBar.tsx
  - apps/dsa-web/src/components/tasks/TaskPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowNodeDetails.tsx
  - apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx
  - docs/LLM_CONFIG_GUIDE_EN.md
  - apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx
  - apps/dsa-web/src/types/systemConfig.ts
  - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
  - apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx
  - apps/dsa-web/src/locales/featureText.ts
  - docs/CHANGELOG.md
  - apps/dsa-web/src/i18n/zhTwInline.generated.ts
  - apps/dsa-web/src/stores/agentChatStore.ts
  - apps/dsa-web/src/api/agent.ts
  - apps/dsa-web/src/stores/stockPoolStore.ts
  - apps/dsa-web/src/locales/reportComponents.ts
  - apps/dsa-web/src/utils/chatFollowUp.ts
  - apps/dsa-web/src/utils/constants.ts
  - docs/web-design-system.md
  - api/v1/schemas/system_config.py
  - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
  - apps/dsa-web/src/types/analysis.ts
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - apps/dsa-web/src/components/settings/IntelligentImport.tsx
  - apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts
  - apps/dsa-web/src/components/common/ApiErrorAlert.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx
  - apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx
  - apps/dsa-web/src/contexts/AuthContext.tsx
  - apps/dsa-web/src/pages/DataCenterPage.tsx
  - apps/dsa-web/src/components/settings/llmProviderTemplates.ts
  - apps/dsa-web/src/utils/validation.ts
  - apps/dsa-web/src/pages/AlertsPage.tsx
  - apps/dsa-web/src/components/run-flow/utils.ts
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/components/run-flow/topologyViewModel.ts
  - apps/dsa-web/src/components/history/HistoryListItem.tsx
  - apps/dsa-web/src/components/report/ReportOverview.tsx
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - apps/dsa-web/src/components/home/HomeReportCenter.tsx
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/HomePage.tsx
  - apps/dsa-web/src/desktop/updateState.ts
  - apps/dsa-web/src/utils/setupCheckText.ts
  - apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx
  - src/services/system_config_service.py
  - apps/dsa-web/src/components/history/StockBarItem.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - apps/dsa-web/src/pages/BacktestPage.tsx
  - apps/dsa-web/src/hooks/useWatchlist.ts
  - apps/dsa-web/src/components/settings/ChangePasswordCard.tsx
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - docs/LLM_CONFIG_GUIDE.md
  - apps/dsa-web/src/utils/chatExport.ts
  - apps/dsa-web/src/i18n/zhTwOverrides.ts
  - apps/dsa-web/src/components/settings/LLMChannelEditor.tsx
  - apps/dsa-web/src/components/settings/AuthSettingsCard.tsx
  - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - apps/dsa-web/src/pages/SettingsPage.tsx
  - apps/dsa-web/src/api/analysis.ts
  - apps/dsa-web/src/pages/ChatPage.tsx
  - apps/dsa-web/src/api/systemConfig.ts
  - apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx
  - apps/dsa-web/src/i18n/uiText.ts
  - apps/dsa-web/src/pages/DecisionSignalsPage.tsx
  - apps/dsa-web/src/components/report/AnalysisContextSummary.tsx
  - apps/dsa-web/src/pages/LoginPage.tsx
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/utils/decisionAction.ts
  - apps/dsa-web/src/components/alerts/AlertRuleForm.tsx
  - apps/dsa-web/src/utils/format.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
tests:
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - tests/test_system_config_api.py
  - apps/dsa-web/tests/parsed_error_governance.test.ts
  - apps/dsa-web/src/components/history/__tests__/HistoryList.test.tsx
  - tests/test_web_i18n_snapshots.py
  - apps/dsa-web/src/components/StockAutocomplete/__tests__/StockAutocomplete.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertRuleForm.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useRunFlowSnapshot.test.tsx
  - apps/dsa-web/tests/zh_literal_governance.test.ts
  - apps/dsa-web/src/stores/__tests__/stockPoolStore.test.ts
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - tests/test_system_config_service.py
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowEventList.test.tsx
  - apps/dsa-web/src/pages/__tests__/ChatPage.test.tsx
  - apps/dsa-web/tests/config_registry_i18n_coverage.test.ts
  - apps/dsa-web/src/components/chat/__tests__/ChatStrategyPicker.test.tsx
  - apps/dsa-web/src/pages/__tests__/SettingsPage.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertTriggerHistory.test.tsx
  - apps/dsa-web/src/i18n/__tests__/zhTw.test.ts
  - apps/dsa-web/src/pages/__tests__/HomePage.test.tsx
  - apps/dsa-web/src/hooks/__tests__/useSystemConfig.test.tsx
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - apps/dsa-web/src/utils/__tests__/format.test.ts
  - apps/dsa-web/src/api/__tests__/error.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowPanel.test.tsx
  - apps/dsa-web/src/pages/__tests__/TokenUsagePage.test.tsx
  - apps/dsa-web/src/components/home/__tests__/HomeAnalysisBar.test.tsx
  - apps/dsa-web/src/components/run-flow/__tests__/RunFlowGraph.test.tsx
  - apps/dsa-web/src/utils/__tests__/decisionAction.test.ts
  - apps/dsa-web/src/components/settings/__tests__/SettingsHelpButton.test.tsx
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/LLMChannelEditor.test.tsx
  - apps/dsa-web/src/components/alerts/__tests__/AlertNotificationHistory.test.tsx
  - apps/dsa-web/src/components/settings/__tests__/SettingsField.test.tsx
  - apps/dsa-web/src/pages/__tests__/DataCenterPage.test.tsx
  - apps/dsa-web/tests/setup_check_templates.test.ts
  - apps/dsa-web/src/utils/__tests__/reportLanguage.test.ts
  - apps/dsa-web/src/components/run-flow/__tests__/runFlowLabels.test.ts
  - apps/dsa-web/src/components/home/__tests__/HomeReportCenter.test.tsx
  - apps/dsa-web/src/contexts/__tests__/AuthContext.test.tsx
  - apps/dsa-web/src/components/report/__tests__/reportZhTw.test.tsx
  - apps/dsa-web/src/utils/__tests__/chatExport.test.ts
  - apps/dsa-web/src/components/tasks/__tests__/TaskPanel.test.tsx
  - apps/dsa-web/tests/fixtures/setupCheckSnapshot.json
  - apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx
-->