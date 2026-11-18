## Context

`AnalysisContextPack`（分析輸入資料包）由 `src/services/analysis_context_builder.py` 的 `AnalysisContextBuilder.build` 從 pipeline 已抓到的 artifacts 組裝，再由 `src/analysis_context_pack_overview.py` 的 `render_analysis_context_pack_overview` 投影成低敏摘要，持久化於 `context_snapshot.analysis_context_pack_overview`，經 `api/v1/schemas/history.py` 的 `AnalysisContextPackOverviewBlock` 回給 Web，由 `apps/dsa-web/src/components/report/AnalysisContextSummary.tsx` 依 `web-report-status-ui` 規格分成 正常 / 有限制 / 未取得 / 不適用 四個層級呈現。

目前兩個「預期中的資料缺口」被誤判成降級：

- 籌碼：`_build_chip_block` 已支援 `metadata["chip_not_supported"]`，但 `src/core/pipeline.py` 的 `_build_legacy_analysis_artifacts` / `_build_agent_analysis_artifacts` 從不寫入。三個籌碼資料源（AkShare、Tushare、妙想）最終對非 A 股都拿不到資料，但守門不一致：AkShare 只對美股、港股與 ETF 提前回 `None`，日 / 韓 / 台股代碼原本仍會打到 `stock_cyq_em` 再失敗或回空。
- 報價：`data_provider/yfinance_fetcher.py`、`finnhub_fetcher.py`、`alphavantage_fetcher.py` 以 `RealtimeSource.FALLBACK` 建立報價；`_build_quote_block` 把 `source == "fallback"` 一律當降級。美股路由（`DataFetcherManager.get_realtime_quote`）在未設定長橋時本來就以 `YfinanceFetcher` 為首選，成功時 `fallback_from` 為 `None`。日 / 韓 / 台股路由只用 YFinance。

限制：builder 模組必須維持 zero-fetch、不 import 資料源或儲存層（`tests/test_analysis_context_builder.py::test_builder_module_stays_zero_fetch_and_zero_storage_import`）；已持久化的 overview 不可因本變更而無法讀出。

## Goals / Non-Goals

**Goals:**

- 籌碼分布不支援的市場（目前為 `cn` 以外的已知市場）產生的新報告，chip 區塊為 `not_supported`，原因碼 `chip_not_supported`。
- 報價由該市場路由的首選來源成功取得時，quote 區塊不因泛用 `fallback` 列舉值而被標成降級；真正的「首選失敗、改由次選接手」仍標 `fallback`。
- overview 區塊帶出可選的 `source_role`，讓下游能區分「預期的來源選擇」與「真正的降級」。
- 舊報告與舊 artifact（沒有新欄位）照舊呈現。

**Non-Goals:**

- 不新增 `RealtimeSource.YFINANCE` 等列舉成員、不改變任何資料源回傳的 `source` 值。
- 不改 `_STATUS_SCORES`、`_QUALITY_BLOCK_WEIGHTS`、`not_supported` 的 70 分等評分常數。
- 不處理指數目標（`INDEX_SKIP_MODULES` 跳過籌碼）、A 股 ETF、`ENABLE_CHIP_DISTRIBUTION=false` 時的 chip 狀態；三者仍維持 `missing`。
- 不處理港股在長橋未設定時 `fallback_from=longbridge` 是否也屬預期（另案評估）。
- 不改技術面 `partial`（盤中即時疊加）判定。
- 不修改 Web 前端、樣式（綠漲紅跌、Night Desk 樣式不動）、i18n 文案。
- 不回填或改寫已持久化的舊 overview。

## Decisions

### 籌碼分布支援市場集合

在 `data_provider/base.py` 新增模組常數 `CHIP_DISTRIBUTION_SUPPORTED_MARKETS = frozenset({"cn"})` 與純函式 `is_chip_distribution_supported_market(market: Optional[str]) -> bool`：`market` 為 `None`（無法判定市場）時回 `True`（fail-open，保持既有抓取與 `missing` 語意），否則回 `market in CHIP_DISTRIBUTION_SUPPORTED_MARKETS`。

