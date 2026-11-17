# backtest Specification

## Purpose

定義如何用歷史 AI 建議回測準確度，以及規則型 ETF 輪動回測。實作位於 `src/core/backtest_engine.py`、`src/core/etf_rotation.py`。

## Requirements

### Requirement: 歷史建議回測

系統 SHALL 取 `analysis_history` 中至少 `BACKTEST_MIN_AGE_DAYS`（預設 14）天前的紀錄，依操作建議文字判斷預期方向（up / down / not_down / flat）與倉位（long / cash），用之後 `BACKTEST_EVAL_WINDOW_DAYS`（預設 10）根日 K 評估；只做多。

#### Scenario: 看漲建議命中

- **WHEN** 預期方向為 up 且區間報酬 ≥ +2%（`BACKTEST_NEUTRAL_BAND_PCT`）
- **THEN** 記為 win；≤ −2% 為 loss；其間為 neutral

#### Scenario: 後續資料不足

- **WHEN** 紀錄之後的日 K 不足評估窗口
- **THEN** 記為 `insufficient_data`

### Requirement: 停損停利模擬

系統 SHALL 逐根日 K 檢查：最低價 ≤ 停損價為停損觸發，最高價 ≥ 停利價為停利觸發。

#### Scenario: 同一根同時觸發

- **WHEN** 同一根日 K 同時觸及停損與停利
- **THEN** 記為 `ambiguous`，以停損價出場

### Requirement: 回測彙總指標

系統 SHALL 輸出方向準確率、勝率、中性率、平均個股報酬、平均模擬報酬、停損/停利觸發率、ambiguous 比率、平均首次觸發天數。

#### Scenario: 查看整體績效

- **WHEN** 呼叫 `/api/v1/backtest/performance`
- **THEN** 回傳上述彙總指標

### Requirement: ETF 輪動

`--etf-rotation` SHALL 以雙動能規則（不使用 LLM）：每週或每月最後交易日，依回看期報酬（預設 60 天）排序，只保留正報酬，持有前 N 名等權；空位放入避險資產（預設 511880）或現金；持有中的 ETF 落在 2 個百分點緩衝內則不換。交易成本為 10bps × 換手率。

#### Scenario: 產出 ETF 報告

- **WHEN** 執行 `python main.py --etf-rotation`
- **THEN** 產生 `reports/etf_rotation_YYYYMMDD.md`，含最新信號、與等權基準比較的 CAGR、波動、Sharpe、最大回撤、Calmar
