## Summary

把首頁改成「夜盤 Night Desk」的報告工作台：三欄版面（左：歷史／自選／今日與風險利多；中：報價、自繪 K 線與報告分頁、核心結論；右：分段評分條、關鍵價位、進場檢查），首頁搜尋與「分析」移進頂欄插槽，頂欄時鐘顯示報告的市場時段，並一併處理 change 1 驗收時延後到本 change 的首頁項目。這是改版路線圖五個 change 中的第二個，建立在已封存的 `night-desk-foundation` 之上。

## Motivation

使用者最常做的事是「輸入代碼→看報告」（`.claude/agents/ui-ux-designer.md` 的核心任務第 1 名）。change 1 換掉了全域外框與 token，但首頁內容仍是舊版面：

- 搜尋列、策略選單、大盤復盤、推送通知擠在頁面內的自訂 header，佔掉一整列。
- 報告是一長條直向卷軸（`ReportSummary` 依序疊出概覽、策略、消息、診斷、原始資料），看不到價格走勢，評分用半圓儀表（`ScoreGauge`）。
- 首頁仍有 change 1 範圍外留下的強調色填色與膠囊：`bg-primary-subtle` 的分頁膠囊與 `home-accent-chip`、整框藍色的已選歷史卡、`accent-primary` 的勾選框、`rounded-xl`／`rounded-2xl` 容器（見 `.claude/reviews/style-explore/20261117/roadmap.md` 的「Deferred from night-desk-foundation QA」）。
- 390px 時報告標題卡橫向溢出；手機上開歷史清單的按鈕是看不出用途的 ☰。

使用者選定的稿子（`c-night-desk.html`）已把這些問題的答案畫出來，本 change 把它落到真實資料上。

## Proposed Solution

- **三欄工作台**：寬度 ≥1180px 時為 264px／彈性／300px 三欄；1024–1179px 收成兩欄（左欄改由頂欄「歷史」按鈕開抽屜）；<1024px 單欄，手機（390／360）另有獨立排序。
- **頂欄插槽**：透過 change 1 的 `ShellSlotContext`，首頁把股票搜尋、反白「分析」、「大盤復盤」與「分析選項」（策略、復盤市場、推送通知）放進頂欄；<768px 時插槽成為頂欄第二列。
- **自繪 K 線**：以 recharts 自訂 shape 畫蠟燭、成交量與 MA5／MA10／MA20，資料來自既有的 `GET /api/v1/stocks/{code}/history`；綠漲紅跌、漲為空心、跌為實心（夜盤與日盤皆同），MA20 是唯一使用選取色的資料序列。
- **報告分頁**：K 線、報告、消息、作戰計畫、原始資料；目前分頁以 1px 底線標示。
- **評分分段條**：20 格，取代半圓儀表，修改規格「Single-hue gauges and charts」。
- **右欄**：關鍵價位表（含目前價與距離百分比）、進場檢查（解析報告 `action_checklist` 的 ✅／⚠️／❌ 為「通過／待查／不符」文字）。
- **資料狀態摘要**移到核心結論面板內（修改規格「Report data status summary line」的位置規則），讓結論和它的資料可信度並列。
- **市場時段**：頂欄時鐘加上「報告時 US · 盤前」，取自所選報告的 `market_phase_summary`，明示它是報告當時的狀態。
- **延後項目**：首頁的強調色填色改為線或中性色、歷史／自選／今日改為 1px 底線分頁、已選歷史列改為左緣 1px 線、勾選框改中性色、容器圓角改為 `var(--radius)`、首頁與報告所有數字改用 IBM Plex Mono 等寬數字、修正 390px 標題卡溢出。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- **引入專用 K 線函式庫（如 lightweight-charts）**：K 線互動較完整，但違反 AGENTS.md「優先複用、不新增平行實作」，且多一個執行期依賴；recharts 已在專案中（PortfolioPage、DecisionSignalTimeline 使用）。不採用。
- **K 線用後端預算的均線**：`/history` 不回傳 MA，改後端會動到 API 契約。前端從收盤價計算 MA 成本低（最多約 300 筆，估計值，以 1Y 範圍實際回傳筆數確認），不採用後端方案。
- **保留半圓儀表、只換顏色**：儀表佔高度且數值讀取慢，稿子已改為分段條；使用者選定稿子。不採用。

## Impact

- Affected specs: `web-report-workspace`（新增）、`web-visual-theme`（修改「Single-hue gauges and charts」「Selection hue limited to selection lines, focus, links, and the main data series」「Night desk typography」）、`web-report-status-ui`（修改「Report data status summary line」）、`web-workbench-shell`（修改「Top bar with page title, market time, and page slot」）
- Affected code:
  - Modified: apps/dsa-web/src/pages/HomePage.tsx, apps/dsa-web/src/components/layout/ShellHeader.tsx, apps/dsa-web/src/components/layout/MarketClock.tsx, apps/dsa-web/src/components/layout/ShellSlotContext.tsx, apps/dsa-web/src/components/report/ReportOverview.tsx, apps/dsa-web/src/components/report/ReportSummary.tsx, apps/dsa-web/src/components/report/AnalysisContextSummary.tsx, apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx, apps/dsa-web/src/components/history/StockBar.tsx, apps/dsa-web/src/components/history/StockBarItem.tsx, apps/dsa-web/src/components/history/HistoryList.tsx, apps/dsa-web/src/components/history/HistoryListItem.tsx, apps/dsa-web/src/components/home/SetupReminderBar.tsx, apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx, apps/dsa-web/src/components/report/ReportNews.tsx, apps/dsa-web/src/components/report/ReportStrategy.tsx, apps/dsa-web/src/api/stocks.ts, apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/i18n/uiText.zhTW.generated.ts, apps/dsa-web/src/index.css, apps/dsa-web/tests/ui_governance.test.ts, docs/CHANGELOG.md
  - New: apps/dsa-web/src/components/report/KLineChart.tsx, apps/dsa-web/src/components/report/ReportTabs.tsx, apps/dsa-web/src/components/report/ReportQuoteHeader.tsx, apps/dsa-web/src/components/report/ScoreSegmentBar.tsx, apps/dsa-web/src/components/report/KeyLevelsPanel.tsx, apps/dsa-web/src/components/report/EntryChecklistPanel.tsx, apps/dsa-web/src/components/report/RiskCatalystPanel.tsx, apps/dsa-web/src/components/home/HomeAnalysisBar.tsx, apps/dsa-web/src/components/home/HomeDeskLayout.tsx, apps/dsa-web/src/hooks/useStockKline.ts, apps/dsa-web/src/utils/kline.ts, apps/dsa-web/src/utils/reportDesk.ts
  - Removed: apps/dsa-web/src/components/common/ScoreGauge.tsx, apps/dsa-web/src/components/common/__tests__/ScoreGauge.test.tsx
- 依賴：change `night-desk-foundation` 已於 2026-11-18 封存（`docs/spectra/changes/archive/2026-11-18-night-desk-foundation/`），本 change 的 delta 規格修改它新增的需求，程式建立在它的 token、外框與 `ShellSlotContext` 上。
- 後端與 API 不變；不新增 npm 依賴。
