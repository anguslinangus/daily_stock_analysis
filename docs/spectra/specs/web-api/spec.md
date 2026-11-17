# web-api Specification

## Purpose

定義 FastAPI 服務、管理員驗證、非同步分析任務模型，以及 Web / 桌面工作台與 API 的關係。實作位於 `api/`、`src/auth.py`、`src/services/task_queue.py`、`apps/dsa-web`、`apps/dsa-desktop`。

## Requirements

### Requirement: API 路由與靜態前端

系統 SHALL 在 `/api/v1` 下提供 auth、analysis、history、stocks、agent、backtest、portfolio、alerts、decision-signals、screening、system、usage、data、intelligence 等路由群組，並從 `static/` 提供建置後的 React 前端。

#### Scenario: 健康檢查

- **WHEN** 請求 `/api/health`
- **THEN** 回傳健康狀態且不需登入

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

### Requirement: 分析任務模型

`POST /api/v1/analysis/analyze` SHALL 接受 `stock_code` 或 `stock_codes`（最多 50 個，去重）與 `report_type`（simple/detailed/full/brief）。`async_mode=false` 時同步回傳 200 與結果；`async_mode=true` 時回傳 202 與任務 ID。任務佇列預設 3 個 worker。

#### Scenario: 重複提交

- **WHEN** 某股票已在分析中又被提交
- **THEN** 回傳 409

#### Scenario: 即時進度

- **WHEN** 前端連線 `GET /api/v1/analysis/tasks/stream`
- **THEN** 系統以 SSE 推送 `task_created`、`task_started`、`task_progress`、`task_completed`、`task_failed`，每 30 秒送 `heartbeat`

### Requirement: 桌面版

桌面版 SHALL 以 Electron 包裝：在 8000–8100 找空閒埠，以 `--serve-only` 啟動後端，等 `/api/health` 就緒後載入 Web 介面。

#### Scenario: 後端啟動中

- **WHEN** 後端尚未就緒
- **THEN** 桌面版顯示載入頁
