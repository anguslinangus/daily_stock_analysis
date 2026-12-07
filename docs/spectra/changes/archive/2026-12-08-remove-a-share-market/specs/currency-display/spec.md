## MODIFIED Requirements

### Requirement: Base currency equivalent in reports

Wherever a report renders a sniper point price (notification Markdown, Jinja report templates, and the history full-report Markdown), the system SHALL append an equivalent in the base currency when the stock's native currency differs from the base currency and a price can be parsed from the value. The equivalent SHALL be computed with the shared FX service using the report date as the as-of date, allowing an online fetch only when the report date is today. The rendered form SHALL be: fresh → `native（≈ base）`; stale → `native（≈ base，汇率过期）`; missing → `native（无汇率）`; English and Korean reports SHALL use `(≈ base)`, `(≈ base, stale FX)`, and `(FX unavailable)`; zh-TW reports SHALL show the Traditional Chinese conversion of the Chinese text. When the native currency equals the base currency, or no price can be parsed, the value SHALL be rendered unchanged. The stored model output SHALL NOT be rewritten.

#### Scenario: Equivalent forms

- **WHEN** a Chinese report with `BASE_CURRENCY` `USD` renders a sniper value
- **THEN** it reads as in the example

##### Example: sniper rendering

| Stock | Raw value | FX HKD/USD | Rendered |
| ----- | --------- | ---------- | -------- |
| `hk00700` | `理想买入点：HK$320.40（在MA5附近）` | fresh 0.1282 | `HK$320.40（在MA5附近）（≈ $41.08）` |
| `hk00700` | `HK$320.40` | stale 0.1282 | `HK$320.40（≈ $41.08，汇率过期）` |
| `hk00700` | `HK$320.40` | missing | `HK$320.40（无汇率）` |
| `AAPL` | `$185.20` | n/a | `$185.20` |
| `hk00700` | `N/A` | fresh | `N/A` |

#### Scenario: Default base currency leaves US reports unchanged

- **WHEN** `BASE_CURRENCY` is unset and a Chinese report for `AAPL` is rendered
- **THEN** the sniper values and quote table text carry no equivalent suffix

### Requirement: Key price levels show base equivalent

The stock report detail response SHALL include `meta.currency_context` with the native currency of the stock, the base currency, the native-to-base rate, its FX status, and its rate date, computed with the shared FX service using the report date as the as-of date and allowing an online fetch only when the report date is today; an FX failure SHALL leave the field null without failing the response. The home page key price levels panel SHALL show, under each level that has a price (including the current price row), the base currency equivalent in the same form as reports (`≈ $41.08`, the stale marker, or the FX missing marker without a number) when the native currency differs from the base currency. When the native currency equals the base currency, or `currency_context` is absent, the panel SHALL render as before.

#### Scenario: HK levels with USD base

- **WHEN** the report mock for `hk00700` has ideal buy `320.40` and `currencyContext` `{nativeCurrency: "HKD", baseCurrency: "USD", rate: 0.1282, fxStatus: "fresh"}`
- **THEN** the ideal buy row shows `320.40` with `≈ $41.08` beneath it

#### Scenario: US stock levels unchanged

- **WHEN** the report mock for `AAPL` has `currencyContext` with `nativeCurrency` `USD` and `baseCurrency` `USD`
- **THEN** no equivalent line is shown

#### Scenario: Missing rate on key levels

- **WHEN** the report mock for `hk00700` has `fxStatus` `missing` and `rate` null
- **THEN** each priced row shows the FX missing marker and no `$` value

### Requirement: Screening thresholds carry a currency

A screening strategy SHALL accept an optional `screening.threshold_currency` whose value is one of `USD`, `CNY`, `HKD`, `TWD`, `JPY`, `KRW`; when omitted it SHALL be `USD`, and any other value SHALL fail strategy loading with a `ValueError`. Before hard filters are applied, `amount_min`, `market_cap_min`, and `market_cap_max` SHALL be converted from the threshold currency to the native currency of the screened market (`us` → USD) with the shared FX service, allowing an online fetch. A stale rate SHALL be used and SHALL add a degradation entry naming the pair and rate date. A missing rate SHALL stop the run with an error naming the pair. The hard-filter check endpoint SHALL apply the same conversion. The strategy list SHALL expose `threshold_currency` and, for each active amount threshold, its key, value, and currency. Screening SHALL accept only market `us`.

#### Scenario: Built-in strategies use USD

- **WHEN** a built-in strategy screens market `us`
- **THEN** its `threshold_currency` is `USD`, its thresholds are applied unconverted, and no FX lookup is made

#### Scenario: Foreign-currency thresholds are converted

- **WHEN** a strategy with `threshold_currency: HKD` and `amount_min: 78000000` screens market `us` with a fresh HKD/USD rate of 0.1282
- **THEN** stocks whose `amount` is below 9999600 are filtered out and stocks at or above it remain

#### Scenario: Missing rate stops the run

- **WHEN** a strategy with `threshold_currency: HKD` screens market `us` and no HKD/USD rate can be obtained
- **THEN** the run fails with an error message containing `HKD/USD` and no candidates are returned

#### Scenario: cn market rejected

- **WHEN** a screening run is requested with market `cn`
- **THEN** the response is HTTP 422

## REMOVED Requirements

### Requirement: Market review turnover equivalent

**Reason**: Aggregate turnover comes only from A-share market statistics (`has_market_stats` is true only for the removed `cn` profile); no remaining region produces it.
**Migration**: Market review breadth payloads no longer carry `total_amount`, `total_amount_base`, `turnover_unit`, `base_currency`, or `fx_status`; stored reviews keep their text unchanged.
