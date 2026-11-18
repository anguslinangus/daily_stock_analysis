## Problem

報告頂端的「分析資料」狀態摘要把「本來就預期會沒有或本來就該這樣取」的資料，當成降級或缺失呈現。以美股（例如 PLTR）為例，目前每份報告都顯示：

- 籌碼（chip）區塊為 `missing`（未取得），說明文字建議使用者「檢查資料源、網路或限流後重跑」，但美股本來就沒有籌碼分布資料，重跑也不會有。
- 行情（quote）區塊為 `fallback`（有限制），並帶 `realtime_provider_fallback` 警告，但未設定長橋時 YFinance 就是美股報價的首選來源，並沒有任何來源失敗。

結果是：美股報告的品質分與等級被壓低（chip 以 `missing` 計 35 分、quote 以 `fallback` 計 65 分），摘要列顯示「2 項有限制・1 項未取得」，讓以美股為主的使用者誤以為資料管線出了問題。

## Root Cause

1. **籌碼「不支援」標記沒有任何寫入端。** `src/services/analysis_context_builder.py` 的 `_build_chip_block` 只有在 `PipelineAnalysisArtifacts.metadata["chip_not_supported"]` 為真時才輸出 `not_supported`；但 `src/core/pipeline.py` 的 `_build_legacy_analysis_artifacts` 與 `_build_agent_analysis_artifacts` 建立的 metadata 只有 `query_id` 與 `trigger_source`。所有實作 `get_chip_distribution` 的資料源（`data_provider/akshare_fetcher.py`、`data_provider/tushare_fetcher.py`、`data_provider/miaoxiang_fetcher.py`）對非 A 股最終都拿不到資料（AkShare 只對美股、港股與 ETF 提前回 `None`，日 / 韓 / 台股原本仍會打到 `stock_cyq_em`），與「抓取失敗」無法區分，於是落入 `missing`。
2. **YFinance 報價的 `source` 一律是泛用的 `fallback`。** `data_provider/realtime_types.py` 的 `RealtimeSource` 沒有 YFinance 成員，`data_provider/yfinance_fetcher.py`（以及 `finnhub_fetcher.py`、`alphavantage_fetcher.py`）建立 `UnifiedRealtimeQuote` 時使用 `RealtimeSource.FALLBACK`。`_build_quote_block` 以 `fallback_from is not None or source == "fallback"` 判定降級，因此即使 `DataFetcherManager.get_realtime_quote` 的美股路由把 YFinance 當首選且 `fallback_from` 為 `None`，仍被標成 `fallback`。

## Proposed Solution

- 在 `data_provider/base.py` 定義籌碼分布支援市場集合（目前只有 `cn`），由 pipeline 依分析標的市場判斷：不支援的市場不呼叫 `get_chip_distribution`，並在 artifacts metadata 寫入 `chip_not_supported: True`，讓既有 `_build_chip_block` 輸出 `not_supported` 與 `chip_not_supported` 原因碼。
- 在 `UnifiedRealtimeQuote` 新增兩個可選欄位 `source_role`（`primary_for_market` 或 `fallback`）與 `source_provider`（例如 `yfinance`），由 `DataFetcherManager._enrich_realtime_quote` 在所有即時報價回傳路徑統一填寫；`source_role` 只由 `fallback_from` 是否存在推導。
- `_build_quote_block` 在 `source_role == "primary_for_market"` 且無 `fallback_from` 時，不再因泛用 `source == "fallback"` 判定降級，並以 `source_provider` 作為顯示來源；quote 區塊 metadata 帶出 `source_role`。
- `analysis_context_pack_overview` 的每個區塊新增可選欄位 `source_role`（持久化 sanitizer 與 API schema 同步允許），供 Web 進階資訊與後續消費者使用。
- Web 前端不需修改：`AnalysisContextSummary.tsx` 已把 `not_supported` 歸入「不適用」層級，並已有 `chip_not_supported` 的 zh / zh-TW / en / ko 說明文字。
- 舊報告相容：已持久化、沒有 `source_role` 的 overview 照原樣呈現（不重新解讀）；沒有 `source_role` 的 quote artifact 仍沿用舊判定。

## Non-Goals (optional)

詳見 design.md 的 Goals / Non-Goals。

## Success Criteria

- 未設定長橋時分析美股（如 PLTR）產生的新報告：quote 區塊為 `available`、`source` 為 `yfinance`、`source_role` 為 `primary_for_market`、無 `realtime_provider_fallback` 警告；chip 區塊為 `not_supported`，原因碼為 `chip_not_supported`。
- 設定長橋且長橋失敗、改由 YFinance 接手時，quote 區塊仍為 `fallback`，`fallback_from` 為 `longbridge`。
- A 股報告的 chip 與 quote 行為與 artifacts metadata 不變（既有 `tests/test_pipeline_market_phase_context.py` 對 metadata 的完全相等斷言不需修改）。
- 沒有 `source_role` 欄位的舊持久化 overview 仍可由 `extract_analysis_context_pack_overview` 讀出並在 Web 呈現，狀態計數不變。
- 新增與既有相關 pytest 全部通過（`tests/test_screening_daily_freshness.py` 的 21 個既有失敗與本變更無關）。

## Impact

- Affected specs: `data-sourcing`（新增需求）、`web-report-status-ui`（新增需求）
- Affected code:
  - Modified: data_provider/base.py, data_provider/realtime_types.py, src/core/pipeline.py, src/services/analysis_context_builder.py, src/analysis_context_pack_overview.py, api/v1/schemas/history.py, docs/analysis-context-pack.md, docs/CHANGELOG.md, tests/test_analysis_context_builder.py, tests/test_analysis_context_pack_overview.py, tests/test_pipeline_market_phase_context.py, tests/test_realtime_quote_fallback_logging.py
  - New: none
  - Removed: none
- API：`AnalysisContextPackOverviewBlock` 追加可選欄位 `source_role`，屬於向後相容的新增欄位。
- 資料品質分：美股新報告的 quote 由 65 分變 100 分、chip 由 35 分變 70 分（依 `_STATUS_SCORES` 與 `_QUALITY_BLOCK_WEIGHTS` 計算），等級可能由 `usable` 提升為 `good`。
