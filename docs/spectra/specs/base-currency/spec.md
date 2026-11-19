# base-currency Specification

## Purpose

Defines the configurable base currency of the system, the shared FX rate service and its fresh / stale / missing status, and how the portfolio aggregates totals and risk in the base currency while keeping missing FX visible. It exists so that a user whose home currency is not CNY sees one consistent currency across holdings without silently wrong conversions.

## Requirements

### Requirement: Base currency setting

The system SHALL read the base currency from the environment key `BASE_CURRENCY` into `Config.base_currency`. Accepted values SHALL be `USD`, `CNY`, `HKD`, `TWD`, `JPY`, and `KRW`, compared case-insensitively and stored upper-case. When the key is unset the base currency SHALL be `CNY`. When the key holds any other value the system SHALL log a warning and use `CNY`. The key SHALL be registered in the system config registry with category `base`, a `select` control whose options are exactly the accepted values, and an enum validation, so that the Web settings page lists it with labels and descriptions in `zh`, `en`, and `zh-TW`. `.env.example`, `docs/full-guide.md`, and `docs/full-guide_EN.md` SHALL document the key.

#### Scenario: Unset key keeps CNY

- **WHEN** `BASE_CURRENCY` is not set
- **THEN** `Config.base_currency` equals `CNY`

#### Scenario: Valid and invalid values

- **WHEN** the configuration is loaded with a given `BASE_CURRENCY`
- **THEN** `Config.base_currency` takes the resolved value

##### Example: value resolution

| BASE_CURRENCY | Config.base_currency | Warning logged |
| ------------- | -------------------- | -------------- |
| `USD` | `USD` | no |
| `usd` | `USD` | no |
| `EUR` | `CNY` | yes |
| (unset) | `CNY` | no |

#### Scenario: Settings page lists the key

- **WHEN** the system config schema is requested from the settings API
- **THEN** it contains `BASE_CURRENCY` in category `base` with `ui_control` `select`, default `CNY`, and options `USD`, `CNY`, `HKD`, `TWD`, `JPY`, `KRW`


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
### Requirement: Market native currency mapping

The system SHALL map markets to native currencies with one shared function: `cn` → `CNY`, `hk` → `HKD`, `us` → `USD`, `jp` → `JPY`, `kr` → `KRW`, `tw` → `TWD`, and any other value → `CNY`. The portfolio default trade and cash currency for an account market SHALL use this mapping.

#### Scenario: Asian market defaults

- **WHEN** a trade without an explicit currency is recorded in an account whose market is `tw`, `jp`, or `kr`
- **THEN** the stored trade currency is `TWD`, `JPY`, or `KRW` respectively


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
### Requirement: Shared FX quote with explicit status

The system SHALL provide one FX service that returns, for a currency pair and an as-of date, a quote holding the rate, the rate date, the source, and a status of `fresh`, `stale`, or `missing`. Identical currencies SHALL return rate 1 with status `fresh`. The service SHALL look up the cached direct pair, then the cached inverse pair (using the reciprocal rate), from the existing `portfolio_fx_rates` cache. A cached row flagged stale SHALL yield status `stale`; no usable row SHALL yield status `missing` with no rate. When online fetching is allowed and the cache holds no row dated on the as-of date, the service SHALL fetch the pair online at most once per process for that pair and date, save a successful result as a fresh row, and on failure fall back to the latest cached row with status `stale`, or `missing` when none exists. Portfolio, report, screening, and market review conversions SHALL all use this service.

#### Scenario: Inverse rate

- **WHEN** the cache holds only USD/HKD = 7.8 and a quote for HKD/USD is requested
- **THEN** the quote rate is 1/7.8 and its status is `fresh`

#### Scenario: Online fetch fails

- **WHEN** online fetching is allowed, the online fetch for CNY/USD raises an error, and the cache holds CNY/USD dated three days earlier
- **THEN** the quote uses the cached rate with status `stale`, and a second request in the same process does not trigger another online fetch for that pair and date

#### Scenario: Nothing available

- **WHEN** no direct or inverse row exists for JPY/USD and online fetching is not allowed
- **THEN** the quote status is `missing` and the rate is empty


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
### Requirement: Portfolio aggregates in the base currency

