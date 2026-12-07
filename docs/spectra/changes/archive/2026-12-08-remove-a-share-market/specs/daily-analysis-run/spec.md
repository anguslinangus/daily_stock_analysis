## MODIFIED Requirements

### Requirement: 執行模式分派

The system SHALL choose the run mode from CLI arguments in this order: `--serve-only` (service only) → `--backtest` → `--market-review` (market review only) → `--schedule` or `SCHEDULE_ENABLED` (scheduled) → single run (`RUN_IMMEDIATELY`). The `--etf-rotation` argument SHALL no longer exist.

#### Scenario: 單次執行

- **WHEN** `python main.py` is run
- **THEN** the system takes the global analysis lock, analyses every supported stock in `STOCK_LIST`, produces the report, and pushes it

#### Scenario: 只抓資料

- **WHEN** `--dry-run` is given
- **THEN** the system only fetches and stores market data and does not call the LLM

#### Scenario: 不推送

- **WHEN** `--no-notify` is given
- **THEN** the system finishes analysis and storage but sends no notification

#### Scenario: GitHub Actions 中不啟動服務

- **WHEN** the environment variable `GITHUB_ACTIONS=true` is set
- **THEN** the system SHALL NOT start the Web service even if `WEBUI_ENABLED` is set

#### Scenario: ETF rotation flag is gone

- **WHEN** `python main.py --etf-rotation` is run
- **THEN** argument parsing fails with exit code 2 and `python main.py --help` does not list `--etf-rotation`

### Requirement: 自選股解析

The system SHALL decide the analysis list by priority: `--portfolio futu` (Futu live holdings) > `--stocks` > `STOCK_LIST`. The list SHALL be de-duplicated by canonical code. Mainland A-share codes in `STOCK_LIST` or in Futu holdings SHALL be skipped with one warning per run that lists the skipped codes; mainland A-share codes passed with `--stocks` SHALL reject the whole run.

#### Scenario: 含不支援代碼

- **WHEN** any code in `--stocks` cannot be resolved, or is a mainland A-share code
- **THEN** the whole run is rejected with exit code 1 and the message names the code and the error code `unsupported_market_cn` for A-share codes

#### Scenario: Legacy A-share codes in STOCK_LIST

- **WHEN** `STOCK_LIST` is `600519,AAPL`
- **THEN** only `AAPL` is analysed and one warning contains `skipped_a_share_codes=600519`

#### Scenario: 空清單

- **WHEN** `STOCK_LIST` is empty, or contains only A-share codes, and market review is not enabled
- **THEN** the run fails with reason `empty_stock_list`

### Requirement: 大盤復盤

The system SHALL run the market review after stock analysis (unless `--no-market-review`), running each configured region in turn and merging the results; the review SHALL be mutually exclusive through an in-process lock plus a file lock. `MARKET_REVIEW_REGION` SHALL accept a comma-separated subset of `hk`, `us`, `jp`, `kr`, `tw`, or `both`, where `both` means `hk,us,jp,kr,tw`. When the key is unset or no listed value is valid the region SHALL be `us`. A `cn` entry SHALL be dropped with one logged warning. The review SHALL NOT produce A-share index, breadth, limit-up/limit-down, or sector ranking content.

#### Scenario: 復盤已在執行

- **WHEN** the review lock is already held
- **THEN** this review is skipped

#### Scenario: LLM 無回應

- **WHEN** the LLM returns empty content during the review
- **THEN** the system uses the template review

#### Scenario: 合併推送

- **WHEN** `MERGE_EMAIL_NOTIFICATION` is set and `--single-notify` is not given
- **THEN** the system merges the market review with the stock dashboards into one push

#### Scenario: Region resolution without cn

- **WHEN** the configuration is loaded with a given `MARKET_REVIEW_REGION`
- **THEN** the review regions are resolved as in the example

##### Example: region resolution

| MARKET_REVIEW_REGION | Regions run | Warning logged |
| -------------------- | ----------- | -------------- |
| (unset) | us | no |
| `cn` | us | yes |
| `cn,hk` | hk | yes |
| `both` | hk, us, jp, kr, tw | no |
| `us,tw` | us, tw | no |
| `xx` | us | yes |
