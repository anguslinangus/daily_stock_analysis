# currency-display Specification

## Purpose

Defines how money is shown outside the portfolio totals: stock reports and notifications, screening, and the market review show the native currency of the market with an equivalent in the configured base currency, screening amount thresholds carry an explicit currency, and large USD figures use K / M / B / T units. It exists so that a non-CNY user never reads a US price labelled 元 and never sees a fabricated conversion.

## Requirements

### Requirement: Native currency notation

Report text produced by the system SHALL label prices and amounts with the native currency of the stock's market (taken from the realtime quote currency when present, otherwise from the market of the stock code). In Chinese reports CNY prices SHALL keep the existing `18.50 元` notation and CNY amounts the existing 亿元 / 万元 notation; every other currency SHALL use a prefix symbol: `$` (USD), `HK$` (HKD), `NT$` (TWD), `JP¥` (JPY), `₩` (KRW). English and Korean reports SHALL use `¥` for CNY. A US stock SHALL NOT be labelled 元 anywhere in a report, including the analysis prompt quote tables and the sniper point examples given to the model.

#### Scenario: Prompt notation per market

- **WHEN** the analysis prompt is built in Chinese for a stock of a given market
- **THEN** the quote table close price and the sniper point examples use the native notation, keeping the price value exactly as provided by the data source (no rounding; a missing value renders `N/A` as before)

##### Example: prompt notation

Close values in this table are the provider values `1850.0`, `185.2`, `320.4`, and `612`.

| Stock | Close price cell | Sniper example |
| ----- | ---------------- | -------------- |
| `600519` | `1850.0 元` | `XX元` |
| `AAPL` | `$185.2` | `$XX` |
| `hk00700` | `HK$320.4` | `HK$XX` |
| `2330.TW` | `NT$612` | `NT$XX` |

#### Scenario: Notification amount fallback

- **WHEN** a Chinese notification renders the financial summary of `AAPL` and the fundamentals carry no currency
- **THEN** the amounts use the USD notation derived from the market and contain no 元


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: Base currency equivalent in reports

Wherever a report renders a sniper point price (notification Markdown, Jinja report templates, and the history full-report Markdown), the system SHALL append an equivalent in the base currency when the stock's native currency differs from the base currency and a price can be parsed from the value. The equivalent SHALL be computed with the shared FX service using the report date as the as-of date, allowing an online fetch only when the report date is today. The rendered form SHALL be: fresh → `native（≈ base）`; stale → `native（≈ base，汇率过期）`; missing → `native（无汇率）`; English and Korean reports SHALL use `(≈ base)`, `(≈ base, stale FX)`, and `(FX unavailable)`; zh-TW reports SHALL show the Traditional Chinese conversion of the Chinese text. When the native currency equals the base currency, or no price can be parsed, the value SHALL be rendered unchanged. The stored model output SHALL NOT be rewritten.

#### Scenario: Equivalent forms

- **WHEN** a Chinese report with `BASE_CURRENCY` `USD` renders a sniper value
- **THEN** it reads as in the example

##### Example: sniper rendering

| Stock | Raw value | FX CNY/USD or HKD/USD | Rendered |
| ----- | --------- | --------------------- | -------- |
| `600519` | `理想买入点：18.50元（在MA5附近）` | fresh 0.1384 | `18.50元（在MA5附近）（≈ $2.56）` |
| `600519` | `18.50元` | stale 0.1384 | `18.50元（≈ $2.56，汇率过期）` |
| `hk00700` | `HK$320.40` | missing | `HK$320.40（无汇率）` |
| `AAPL` | `$185.20` | n/a | `$185.20` |
| `600519` | `N/A` | fresh | `N/A` |

#### Scenario: Default base currency leaves A-share reports unchanged

- **WHEN** `BASE_CURRENCY` is unset and a Chinese report for `600519` is rendered
- **THEN** the sniper values and quote table text equal the output produced before this change


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: Sniper price parsing without 元