理由：集合放在資料源層，與三個籌碼 fetcher 的市場守門同一層；pipeline 與測試共用單一真源。替代方案「在 builder 內依 `market` 判斷」被否決：builder 須 zero-fetch 且不應知道資料源能力。替代方案「讓 `get_chip_distribution` 回傳哨兵值」被否決：會改變 `ChipDistribution | None` 回傳契約並波及 Agent 工具 `get_chip_distribution`。

### 不支援市場跳過籌碼抓取

`StockAnalysisPipeline.analyze_stock` 的籌碼步驟在 `is_chip_distribution_supported_market(market)` 為假時不呼叫 `self.fetcher_manager.get_chip_distribution`，只記 debug 日誌，`chip_data` 維持 `None`。`_build_legacy_analysis_artifacts` 與 `_build_agent_analysis_artifacts` 在 `chip_data` 為空且市場不支援時，於 metadata 追加 `"chip_not_supported": True`；支援的市場（含 `cn`）與未知市場**不加這個鍵**，使既有 A 股 metadata 完全相等斷言不變。

理由：這些市場最終都拿不到籌碼資料；AkShare 對美股 / 港股會立即回 `None`，但日 / 韓 / 台股原本仍會發出無效的 `stock_cyq_em` 請求。跳過可省掉這些無效請求、provider run 記錄與 Tushare 的 warning 日誌，不改變分析結果。旗標由 `market` 推導而非由「是否跳過」傳遞，Agent 路徑（`_analyze_with_agent` 自行重算 `market`）不需新增參數。

### 報價來源角色 source_role

`UnifiedRealtimeQuote` 新增可選欄位 `source_role: Optional[str]`，值域 `primary_for_market` 或 `fallback`，並加入 `to_dict` 的 optional_fields。`DataFetcherManager._enrich_realtime_quote` 是所有即時報價回傳路徑（A 股指數、日韓台、港股、美股、A 股優先序迴圈）的共同出口，在此統一寫入：有 `fallback_from` → `fallback`，否則 → `primary_for_market`。

理由：`fallback_from` 已是「首選來源失敗」的唯一真源（`tests/test_hk_realtime_routing.py`、`tests/test_realtime_quote_fallback_logging.py` 已覆蓋其語意），`source_role` 只是把它顯式化，不引入第二套判定。替代方案「改 YFinance 報價的 `source` 為新列舉 `yfinance`」被否決：會改變持久化 `realtime_quote_raw.source`、Agent 工具輸出與既有測試的 `source` 值，影響面超出本變更。

### 報價實際提供者 source_provider

`UnifiedRealtimeQuote` 新增可選欄位 `source_provider: Optional[str]`（加入 `to_dict`）。`DataFetcherManager._try_fetcher_quote` 在成功回傳報價前，若該欄位為空，寫入 `_realtime_fetcher_token(fetcher_name, **kw)`（例如 `yfinance`、`longbridge`、`akshare_hk`）。`_merge_quote_fields` 只複製 `_SUPPLEMENT_FIELDS`，補欄來源不會覆寫主報價的 `source_provider`。A 股優先序迴圈不經過 `_try_fetcher_quote`，但其 `source` 已是具體列舉值，不需要此欄位。

### 報價區塊判定改用 source_role

`_build_quote_block` 的降級判定改為：`fallback_from` 存在 → `fallback`；否則 `source == "fallback"` 且 `source_role != "primary_for_market"` → `fallback`（舊行為，含沒有 `source_role` 的舊 artifact）；其餘 → `available`。顯示用 `source`：當原始 `source` 為 `fallback` 且有 `source_provider` 時改用 `source_provider`。quote 區塊 metadata 在有值時帶出 `source_role`（併入既有 `_quote_metadata` 的白名單）。`STALE` 優先於 `FALLBACK` 的既有順序不變。

### 保留 RealtimeSource.FALLBACK 列舉不變

