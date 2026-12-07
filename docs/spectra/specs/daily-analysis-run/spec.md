# daily-analysis-run Specification

## Purpose

定義一次「每日分析」從啟動、解析自選股、交易日過濾、並行分析、存檔到推送的完整執行流程，以及 CLI 模式、排程、鎖與失敗隔離規則。實作位於 `main.py`、`src/core/pipeline.py`（`StockAnalysisPipeline`）、`src/scheduler.py`、`src/core/trading_calendar.py`、`src/config.py`。

## Requirements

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

---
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

---
### Requirement: 交易日過濾

系統 SHALL 依各股所屬市場的交易所行事曆（當地時區）判斷是否開市，跳過休市市場的股票。判斷失敗時 SHALL 視為開市（fail-open）。

#### Scenario: 全部休市

- **WHEN** 所有股票所屬市場當天都休市
- **THEN** 系統跳過本次分析、不推送，並視為成功結束

#### Scenario: 強制執行

- **WHEN** 帶 `--force-run` 或 `TRADING_DAY_CHECK_ENABLED=false`
- **THEN** 系統略過交易日檢查與啟動去重

---
### Requirement: 單股分析步驟

系統 SHALL 對每支股票依序執行：抓取日 K（`days=30`，當日已存在則跳過）→ 即時報價 → 籌碼 → 基本面 → 技術指標（MA5/10/20/60、MACD 12/26/9、RSI 6/12/24、乖離、量比、支撐壓力）→ 新聞情報 → LLM 分析 → 存入 `analysis_history`。

#### Scenario: 資料不足

- **WHEN** 資料庫中該股日 K 少於 20 根
- **THEN** 技術分析回傳「資料不足」結果，流程繼續

#### Scenario: Agent 模式切換

- **WHEN** 設定 `AGENT_MODE`，或請求指定策略 skills
- **THEN** 該股改用 Agent 流程分析

---
### Requirement: 並行與失敗隔離

系統 SHALL 以 `ThreadPoolExecutor(max_workers)` 並行分析多支股票；單股失敗 SHALL NOT 影響其他股票，失敗結果不列入彙總報告。

#### Scenario: 一支股票出錯

- **WHEN** 某支股票分析拋出例外
- **THEN** 該股回傳 None，其餘股票照常完成並推送

#### Scenario: 大量股票預取

- **WHEN** 分析清單有 5 支以上
- **THEN** 系統先批次預取日 K 與即時報價

---
### Requirement: 報告存檔

系統 SHALL 將彙總 Markdown 存為 `reports/report_YYYYMMDD.md`，大盤復盤存為 `reports/market_review_YYYYMMDD.md`。

#### Scenario: 存檔失敗

- **WHEN** 有股票結果但報告檔寫入失敗
- **THEN** 執行失敗，原因為 `report_save_failed`

#### Scenario: 完全無產出

- **WHEN** 沒有任何股票結果也沒有復盤
- **THEN** 執行失敗，原因為 `no_report`

---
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

---
### Requirement: 排程執行

系統 SHALL 每 30 秒輪詢一次，在 `SCHEDULE_TIMES`（排序去重後的 HH:MM，預設回退 `SCHEDULE_TIME`，再回退 18:00）觸發分析；每次觸發 SHALL 重新載入設定且忽略 `--stocks`。

#### Scenario: 啟動時立即執行去重

- **WHEN** 排程啟動且當日已有涵蓋全部股票的完整執行紀錄
- **THEN** 系統跳過啟動時的立即執行

#### Scenario: 排程任務出錯

- **WHEN** 某次排程分析拋出例外
- **THEN** 系統記錄錯誤並繼續等待下次觸發

---
### Requirement: 設定載入優先序

系統 SHALL 依「行程環境變數 > `.env` 檔 > 程式預設值」載入設定；但 `STOCK_LIST`、排程相關鍵（`SCHEDULE_*`、`RUN_IMMEDIATELY`）優先讀 `.env`，以支援 Web 設定頁熱更新。

#### Scenario: Web 設定頁儲存

- **WHEN** 使用者在 Web 設定頁儲存設定
- **THEN** 系統原子寫入 `.env` 並重建設定實例，不需重啟

---
### Requirement: Market review output without emoji

The market review SHALL produce titles, tables, and prompts without emoji. The localized titles in `src/core/market_review.py` (`root_title`, `push_title` for zh, en, ko) SHALL be plain text such as `# 大盘复盘` and `大盘复盘`. The index tables built by `MarketAnalyzer` SHALL show index change as a signed percentage without a colored marker, independent of `MARKET_REVIEW_COLOR_SCHEME`. The market review prompts (Chinese and English) SHALL instruct the model not to use emoji or decorative symbols in headings or body, replacing the current instruction that allows one emoji per heading. `main.py` SHALL treat a body that already starts with either the new plain title or the legacy title `# 🎯 大盘复盘` / `# 🎯 Market Review` (matched through escape sequences) as titled and SHALL NOT prepend a second title. The merged push headings in `main.py` (大盘复盘, 个股决策仪表盘) SHALL carry no emoji.

#### Scenario: Index change cell

- **WHEN** the index table is built for an index with `change_pct` 1.23 and another with -0.45 under `MARKET_REVIEW_COLOR_SCHEME=red_up`
- **THEN** the cells read `+1.23%` and `-0.45%` with no 🟢, 🔴, or ⚪

#### Scenario: Legacy title is not duplicated

- **WHEN** the LLM body starts with `# 🎯 大盘复盘`
- **THEN** the saved and pushed review keeps one title line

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