Sniper point price parsing SHALL return the price for values written with the prefix notations `$`, `HK$`, `NT$`, `JP¥`, and `₩`, with or without thousands separators and trailing parenthetical notes, and SHALL keep returning the same results as before for values written with 元.

#### Scenario: Prefix notations

- **WHEN** the sniper price parser receives a value
- **THEN** it returns the listed price

##### Example: parser cases

| Value | Parsed |
| ----- | ------ |
| `理想买入点：$185.20（在MA5附近）` | 185.20 |
| `HK$320.40` | 320.40 |
| `止损位：NT$598（跌破MA20）` | 598 |
| `₩71,500` | 71500 |
| `理想买入点：18.50元（在MA5附近）` | 18.50 |


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: Screening thresholds carry a currency

A screening strategy SHALL accept an optional `screening.threshold_currency` whose value is one of `USD`, `CNY`, `HKD`, `TWD`, `JPY`, `KRW`; when omitted it SHALL be `CNY`, and any other value SHALL fail strategy loading with a `ValueError`. Before hard filters are applied, `amount_min`, `market_cap_min`, and `market_cap_max` SHALL be converted from the threshold currency to the native currency of the screened market (`cn` → CNY, `us` → USD) with the shared FX service, allowing an online fetch. A stale rate SHALL be used and SHALL add a degradation entry naming the pair and rate date. A missing rate SHALL stop the run with an error naming the pair. The hard-filter check endpoint SHALL apply the same conversion. The strategy list SHALL expose `threshold_currency` and, for each active amount threshold, its key, value, and currency.

#### Scenario: USD thresholds on A-shares

- **WHEN** a strategy with `threshold_currency: USD` and `amount_min: 10000000` screens market `cn` with a fresh USD/CNY rate of 7.2
- **THEN** stocks whose `amount` is below 72000000 are filtered out and stocks at or above it remain

#### Scenario: Built-in strategies unchanged

- **WHEN** a built-in strategy without `threshold_currency` screens market `cn`
- **THEN** its thresholds are applied unconverted and no FX lookup is made

#### Scenario: Missing rate stops the run

- **WHEN** a strategy with `threshold_currency: USD` screens market `cn` and no USD/CNY rate can be obtained
- **THEN** the run fails with an error message containing `USD/CNY` and no candidates are returned


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: Screening amounts show native and base equivalent

Each screening run result SHALL include a `currency_context` holding the native currency, the base currency, the native-to-base rate, its FX status, and its rate date. A missing native-to-base rate SHALL NOT stop the run. The `/screening` page SHALL show each candidate amount in its native currency followed by the base currency equivalent in the same form as reports (`≈`, stale marker, or FX missing marker), and only the native amount when the native and base currencies are equal.

#### Scenario: CNY candidate with USD base

- **WHEN** the screening result mock has `currencyContext` `{nativeCurrency: "CNY", baseCurrency: "USD", rate: 0.1389, fxStatus: "fresh"}` and a candidate `amount` of 1235000000 with UI language `zh-TW`
- **THEN** the candidate amount reads `¥12.35 億` followed by `≈ $171.5M`

#### Scenario: Missing context rate

- **WHEN** the result mock has `fxStatus` `missing` and a candidate amount of 1235000000
- **THEN** the amount shows the native value followed by the FX missing marker and no equivalent number


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: Screening thresholds shown in the base currency

The strategy list SHALL expose, for each active amount threshold, the base currency value converted from the threshold currency with the shared FX service (allowing an online fetch), together with the base currency, FX status, and rate date; a missing rate SHALL yield a null base value and SHALL NOT fail the strategy list. The `/screening` page SHALL show each strategy amount threshold in the base currency as the primary value, followed by the native threshold amount as secondary text; a stale rate SHALL add the stale marker, and a missing rate SHALL show only the native amount with the FX missing marker. When the threshold currency equals the base currency only one amount SHALL be shown. Built-in strategy files SHALL keep their CNY values, and filtering SHALL keep comparing against native amounts converted as in the Screening thresholds carry a currency requirement. No threshold editor is added to the Web UI.