The portfolio snapshot SHALL aggregate cash, market value, equity, realized and unrealized profit and loss, fees, and taxes in the configured base currency and report it in the snapshot field `currency`. The portfolio risk report SHALL compute symbol concentration, sector concentration, and drawdown in the same currency and report it in `currency`. Concentration and sector concentration SHALL each report an `fx_stale` flag that is true when any conversion they used was stale or missing.

#### Scenario: USD aggregation

- **WHEN** `BASE_CURRENCY` is `USD` and the only account is a CNY account holding 7200 CNY of equity with a fresh CNY/USD rate of 0.1389
- **THEN** the snapshot reports `currency` `USD` and `total_equity` 1000.08, and the risk report reports `currency` `USD`

#### Scenario: Default stays CNY

- **WHEN** `BASE_CURRENCY` is unset
- **THEN** snapshot and risk report `currency` equal `CNY` and their totals equal those produced before this change for the same data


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
### Requirement: Missing FX is disclosed in the portfolio

When a portfolio conversion finds no rate, the system SHALL keep the amount unconverted in the totals (so no account disappears from the totals) and SHALL disclose it: the snapshot and the affected account SHALL report `fx_status` `missing` and list the pair as `FROM/TO` in `fx_missing_pairs` (deduplicated and sorted). `fx_status` SHALL be `stale` when no pair is missing but at least one is stale, and `fresh` otherwise. The existing boolean `fx_stale` SHALL remain and SHALL be true whenever `fx_status` is not `fresh`.

#### Scenario: HKD account without rate

- **WHEN** `BASE_CURRENCY` is `USD`, an HKD account holds positions, and no HKD/USD or USD/HKD rate is cached
- **THEN** the snapshot reports `fx_status` `missing`, `fx_missing_pairs` `["HKD/USD"]`, and `fx_stale` true, and the HKD account reports the same `fx_status` and pair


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
### Requirement: FX refresh covers base currency pairs

`POST /api/v1/portfolio/fx/refresh` SHALL refresh, in addition to every trade and cash currency to account currency pair, the pair from each account currency to the base currency whenever they differ. A pair shared by several accounts SHALL be fetched once. The refresh summary counts (`pair_count`, `updated_count`, `stale_count`, `error_count`) SHALL include these pairs.

#### Scenario: Account base to aggregate pair

- **WHEN** `BASE_CURRENCY` is `USD`, two HKD accounts exist with only HKD trades, and refresh is called with online refresh enabled
- **THEN** HKD/USD is fetched exactly once and `pair_count` equals 1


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
### Requirement: New account default base currency

Creating a portfolio account without `base_currency` SHALL store the configured base currency. An explicit `base_currency` SHALL be stored as given (normalized upper-case).

#### Scenario: Omitted base currency

- **WHEN** `BASE_CURRENCY` is `USD` and `POST /api/v1/portfolio/accounts` is called with name and market `cn` but no `base_currency`
- **THEN** the created account has `base_currency` `USD`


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
### Requirement: Portfolio page currency controls

The `/portfolio` page SHALL format every money figure with the currency the API returned for it and SHALL NOT assume `CNY` when the API value is absent; a figure without a known currency SHALL render the missing-figure mark. The new-account form SHALL preselect the snapshot `currency` as its base currency and SHALL offer the base currency as a select whose options are `USD`, `CNY`, `HKD`, `TWD`, `JPY`, and `KRW`. The FX status cell SHALL show a danger-variant badge reading 匯率缺失 (zh-TW) / 汇率缺失 (zh) / FX missing (en) followed by the missing pairs when `fxStatus` is `missing`, the existing stale badge when it is `stale`, and the existing latest badge when it is `fresh`; while `fxStatus` is `missing`, the total equity, total market value, and total cash cells SHALL each carry an unconverted marker with an accessible name.

#### Scenario: Missing pair badge

- **WHEN** the snapshot mock returns `currency` `USD`, `fxStatus` `missing`, and `fxMissingPairs` `["HKD/USD"]`
- **THEN** the FX status cell shows the FX missing badge with the text `HKD/USD`, and the three total cells each carry the unconverted marker

#### Scenario: Form default follows the snapshot

- **WHEN** the snapshot mock returns `currency` `USD` and the user opens the new-account form
- **THEN** the base currency select shows `USD` selected and lists exactly the six supported codes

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