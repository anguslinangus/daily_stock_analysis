# chat-bot Specification

## Purpose

定義聊天機器人如何接收訊息、驗證、限流、解析指令並回覆。實作位於 `bot/`（`handler.py`、`dispatcher.py`、`commands/`、`platforms/`）。

## Requirements

### Requirement: 接入方式

系統 SHALL 支援釘釘 webhook，以及釘釘、飛書 Stream（WebSocket）模式；Stream 模式在 `DINGTALK_STREAM_ENABLED` / `FEISHU_STREAM_ENABLED` 時隨主程式啟動。

#### Scenario: Bot 關閉

- **WHEN** `bot_enabled` 為 false
- **THEN** webhook 回傳成功但不處理訊息

#### Scenario: 簽章錯誤

- **WHEN** webhook 簽章驗證失敗
- **THEN** 回傳 403

---
### Requirement: 指令處理順序

系統 SHALL 依序執行：每位使用者滑動視窗限流（預設 60 秒 10 次）→ 指令解析（`/` 前綴或中文關鍵字）→ 未知指令報錯 → 管理員權限檢查（`BOT_ADMIN_USERS`）→ 參數驗證 → 執行。

#### Scenario: 請求過於頻繁

- **WHEN** 使用者 60 秒內送出第 11 次請求
- **THEN** 回覆「请求过于频繁」且不執行

#### Scenario: 執行出錯

- **WHEN** 指令執行拋出例外
- **THEN** 回覆「命令执行失败」加錯誤摘要（最多 100 字元）

---
### Requirement: 指令集

系統 SHALL 提供下列指令：`/analyze`（分析單股，非同步）、`/market`（大盤復盤）、`/batch`（分析整份自選股）、`/ask`（Agent 問股，最多 5 支並行）、`/chat`（自由提問）、`/research`（深度研究）、`/strategies`（列出策略）、`/history`（自己的對話紀錄）、`/status`、`/help`。`/ask`、`/chat`、`/research` SHALL 需啟用 Agent 模式。

#### Scenario: 分析未知股票

- **WHEN** `/analyze` 的目標無法解析或有歧義
- **THEN** 回覆錯誤且不提交任務

#### Scenario: 大盤復盤已在跑

- **WHEN** 已有復盤在執行時送出 `/market`
- **THEN** 系統拒絕並提示

#### Scenario: 自然語言提問

- **WHEN** 私聊或 @機器人 送出非指令文字
- **THEN** 系統判斷意圖後轉給 `/ask` 處理

---
### Requirement: Bot replies carry no emoji

Every reply built under `bot/` (command replies, help, status, strategy list, history, errors from `BotResponse`) SHALL contain no character matched by `src.report_marks.EMOJI_RE`. Status values SHALL be words (已启用/未启用 in the bot's language); the active strategy marker SHALL be the text （启用中）; error replies SHALL start with the word 错误： instead of a symbol; history roles SHALL read 用户 and 助手; section headings SHALL be bold text without prefix symbols. When a bot reply embeds report text produced by the analyzer, checklist states SHALL use the native marks defined by the notification-delivery capability.

#### Scenario: Status command

- **WHEN** `/status` runs with AI configured and one notification channel disabled
- **THEN** the reply lists the AI service as 已启用 and the channel as 未启用 and contains no emoji

#### Scenario: Error reply

- **WHEN** `BotResponse.error_response("参数缺失")` is built
- **THEN** its text is `错误：参数缺失`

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