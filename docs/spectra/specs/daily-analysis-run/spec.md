# daily-analysis-run Specification

## Purpose

定義一次「每日分析」從啟動、解析自選股、交易日過濾、並行分析、存檔到推送的完整執行流程，以及 CLI 模式、排程、鎖與失敗隔離規則。實作位於 `main.py`、`src/core/pipeline.py`（`StockAnalysisPipeline`）、`src/scheduler.py`、`src/core/trading_calendar.py`、`src/config.py`。

## Requirements

### Requirement: 執行模式分派

系統 SHALL 依 CLI 參數按以下順序決定執行模式：`--serve-only`（僅服務）→ `--backtest` → `--etf-rotation` → `--market-review`（僅大盤復盤）→ `--schedule` 或 `SCHEDULE_ENABLED`（排程）→ 單次執行（`RUN_IMMEDIATELY`）。

#### Scenario: 單次執行

- **WHEN** 執行 `python main.py`
- **THEN** 系統取得全域分析鎖後分析 `STOCK_LIST` 全部股票，產生報告並推送

#### Scenario: 只抓資料

- **WHEN** 帶 `--dry-run`
- **THEN** 系統只抓取並儲存行情資料，不呼叫 LLM

#### Scenario: 不推送

- **WHEN** 帶 `--no-notify`
- **THEN** 系統完成分析與存檔，但不發送任何通知

#### Scenario: GitHub Actions 中不啟動服務

- **WHEN** 環境變數 `GITHUB_ACTIONS=true`
- **THEN** 即使設定 `WEBUI_ENABLED` 也 SHALL NOT 啟動 Web 服務

---
### Requirement: 自選股解析

系統 SHALL 依優先序決定分析清單：`--portfolio futu`（富途真實持倉）> `--stocks` > `STOCK_LIST`。清單 SHALL 以標準代碼去重。

#### Scenario: 含不支援代碼

- **WHEN** `--stocks` 中有任一無法解析的代碼
- **THEN** 整次執行被拒絕，結束碼為 1

#### Scenario: 空清單

- **WHEN** `STOCK_LIST` 為空且未啟用大盤復盤
- **THEN** 執行失敗，原因為 `empty_stock_list`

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

系統 SHALL 在個股分析後執行大盤復盤（除非 `--no-market-review`），多市場依序執行後合併；復盤以行程內鎖加檔案鎖互斥。

#### Scenario: 復盤已在執行

- **WHEN** 復盤鎖已被持有
- **THEN** 本次復盤被跳過

#### Scenario: LLM 無回應

- **WHEN** 復盤時 LLM 回傳空內容
- **THEN** 系統使用模板復盤

#### Scenario: 合併推送

- **WHEN** 設定 `MERGE_EMAIL_NOTIFICATION` 且未帶 `--single-notify`
- **THEN** 系統把大盤復盤與個股儀表板合併成一則推送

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
  - data_provider/tushare_fetcher.py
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
  - scripts/fetch_tushare_stock_list.py
  - tests/fixtures/push_samples.py
  - bot/models.py
  - docs/README_CHT.md
  - src/share_image.py
  - .github/scripts/ai_review.py
  - tests/fixtures/push_golden/dashboard_report.md
  - scripts/generate_index_from_csv.py
  - src/agent/executor.py
  - src/services/etf_rotation_service.py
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
  - docs/TUSHARE_STOCK_LIST_GUIDE.md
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
  - strategies/emotion_cycle.yaml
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