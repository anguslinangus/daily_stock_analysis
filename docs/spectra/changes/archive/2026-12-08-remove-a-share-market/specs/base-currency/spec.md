## MODIFIED Requirements

### Requirement: Base currency setting

The system SHALL read the base currency from the environment key `BASE_CURRENCY` into `Config.base_currency`. Accepted values SHALL be `USD`, `CNY`, `HKD`, `TWD`, `JPY`, and `KRW`, compared case-insensitively and stored upper-case. When the key is unset the base currency SHALL be `USD`. When the key holds any other value the system SHALL log a warning and use `USD`. The key SHALL be registered in the system config registry with category `base`, a `select` control whose options are exactly the accepted values, and an enum validation, so that the Web settings page lists it with labels and descriptions in `zh`, `en`, and `zh-TW`. `.env.example`, `docs/full-guide.md`, and `docs/full-guide_EN.md` SHALL document the key.

#### Scenario: Unset key uses USD

- **WHEN** `BASE_CURRENCY` is not set
- **THEN** `Config.base_currency` equals `USD`

#### Scenario: Valid and invalid values

- **WHEN** the configuration is loaded with a given `BASE_CURRENCY`
- **THEN** `Config.base_currency` takes the resolved value

##### Example: value resolution

| BASE_CURRENCY | Config.base_currency | Warning logged |
| ------------- | -------------------- | -------------- |
| `USD` | `USD` | no |
| `usd` | `USD` | no |
| `CNY` | `CNY` | no |
| `EUR` | `USD` | yes |
| (unset) | `USD` | no |

#### Scenario: Settings page lists the key

- **WHEN** the system config schema is requested from the settings API
- **THEN** it contains `BASE_CURRENCY` in category `base` with `ui_control` `select`, default `USD`, and options `USD`, `CNY`, `HKD`, `TWD`, `JPY`, `KRW`

### Requirement: Market native currency mapping

The system SHALL map markets to native currencies with one shared function: `hk` → `HKD`, `us` → `USD`, `jp` → `JPY`, `kr` → `KRW`, `tw` → `TWD`, the legacy value `cn` → `CNY` (kept only so stored `cn` accounts and reports keep converting), and any other value → `USD`. The portfolio default trade and cash currency for an account market SHALL use this mapping.

#### Scenario: Asian market defaults

- **WHEN** a trade without an explicit currency is recorded in an account whose market is `tw`, `jp`, or `kr`
- **THEN** the stored trade currency is `TWD`, `JPY`, or `KRW` respectively

#### Scenario: Legacy cn account keeps CNY

- **WHEN** the snapshot of a stored account whose market is `cn` is computed
- **THEN** its native currency is `CNY` and it is converted to the base currency with the shared FX service

### Requirement: New account default base currency

Creating a portfolio account without `base_currency` SHALL store the configured base currency. An explicit `base_currency` SHALL be stored as given (normalized upper-case). Creating an account with market `cn` SHALL be rejected with HTTP 422.

#### Scenario: Omitted base currency

- **WHEN** `BASE_CURRENCY` is `USD` and `POST /api/v1/portfolio/accounts` is called with name and market `hk` but no `base_currency`
- **THEN** the created account has `base_currency` `USD`

#### Scenario: cn market rejected for new accounts

- **WHEN** `POST /api/v1/portfolio/accounts` is called with market `cn`
- **THEN** the response is HTTP 422 and no account is created
