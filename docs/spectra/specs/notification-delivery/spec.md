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

### Requirement: 路由

系統 SHALL 依路由類型 `report` / `alert` / `system_error` 與對應的 `NOTIFICATION_*_CHANNELS` 選擇管道：未設定代表全部已設定管道；有設定則取交集，交集為空時 SHALL NOT 回退到全部管道。

#### Scenario: 警報只發 Telegram

- **WHEN** `NOTIFICATION_ALERT_CHANNELS=telegram`
- **THEN** 警報只送 Telegram，報告仍送全部管道

#### Scenario: Bot 觸發的任務

- **WHEN** 分析由 Bot 訊息觸發
- **THEN** 結果只回覆來源對話，不廣播到靜態管道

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

### Requirement: 分段與 Markdown 轉圖片

系統 SHALL 依各管道長度限制分段（如企業微信 4000 位元組、Telegram 4096 UTF-16 單位、Discord 2000 字元）。設定轉圖片的管道 SHALL 將 Markdown 轉成圖片送出；內容超過 `MARKDOWN_TO_IMAGE_MAX_CHARS`（預設 15000）、轉換失敗、或企業微信圖片超過 2MB 時 SHALL 改送文字。

#### Scenario: Telegram Markdown 解析失敗

- **WHEN** Telegram 拒絕 Markdown 格式
- **THEN** 系統改以純文字重送

### Requirement: 管道失敗隔離與重試

單一管道失敗 SHALL NOT 影響其他管道或分析流程。推送結果 SHALL 為 `sent`、`partial_failed`、`all_failed`、`no_channel`、`noise_suppressed` 之一。Telegram 與 Discord 遇 429 SHALL 依 `retry_after` 重試最多 3 次。

#### Scenario: 部分失敗

- **WHEN** 3 個管道中 1 個失敗
- **THEN** 其他 2 個照常送達，狀態為 `partial_failed`

### Requirement: 價格與指標警報

系統 SHALL 在 `AGENT_EVENT_MONITOR_ENABLED` 時定期評估啟用中的警報規則（價格穿越、漲跌幅、爆量、均線/RSI/MACD/KDJ/CCI 指標、持倉、大盤燈號），觸發時以 `alert` 路由推送；每條規則預設冷卻 24 小時。

#### Scenario: 測試警報規則

- **WHEN** 呼叫 `/api/v1/alerts/*` 的 test
- **THEN** 系統僅試算，不推送、不寫歷史
