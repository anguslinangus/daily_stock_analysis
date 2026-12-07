# web-api Specification

## Purpose

定義 FastAPI 服務、管理員驗證、非同步分析任務模型，以及 Web / 桌面工作台與 API 的關係。實作位於 `api/`、`src/auth.py`、`src/services/task_queue.py`、`apps/dsa-web`、`apps/dsa-desktop`。

## Requirements

### Requirement: API 路由與靜態前端

系統 SHALL 在 `/api/v1` 下提供 auth、analysis、history、stocks、agent、backtest、portfolio、alerts、decision-signals、screening、system、usage、data、intelligence 等路由群組，並從 `static/` 提供建置後的 React 前端。

#### Scenario: 健康檢查

- **WHEN** 請求 `/api/health`
- **THEN** 回傳健康狀態且不需登入

---
### Requirement: 管理員驗證

系統 SHALL 在 `ADMIN_AUTH_ENABLED` 時要求所有 `/api/v1/*` 請求帶有效的 `dsa_session` cookie（HMAC 簽章，預設 24 小時過期），登入、auth 狀態、健康檢查、文件頁除外。密碼 SHALL 以 PBKDF2 雜湊儲存，至少 6 字元。

#### Scenario: 未登入存取

- **WHEN** 啟用驗證時無 cookie 呼叫 `/api/v1/history`
- **THEN** 回傳 401 `{"error":"unauthorized"}`

#### Scenario: 暴力登入

- **WHEN** 同一 IP 在 300 秒內登入失敗 5 次
- **THEN** 回傳 429

#### Scenario: 關閉驗證

- **WHEN** 請求關閉登入
- **THEN** 系統要求輸入目前密碼，僅有有效 session 不足

---
### Requirement: 分析任務模型

`POST /api/v1/analysis/analyze` SHALL 接受 `stock_code` 或 `stock_codes`（最多 50 個，去重）與 `report_type`（simple/detailed/full/brief）。`async_mode=false` 時同步回傳 200 與結果；`async_mode=true` 時回傳 202 與任務 ID。任務佇列預設 3 個 worker。

#### Scenario: 重複提交

- **WHEN** 某股票已在分析中又被提交
- **THEN** 回傳 409

#### Scenario: 即時進度

- **WHEN** 前端連線 `GET /api/v1/analysis/tasks/stream`
- **THEN** 系統以 SSE 推送 `task_created`、`task_started`、`task_progress`、`task_completed`、`task_failed`，每 30 秒送 `heartbeat`

---
### Requirement: 桌面版

桌面版 SHALL 以 Electron 包裝：在 8000–8100 找空閒埠，以 `--serve-only` 啟動後端，等 `/api/health` 就緒後載入 Web 介面。

#### Scenario: 後端啟動中

- **WHEN** 後端尚未就緒
- **THEN** 桌面版顯示載入頁

---
### Requirement: A-share writes are rejected

Every API request that creates or re-runs work for a stock (analysis, watchlist edits, alert rules, portfolio trades, decision signal creation, agent chat stock context) SHALL reject mainland A-share codes with HTTP 400 and the body `{"error_code": "unsupported_market_cn", "message": <message naming the code>}`. Request models SHALL NOT accept the market value `cn`; a request carrying it SHALL fail validation with HTTP 422. The Web client SHALL NOT offer `cn`, `CN`, or `BSE` as a market option and SHALL show the API message when the API rejects a code.

#### Scenario: Analyze an A-share code

- **WHEN** `POST /api/v1/analysis/analyze` is called with `stock_code` `600519`
- **THEN** the response is HTTP 400 with `error_code` `unsupported_market_cn` and no task is queued

#### Scenario: Web home input

- **WHEN** a user enters `600519` in the home analysis input and submits
- **THEN** the page shows the rejection message and no report is opened

---
### Requirement: Legacy A-share records stay readable

Response models SHALL keep accepting the stored market value `cn`. Reading analysis history, decision signals, portfolio accounts, positions, and trades that carry a mainland A-share code or market `cn` SHALL succeed and render; the Web client SHALL label such a market as 陸股（已停用） in zh-TW, 陆股（已停用） in zh, and `CN (retired)` in en. Re-analysing, adding trades to a `cn` account, or creating a new record for such a code SHALL be rejected as defined in "A-share writes are rejected". Deleting such records SHALL remain allowed. No stored row SHALL be migrated or deleted by this change.

#### Scenario: Open a stored A-share report

- **WHEN** the history detail for a stored `600519` analysis is requested
- **THEN** the response is HTTP 200 with the stored content, and the Web report page renders it

#### Scenario: Legacy cn account

- **WHEN** the portfolio page loads with a stored account whose market is `cn`
- **THEN** the account is listed with the retired market label, its positions are shown with CNY values and base currency equivalents, and the add-trade action for it is disabled

#### Scenario: Legacy cn decision signal

- **WHEN** the decision signal list contains a stored signal with market `cn`
- **THEN** it is listed with the retired market label and the market filter offers no `cn` option
