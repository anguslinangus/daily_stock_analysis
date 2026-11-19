# notification-delivery Specification

## Purpose

定義分析報告、警報、系統錯誤如何路由到各推送管道，並處理分段、轉圖片、降噪與失敗隔離。實作位於 `src/notification.py`（`NotificationService`）、`src/notification_sender/`、`src/notification_routing.py`、`src/notification_noise.py`、`src/md2img.py`。

## Requirements

### Requirement: 支援管道與啟用條件

系統 SHALL 支援 wechat、dingtalk、feishu、telegram、email、pushover、ntfy、gotify、pushplus、serverchan3、custom、discord、slack、astrbot 共 14 種靜態管道。設定管道的必要鍵即啟用該管道；成對鍵（如 Telegram token + chat_id）SHALL 兩者皆有才啟用。

#### Scenario: 沒有任何管道

- **WHEN** 沒有設定任何管道
- **THEN** 推送狀態為 `no_channel`

#### Scenario: 檢查通知設定

- **WHEN** 執行 `--check-notify`
- **THEN** 系統唯讀檢查設定；零管道或成對鍵只設一邊時結束碼為 1

---
### Requirement: 路由

系統 SHALL 依路由類型 `report` / `alert` / `system_error` 與對應的 `NOTIFICATION_*_CHANNELS` 選擇管道：未設定代表全部已設定管道；有設定則取交集，交集為空時 SHALL NOT 回退到全部管道。

#### Scenario: 警報只發 Telegram

- **WHEN** `NOTIFICATION_ALERT_CHANNELS=telegram`
- **THEN** 警報只送 Telegram，報告仍送全部管道

#### Scenario: Bot 觸發的任務

- **WHEN** 分析由 Bot 訊息觸發
- **THEN** 結果只回覆來源對話，不廣播到靜態管道

---
### Requirement: 降噪

系統 SHALL 依序檢查最低嚴重度、靜音時段、去重 TTL、冷卻時間，決定是否抑制靜態管道推送；降噪 SHALL NOT 影響 Bot 對話回覆。所有降噪設定預設關閉。

#### Scenario: 靜音時段

- **WHEN** 報告產生時間落在 `HH:MM-HH:MM` 靜音時段內
- **THEN** 推送狀態為 `noise_suppressed`

#### Scenario: 降噪本身出錯

- **WHEN** 降噪檢查拋出例外
- **THEN** 系統照常推送（fail-open）

#### Scenario: 全部管道失敗

- **WHEN** 推送全部失敗
- **THEN** 去重與冷卻紀錄不被保留，下次可重送

---
### Requirement: 分段與 Markdown 轉圖片

系統 SHALL 依各管道長度限制分段（如企業微信 4000 位元組、Telegram 4096 UTF-16 單位、Discord 2000 字元）。設定轉圖片的管道 SHALL 將 Markdown 轉成圖片送出；內容超過 `MARKDOWN_TO_IMAGE_MAX_CHARS`（預設 15000）、轉換失敗、或企業微信圖片超過 2MB 時 SHALL 改送文字。

#### Scenario: Telegram Markdown 解析失敗

- **WHEN** Telegram 拒絕 Markdown 格式
- **THEN** 系統改以純文字重送

---
### Requirement: 管道失敗隔離與重試

單一管道失敗 SHALL NOT 影響其他管道或分析流程。推送結果 SHALL 為 `sent`、`partial_failed`、`all_failed`、`no_channel`、`noise_suppressed` 之一。Telegram 與 Discord 遇 429 SHALL 依 `retry_after` 重試最多 3 次。

#### Scenario: 部分失敗

- **WHEN** 3 個管道中 1 個失敗
- **THEN** 其他 2 個照常送達，狀態為 `partial_failed`

---
### Requirement: 價格與指標警報

