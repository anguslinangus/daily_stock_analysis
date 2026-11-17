# agent-strategy-chat Specification

## Purpose

定義「Agent 策略問股」：多輪對話、LLM 工具呼叫迴圈、策略 YAML 載入與選擇、多策略彙整與串流事件。實作位於 `src/agent/`、`strategies/*.yaml`、`docs/multi-strategy-contract.md`。

## Requirements

### Requirement: 工具呼叫迴圈

系統 SHALL 以 ReAct 迴圈回答問題：呼叫 LLM、執行其要求的工具（即時報價、日 K、籌碼、資金流、趨勢分析、均線、量能、型態、大盤指數、板塊排行、新聞搜尋、持倉、回測摘要等）、把結果送回 LLM，最多 `AGENT_MAX_STEPS`（預設 10）步。

#### Scenario: 超過步數

- **WHEN** 迴圈達到最大步數仍未產出答案
- **THEN** 回傳錯誤並建議調高 `AGENT_MAX_STEPS`

### Requirement: 架構模式

系統 SHALL 依 `AGENT_ARCH` 建立 Agent：`single`（預設，單一執行器）或 `multi`（協調器，模式 quick / standard / full / specialist，分別串接技術、情報、風險、決策等子 Agent）。

#### Scenario: 多 Agent 標準模式

- **WHEN** `AGENT_ARCH=multi` 且未指定模式
- **THEN** 系統以 standard 模式依序執行技術、情報、決策子 Agent

### Requirement: 策略載入

系統 SHALL 從 `strategies/` 與 `AGENT_SKILL_DIR` 載入策略 YAML，必填 `name`、`display_name`、`description`、`instructions`；自訂檔與內建檔同名時以自訂檔覆蓋。內建 15 種策略（如 `bull_trend`、`chan_theory`、`dragon_head`）。

#### Scenario: 自訂策略覆蓋

- **WHEN** `AGENT_SKILL_DIR` 中有與內建同名的策略
- **THEN** 系統使用自訂版本

### Requirement: 策略選擇

系統 SHALL 每次最多選 3 個策略，優先序為：使用者指定 → `AGENT_SKILL_ROUTING=manual` 的設定清單 → 依市場型態（上升、下降、盤整、波動、板塊熱）匹配 → `default_router` 策略。

#### Scenario: 使用者指定策略

- **WHEN** 使用者請求指定 `chan_theory`
- **THEN** 該策略優先被選用，總數不超過 3 個

### Requirement: 多策略彙整

系統 SHALL 將各策略意見正規化為 strong_buy / buy / hold / sell / strong_sell，彙整成唯一的 `dashboard.strategy_synthesis`（含 `final_signal`、`consensus_level`、支持與反對策略）。無效意見 SHALL NOT 進入證據鏈。

#### Scenario: 有效意見不足

- **WHEN** 有效策略意見少於 2 個或總信心為 0
- **THEN** `consensus_level` 為 `insufficient`

### Requirement: 多輪對話與串流

系統 SHALL 將對話 session 存入資料庫以支援追問；`POST /api/v1/agent/chat/stream` SHALL 以 SSE 推送 `accepted`、`thinking`、`tool_start`、`tool_done`、`generating`，以 `done` 或 `error` 結束。

#### Scenario: 長時間無事件

- **WHEN** 串流 300 秒沒有任何事件
- **THEN** 系統送出 `error`「分析超时」

#### Scenario: Session 狀態衝突

- **WHEN** 兩個請求同時修改同一 session
- **THEN** 回傳 409