#### Scenario: Built-in CNY threshold with USD base

- **WHEN** the strategy list mock has a threshold `{key: "amount_min", value: 10000000, currency: "CNY", baseValue: 1389000, baseCurrency: "USD", fxStatus: "fresh"}` and the UI language is `zh-TW`
- **THEN** the strategy shows `$1.4M` as the primary threshold value followed by `¥1,000 萬` as secondary text

#### Scenario: Threshold rate missing

- **WHEN** the threshold has `fxStatus` `missing` and `baseValue` null
- **THEN** the strategy shows the native amount followed by the FX missing marker and no `$` value


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: Key price levels show base equivalent

The stock report detail response SHALL include `meta.currency_context` with the native currency of the stock, the base currency, the native-to-base rate, its FX status, and its rate date, computed with the shared FX service using the report date as the as-of date and allowing an online fetch only when the report date is today; an FX failure SHALL leave the field null without failing the response. The home page key price levels panel SHALL show, under each level that has a price (including the current price row), the base currency equivalent in the same form as reports (`≈ $2.56`, the stale marker, or the FX missing marker without a number) when the native currency differs from the base currency. When the native currency equals the base currency, or `currency_context` is absent, the panel SHALL render as before.

#### Scenario: A-share levels with USD base

- **WHEN** the report mock for `600519` has ideal buy `18.50` and `currencyContext` `{nativeCurrency: "CNY", baseCurrency: "USD", rate: 0.1384, fxStatus: "fresh"}`
- **THEN** the ideal buy row shows `18.50` with `≈ $2.56` beneath it

#### Scenario: US stock levels unchanged

- **WHEN** the report mock for `AAPL` has `currencyContext` with `nativeCurrency` `USD` and `baseCurrency` `USD`
- **THEN** no equivalent line is shown

#### Scenario: Missing rate on key levels

- **WHEN** the report mock for `600519` has `fxStatus` `missing` and `rate` null
- **THEN** each priced row shows the FX missing marker and no `$` value


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: Market review turnover equivalent

The market review SHALL show the aggregate turnover in the native currency of the reviewed region followed by the base currency equivalent in the same form as reports, in the Markdown summary row, in the summary reasons sentence, and in the Web market review panel. The breadth payload SHALL add `total_amount_base` (the base currency amount, or null when the rate is missing), `base_currency`, and `fx_status`, while keeping `total_amount` and `turnover_unit` unchanged. When the native and base currencies are equal no equivalent SHALL be shown. The per-index turnover column SHALL stay native only.

#### Scenario: A-share turnover with USD base

- **WHEN** a `cn` market review with `BASE_CURRENCY` `USD` has `total_amount` 12345 (亿) and a fresh CNY/USD rate of 0.1389
- **THEN** the Markdown row reads `12345 亿（≈ $171.5B）` and the payload carries `total_amount_base` 171472050000, `base_currency` `USD`, and `fx_status` `fresh`


<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->

---
### Requirement: USD large-number units

Compact USD amounts in reports and in the Web formatters SHALL use the units K, M, B, and T with one decimal and the `$` prefix (for example `$12.3B`), in every UI and report language. Compact amounts in other currencies SHALL use up to two decimals with 億 / 萬 (zh-TW) or 亿 / 万 (zh) in Chinese (in the Web formatters a whole number drops `.00` and uses thousands separators, for example `¥1,000 萬`), and K / M / B / T with one decimal in English; the Web formatters SHALL prefix the currency symbol (`¥1.23 億`), while Chinese report text SHALL keep the native notation of the Native currency notation requirement (`1.23 亿元`, `3.40 亿港元`). Values below 1000 SHALL use two decimals without a unit.

#### Scenario: Compact formatting

- **WHEN** the Web compact money formatter is applied
- **THEN** it returns the listed text

##### Example: compact cases