系統 SHALL 在 `AGENT_EVENT_MONITOR_ENABLED` 時定期評估啟用中的警報規則（價格穿越、漲跌幅、爆量、均線/RSI/MACD/KDJ/CCI 指標、持倉、大盤燈號），觸發時以 `alert` 路由推送；每條規則預設冷卻 24 小時。

#### Scenario: 測試警報規則

- **WHEN** 呼叫 `/api/v1/alerts/*` 的 test
- **THEN** 系統僅試算，不推送、不寫歷史

---
### Requirement: Push text uses native marks instead of emoji

Every push text produced by `NotificationService` (single stock, dashboard, daily, WeChat dashboard and summary, brief, aggregate, stock summary, simple alert), by `report_renderer` with `templates/report_markdown.j2`, `templates/report_wechat.j2`, and `templates/report_brief.j2`, by the merged push in `main.py`, by price and volume alerts in `src/agent/events.py`, and by every sender's title or subject in `src/notification_sender/` SHALL contain no character matched by `src.report_marks.EMOJI_RE`. State SHALL be shown with the native marks of the web `StatusMark`: `■` pass, `□` check, `◆` fail, each followed by its localized label (zh 通过/待查/不符, zh-TW 通過/待查/不符, en Pass/Check/Fail, ko 통과/확인 필요/불일치); an item without a state SHALL show no mark. Marks SHALL be used only for checklist items and the price bias status. Signal levels SHALL be shown as the localized signal word in full-width brackets (`【减仓】`; English `[Reduce]`), the buy/watch/sell count line SHALL read `买入 N · 观望 N · 卖出 N` in the report language, headings SHALL carry no prefix symbol, yes/no values SHALL be words, and price changes SHALL be signed numbers. Checklist lines SHALL be rendered from `parse_checklist_item` state, never by echoing the raw item prefix, so legacy emoji, native marks, and word prefixes in stored or new LLM output produce identical push text.

#### Scenario: Reduce signal dashboard

- **WHEN** `generate_dashboard_report` renders the reduce-signal sample (`operation_advice` 减仓, checklist `["❌ 检查项1：多头排列", "✅ 检查项2：乖离率合理", "⚠️ 检查项3：量能配合"]`, `bias_status` 安全) in zh
- **THEN** the output contains `【减仓】`, the lines `- ◆ 不符 多头排列`, `- ■ 通过 乖离率合理`, `- □ 待查 量能配合`, the bias cell `■ 安全`, and no character matched by `EMOJI_RE`

#### Scenario: Prefix-independent rendering

- **WHEN** the same sample is rendered three times with checklist prefixes written as legacy emoji, as `◆`/`■`/`□`, and as 不符/通过/待查 words
- **THEN** the three push texts are identical for every renderer

#### Scenario: Sender titles

- **WHEN** the email, Pushover, ntfy, Gotify, PushPlus, ServerChan3 and custom webhook senders build their title or subject for 2026-01-02
- **THEN** each title is plain text such as `股票智能分析报告 - 2026-01-02` with no emoji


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

---
### Requirement: Push output is locked by reviewed golden files


#### Scenario: Unreviewed format drift

- **WHEN** a renderer's output changes and `UPDATE_PUSH_GOLDEN` is not set
- **THEN** the golden test fails and prints a unified diff between the golden file and the new output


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

---
### Requirement: Paging and plain-text conversion markers are plain text

Split messages SHALL end each part with the page marker `({i}/{n})` on its own paragraph, and `PAGE_MARKER_SAFE_BYTES` and `PAGE_MARKER_SAFE_LEN` SHALL reserve exactly the size of the longest marker `(9999/9999)` plus its two leading newlines. `format_feishu_markdown` SHALL convert a Markdown quote line to `「{quote}」` and SHALL not add any emoji; the Feishu file-content header SHALL carry no emoji.

#### Scenario: Page marker budget

- **WHEN** a message is split into 3 parts for a byte-limited channel
- **THEN** each part ends with `(1/3)`, `(2/3)`, `(3/3)` respectively and no part exceeds the channel byte limit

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