所有資料源仍回傳原本的 `source`。這讓 `tests/test_analysis_context_builder.py::test_quote_block_maps_available_missing_fallback_and_explicit_stale` 中「`source=fallback` 且無 `source_role` → `fallback`」的斷言繼續成立，作為舊 artifact 相容的回歸測試。

### overview 區塊追加 source_role

`render_analysis_context_pack_overview` 每個區塊新增 `source_role`（取自 block metadata，僅允許 `primary_for_market` / `fallback`，其他值或缺值輸出 `None`）；`_sanitize_persisted_overview` 以相同白名單讀取，缺欄時為 `None`。`api/v1/schemas/history.py` 的 `AnalysisContextPackOverviewBlock` 追加 `source_role: Optional[Literal["primary_for_market", "fallback"]] = None`。

### 前端不修改

`AnalysisContextSummary.tsx` 的 `STATUS_TIER` 已把 `not_supported` 映射為 `notApplicable`（中性樣式），且 `chip_not_supported` 在 en / ko / zh 與 `reportComponents.zhTW.generated.ts` 都已有說明文字；quote 變成 `available` 後自然歸入「正常」。因此不改前端，`source_role` 先只在 API 提供。

### 舊報告不重新解讀

已持久化的 overview 保留當時的 `status`（例如 quote=`fallback`、chip=`missing`），讀取時不依 `market` 或 `source` 改寫，避免同一份歷史報告在不同版本顯示不同結論；缺少 `source_role` 的區塊在 API 中為 `null`。

## Implementation Contract

**可觀察行為：**

1. 未設定長橋、分析美股 `PLTR`：新 overview 的 quote 區塊 `status="available"`、`source="yfinance"`、`source_role="primary_for_market"`、`warnings` 不含 `realtime_provider_fallback`；chip 區塊 `status="not_supported"`、`missing_reasons=["chip_not_supported"]`；`get_chip_distribution` 未被呼叫。
2. 設定長橋且長橋報價失敗、YFinance 接手：quote 區塊 `status="fallback"`、`fallback_from="longbridge"`、`source_role="fallback"`。
3. A 股 `600519`：chip 抓取照舊呼叫；無籌碼資料時 chip 區塊仍為 `missing` / `chip_distribution_missing`；artifacts metadata 仍為 `{"query_id", "trigger_source"}`。
4. 市場無法判定（`market is None`）：照舊呼叫 `get_chip_distribution`，chip 缺失時為 `missing`。
5. 舊 artifact：`realtime_quote={"source": "fallback", "price": ...}`（無 `source_role`）→ quote 仍為 `fallback` 並帶 `realtime_provider_fallback`。
6. 舊持久化 overview（區塊無 `source_role`）：`extract_analysis_context_pack_overview` 仍回傳完整 overview，`counts` 不變，每個區塊 `source_role` 為 `None`；history API 回應通過 `AnalysisContextPackOverviewBlock` 驗證。

**資料形狀：** `UnifiedRealtimeQuote.to_dict()` 在有值時多出 `source_role`、`source_provider`；overview block 多出 `source_role`（可為 `null`）；artifacts metadata 在不支援市場多出 `chip_not_supported: true`。

**失敗模式：** `source_role` 為白名單外的值時 overview 輸出 `None`、builder 視同缺值（走舊判定），不拋例外。

**範圍內：** `data_provider/base.py`、`data_provider/realtime_types.py`、`src/core/pipeline.py`、`src/services/analysis_context_builder.py`、`src/analysis_context_pack_overview.py`、`api/v1/schemas/history.py`、`docs/analysis-context-pack.md`、`docs/CHANGELOG.md` 及對應 pytest。

**範圍外：** 見 Non-Goals；Web 前端、通知模板、Bot、Desktop、評分常數。

**驗收：** 「Tests 計畫」中列出的 pytest 全數通過；`.venv/bin/python -m py_compile` 對所有修改的 Python 檔通過；`./scripts/ci_gate.sh` 中與本變更無關的既有失敗（`tests/test_screening_daily_freshness.py` 21 項）除外。

