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

### Requirement: 指令處理順序

系統 SHALL 依序執行：每位使用者滑動視窗限流（預設 60 秒 10 次）→ 指令解析（`/` 前綴或中文關鍵字）→ 未知指令報錯 → 管理員權限檢查（`BOT_ADMIN_USERS`）→ 參數驗證 → 執行。

#### Scenario: 請求過於頻繁

- **WHEN** 使用者 60 秒內送出第 11 次請求
- **THEN** 回覆「请求过于频繁」且不執行

#### Scenario: 執行出錯

- **WHEN** 指令執行拋出例外
- **THEN** 回覆「命令执行失败」加錯誤摘要（最多 100 字元）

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