| Amount | Currency | Language | Text |
| ------ | -------- | -------- | ---- |
| 12300000000 | USD | zh-TW | `$12.3B` |
| 950000 | USD | en | `$950.0K` |
| 1500000000000 | USD | zh | `$1.5T` |
| 123456789 | CNY | zh-TW | `¥1.23 億` |
| 123456789 | CNY | en | `¥123.5M` |
| 512.3 | USD | en | `$512.30` |
| 10000000 | CNY | zh-TW | `¥1,000 萬` |

<!-- @trace
source: usd-base-currency
updated: 2026-11-19
code:
  - apps/dsa-web/src/locales/featureText.ts
  - api/v1/endpoints/history.py
  - apps/dsa-web/src/api/screening.ts
  - apps/dsa-web/src/components/report/MarketReviewReportView.tsx
  - src/services/screening_service.py
  - apps/dsa-web/src/utils/portfolioFormat.ts
  - src/core/config_registry.py
  - src/services/portfolio_service.py
  - apps/dsa-web/src/types/portfolio.ts
  - apps/dsa-web/src/locales/settingsHelp.ts
  - docs/portfolio-risk-exposure-dashboard.md
  - src/services/history_service.py
  - src/services/screening/strategy.py
  - src/services/screening/models.py
  - docs/full-guide.md
  - src/services/screening/pipeline.py
  - .env.example
  - apps/dsa-web/src/types/analysis.ts
  - api/v1/endpoints/screening.py
  - api/v1/endpoints/analysis.py
  - src/analyzer.py
  - src/notification.py
  - tests/conftest.py
  - apps/dsa-web/src/locales/screening.ts
  - apps/dsa-web/src/pages/PortfolioPage.tsx
  - templates/report_markdown.j2
  - apps/dsa-web/src/utils/systemConfigI18n.ts
  - src/services/report_currency.py
  - apps/dsa-web/src/components/report/KeyLevelsPanel.tsx
  - apps/dsa-web/src/pages/StockScreeningPage.tsx
  - src/config.py
  - docs/full-guide_EN.md
  - apps/dsa-web/src/locales/featureText.zhTW.generated.ts
  - api/v1/schemas/portfolio.py
  - src/services/fx_service.py
  - api/v1/schemas/history.py
  - src/services/portfolio_risk_service.py
  - docs/CHANGELOG.md
  - src/utils/currency.py
  - apps/dsa-web/src/locales/settingsHelp.zhTW.generated.ts
  - apps/dsa-web/src/utils/currencyFormat.ts
  - apps/dsa-web/src/locales/screening.zhTW.generated.ts
  - src/market_analyzer.py
  - apps/dsa-web/src/utils/systemConfigI18n.zhTW.generated.ts
  - src/services/report_renderer.py
  - apps/dsa-web/src/pages/HomePage.tsx
tests:
  - tests/test_currency_utils.py
  - tests/test_notification.py
  - tests/test_config_registry.py
  - tests/test_system_config_service.py
  - tests/test_tw_report_consumption.py
  - tests/test_report_renderer.py
  - apps/dsa-web/src/utils/__tests__/currencyFormat.test.ts
  - apps/dsa-web/tests/fixtures/configRegistrySnapshot.json
  - apps/dsa-web/src/utils/__tests__/portfolioFormat.test.ts
  - apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx
  - tests/test_report_currency.py
  - tests/test_fx_service.py
  - tests/test_sniper_points_parser.py
  - tests/test_analyzer_prompt_language.py
  - tests/test_portfolio_api.py
  - apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx
  - tests/test_portfolio_pr2.py
  - tests/test_builtin_screening_engine.py
  - tests/test_portfolio_service.py
  - apps/dsa-web/src/components/report/__tests__/MarketReviewReportView.test.tsx
  - apps/dsa-web/src/components/report/__tests__/DeskPanels.test.tsx
  - tests/test_screening_api.py
  - tests/test_market_review.py
  - tests/test_analysis_history.py
-->