**Tests 計畫：**（測試一律以 `monkeypatch.setenv("REPORT_LANGUAGE", "zh")` 或 mock `get_config` 明確設定語言，避免本機 `.env` 的 `REPORT_LANGUAGE=zh-TW` 影響）

- `tests/test_analysis_context_builder.py`：quote 區塊 `source_role=primary_for_market` 且 `source=fallback` → `available`、顯示來源為 `source_provider`；`fallback_from` 存在時即使 `source_role=primary_for_market` 仍為 `fallback`；既有無 `source_role` 斷言保持。
- `tests/test_realtime_quote_fallback_logging.py`：美股首選 YFinance 成功 → `source_role=primary_for_market`、`source_provider=yfinance`；首選失敗次選接手 → `source_role=fallback`。
- `tests/test_pipeline_market_phase_context.py`：`_build_legacy_analysis_artifacts` / `_build_agent_analysis_artifacts` 以 `market="us"`、`chip_data=None` 時 metadata 含 `chip_not_supported: True`；`market="cn"` 與 `market=None` 時不含；`is_chip_distribution_supported_market` 對 `cn`/`None`/`us`/`hk`/`tw` 的回傳。
- `tests/test_analysis_context_pack_overview.py`：render 帶出 `source_role`、白名單外值為 `None`；舊持久化 overview 無 `source_role` 仍可讀出且 `counts` 不變。
- `tests/test_analysis_history.py`：既有 history 回應測試不需改斷言即通過（新欄位為可選）。

**實作備註（apply 時記錄）：**

- overview 區塊一律輸出 `source_role` 鍵（值可為 `null`），因此 `tests/test_analysis_context_pack_overview.py::test_renderer_outputs_only_public_schema_fields` 對區塊鍵集合的完全相等斷言需追加 `source_role`；這是白名單公開欄位的預期擴充，不是行為回歸。
- 全量回歸另發現兩處計畫外但屬預期的同步：`tests/test_pipeline_realtime_indicators.py::test_yfinance_kr_quote_date_reaches_pipeline_through_manager` 原斷言韓股 YFinance 報價為 `fallback`，依本變更（日 / 韓 / 台股只走 YFinance，屬首選）改為 `available` 並斷言 `source_role`；`tests/test_stock_profile_api.py::test_static_openapi_matches_stock_profile_runtime_contract` 要求靜態 `docs/architecture/api_spec.json` 與 runtime schema 一致，故同步該檔的 `AnalysisContextPackOverviewBlock.source_role`。
- 任務 3.3「`apps/dsa-web/` 無任何 diff」：本變更未修改 `apps/dsa-web/`；工作樹中該目錄的既有 diff 來自同時進行的其他前端變更，與本變更無關。vitest `src/components/report` 在該狀態下全數通過。

## Risks / Trade-offs

- [美股報告的品質等級提升（quote 65→100、chip 35→70 分），使用者可能以為資料源變好] → CHANGELOG 明確說明是「標示修正」而非資料來源改變。
- [其他市場（日 / 韓 / 台股）同樣會因 YFinance 成為首選而改顯示 `available`] → 這符合實際路由（`get_realtime_quote` 對 jp/kr/tw 只用 YFinance），列入 CHANGELOG。
- [新舊報告並列時，同一檔美股的歷史報告顯示「有限制」、新報告顯示「正常」] → 依「舊報告不重新解讀」決策接受此差異，避免改寫歷史。
- [`decision_signal_data_quality` 等消費 pack 狀態的下游會看到較好的品質] → 該模組只依狀態值映射，行為一致；實作時在 `tests/` 中跑相關測試確認無斷言變化。

## Migration Plan

純增量欄位，無資料遷移。部署後新分析即生效；舊報告不變。回滾：還原本變更的程式碼即可，新寫入報告中多出的 `source_role` 欄位對舊版本無害（舊版 sanitizer 忽略未知欄位）。

## Open Questions

無。港股長橋未設定時的 `fallback_from` 語意與指數 / ETF 的 chip 狀態已列為 Non-Goals，另案處理。
