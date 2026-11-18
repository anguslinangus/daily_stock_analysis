## Context

change `night-desk-foundation`（路線圖 #1，2026-11-18 已封存）已換好夜盤／日盤 token、84px 圖示軌、頂欄（頁名、`MarketClock`、主題與語言切換、`ShellSlotContext` 頁面插槽）與手機底部 5 格導覽。首頁內容仍是舊結構。以下皆於 2026-11-18 開原始碼確認：

- **`HomePage.tsx`（1898 行）**：頁面內自訂 header 放 `StockAutocomplete`、策略選單（`strategyMenuOpen` 等狀態）、`MarketReviewRegionSelector`、推送通知勾選框、「大盤復盤」與 `.btn-primary`「分析」；<768px 有一顆 ☰ 圖示按鈕（`sidebarOpen`）打開自繪的左側遮罩面板；≥768px 左側 `w-64 lg:w-72` 放 `TaskPanel` 加 `HomeStockWorkspace`；右側捲動區依序是動作按鈕列（重新分析、追問 AI、歷史趨勢、完整報告）與 `ReportSummary` 或 `StockHistoryTrendDrawer`。「歷史趨勢」開啟時按鈕加上 `border-primary bg-primary-subtle text-primary-text`。
- **`ReportSummary`**：直向依序 `AnalysisContextSummary`（第一個元素）、`ReportOverview`（含 `ScoreGauge` 半圓儀表、市場時段 Badge、`home-accent-chip`）、`ReportStrategy`（4 格價位）、`ReportNews`、`ReportDiagnostics`、`ReportDetails`、模型標記。`ScoreGauge` 只有 `ReportOverview` 使用。
- **報告資料**：`ReportMeta` 有 `currentPrice`、`changePct`、`marketPhaseSummary`；`ReportStrategy` 是 4 個字串欄位；`details.rawResult.dashboard` 帶有 `intelligence.risk_alerts`／`positive_catalysts`、`battle_plan.action_checklist`（後端 prompt 規定每項以 ✅／⚠️／❌ 開頭，見 `src/analyzer.py` 的 dashboard 範本）、`battle_plan.position_strategy.suggested_position`、`phase_decision.next_check_time`。前端目前沒有任何元件讀取這些欄位。
- **行情 API**：`GET /api/v1/stocks/{code}/history?period=daily&days=N`（`days` 1–365，預設 30）回傳 `data: [{date, open, high, low, close, volume, amount, change_percent}]`；前端 `api/stocks.ts` 尚無對應函式。後端只支援 `daily`。
- **市場時段文字**：`utils/marketPhase.ts` 的 `getMarketPhaseSummaryValue(summary, language)` 已回傳 `US · 盤前` 這種值，含 zh-TW。
- **延後項目的現況**：`HomeStockWorkspace` 的歷史／自選／今日是 `aria-pressed` 按鈕膠囊，選取時 `bg-primary-subtle text-primary-text`；`.home-history-item-selected` 是整圈 `--primary` 邊框加 `--primary-subtle` 底；`StockBar`、`HistoryList`、`HistoryListItem` 的勾選框用 `accent-primary`；`.home-accent-chip` 是 `--primary-subtle` 底膠囊，除首頁報告外 `run-flow` 的兩個元件也用；首頁相關檔案有 20 處 `rounded-xl`／`rounded-2xl`／`rounded-[1…]`（grep 計數）。
- **圖表**：recharts 3.3 已安裝，`PortfolioPage` 與 `DecisionSignalTimeline` 使用。

## Design Source

- **來源**：Mira 的風格探索稿 `.claude/reviews/style-explore/20261117/c-night-desk.html`（2026-11-17 製作，使用者同日選定 C 夜盤）；截圖 `c-night-desk-1440.png`、`c-night-desk-1440-light.png`、`c-night-desk-390.png`、`c-night-desk-390-full.png`、`c-night-desk-390-light.png`（同資料夾）。
- **快取**：`.spectra/design-cache/night-desk-report-workspace/c-night-desk.html`（與 change 1 快取同檔，已被 .gitignore 排除）。
- **關鍵數值**（只列本 change 用到的首頁內容；token 色值沿用 change 1 的 HSL 表）：

| 項目 | 數值 |
|------|------|
| 工作台格線 | `264px minmax(0,1fr) 300px`，間距 16px，內距 16px 20px 24px，`align-items:start` |
| 收欄斷點 | 稿中 1180px 以下隱藏左欄；760px 以下單欄（本設計改用 768 與 change 1 一致） |
| 面板 | `--card` 底、圓角 6px、1px `--border`、靜止無陰影；標題 12px／500 `--muted-text`，內距 14px 16px 8px |
| 列分隔 | 1px，夜盤 #1d1c21、日盤 #eeeef0（本設計用 `--border`） |
| 頂欄插槽 | 搜尋框 260×34px、全圓角、1px `--input` 邊、16px 搜尋圖示、輸入字為等寬；按鈕高 34px、內距 0 16px、全圓角、600 字重；手機搜尋與按鈕高 44px |
| 報價列 | 代碼 h1 20px／700，名稱 14px／400 `--muted-text` 左距 8px；價格 30px／500 等寬（手機 28px）；漲跌 15px 等寬 |
| OHLC 列 | 12px，項距 22px，標籤 `--muted-text`、數值 `--foreground` 400，自動換行 |
| 報告分頁 | 項距 22px，內距 9px 0，未選 `--secondary-text`，選取 `--foreground`＋底緣 1px `--primary`，整列底部 1px `--border` |
| 範圍切換 | 1M／2M／6M／1Y，12px 等寬，項距 14px，選取者底緣 1px `--primary`；手機隱藏（本設計改為手機保留，見決策） |
| K 線圖 | 高 330px（手機 240px）；右側價格軸 52px；橫向格線 6 條；量能區佔 20%；燭身寬 `max(3, 62% 欄寬)`；漲燭填 `--card`、跌燭填色；量柱不透明度夜盤 .45、日盤 .35 |
| 均線 | MA5 `--foreground` 1px、MA10 `--muted-text` 1.2px、MA20 `--primary` 1.4px；圖例 12px 色塊 12×2px |
| 參考線 | 目標、停損：1px 虛線 `3 3`，標籤 11px 等寬，置於線的右端 |
| 最新收盤價標籤 | 稿中為跌色填底白字（約 3.6:1，不及 4.5:1）；本設計改為 `--card` 底、1px 方向色邊、方向色字 |
| 核心結論 | 標籤 12px `--muted-text`；結論 16px／600、行高 1.6；資料狀態列 12px，上方 1px 分隔、上內距 12px |
| 狀態膠囊 | 高 20px、內距 0 8px、11px／500、全圓角；正常＝漲色淡底、有限制＝警示淡底、未取得＝`--hover` 底 `--muted-text` 字 |
| 評分 | 數字 30px／500 等寬＋「/100」14px `--muted-text`；20 格、間距 2px、高 6px；刻度 0／50／100 11px |
| 關鍵價位表 | 列內距 7px 16px；附註 11.5px `--muted-text`；目前價列左緣 1px `--primary`；距離 12px `--muted-text` |
| 進場檢查 | 列內距 7px 16px、12.5px；狀態字 12px，最小寬 30px；下次檢查 12px |
| 風險利多 | 「−」跌色、「+」漲色，與進場檢查同列樣式 |
| 歷史列 | 兩欄格線 `1fr auto`，內距 8px 16px，上緣 1px 分隔；選取者左緣 1px `--primary`；代碼 600、時間與分數 12px 等寬 |
| 頁尾 | 「報告模型 … ・不構成投資建議」11.5px `--muted-text` |
| 圖示 | lucide outline 1.5：Search（搜尋）、History（歷史抽屜）、SlidersHorizontal（分析選項）、RefreshCw（重新分析）、MessageSquareQuote（追問）、LineChart（歷史趨勢）、FileText（完整報告） |

稿子與本設計的刻意差異：

- 稿中選取的歷史列與目前價列用 `--sel-bg`（#18181c／#f0f4fa，即 `--primary-subtle` 的色系）當底；本設計改為 `--hover` 中性底，只留 1px 線，理由見決策「首頁選取標示一律改為線」。
- 稿中手機版隱藏範圍切換；本設計保留在分頁列下方自成一列，否則手機無法看 6M、1Y。
- 稿中沒有重新分析、追問 AI、歷史趨勢、完整報告、策略選擇、復盤市場、推送通知；這些是既有功能，不能刪除，安排見決策「報告動作按鈕放在核心結論面板底部」與「首頁分析控制項移進頂欄插槽」。
- 稿中時鐘列的「距開盤 4:35」倒數本 change 不做，延到後續 change，見 Open Questions。

## Goals / Non-Goals

**Goals:**

- 首頁在 ≥1180px 呈現稿子的三欄工作台；1024–1179px 兩欄、<1024px 單欄、手機（390／360）另有排序，任何寬度都不橫向捲動。
- 搜尋、「分析」、「大盤復盤」與分析選項移進頂欄插槽；手機成為頂欄第二列，觸控目標 ≥44px、輸入字 ≥16px。
- recharts 自訂 K 線（蠟燭、量、MA5/10/20、目標與停損參考線、最新收盤價標籤、提示框、載入／空／錯誤狀態），綠漲紅跌、漲空心跌實心。
- 報告 5 個分頁，1px 底線選取，鍵盤可操作。
- 20 格評分分段條取代半圓儀表；右欄關鍵價位表與進場檢查；風險利多面板。
- 資料狀態摘要移進核心結論面板；時鐘顯示「報告時」市場時段。
- 首頁延後項目全部完成：無 `--primary`／`--primary-subtle` 填底、底線分頁、左緣選取線、中性勾選框、圓角 ≤ `var(--radius)`（膠囊除外）、首頁數字一律等寬、390／360 標題卡不溢出、☰ 改為歷史圖示。

**Non-Goals:**

- 問股、決策訊號、持股、選股、回測、設定等其他頁面的內容改版：路線圖 #3、#4。
- `StockHistoryTrendDrawer` 內部的 `bg-primary/N` 色塊：路線圖 #3（roadmap 的 deferred 清單已列給 change 3）；本 change 只改首頁上切換它的按鈕。
- 刪除舊 token（`--home-accent-*`、`--home-history-item-selected-bg` 等）與治理測試禁止靜止陰影：路線圖 #5。本 change 只刪掉自己取代、且已無人使用的元件與 CSS（`ScoreGauge`、頁內 header、☰ 遮罩面板）。
- 後端或 API 改動：週線／月線、後端均線、即時報價都不做。
- 「距開盤」倒數與即時市場時段：需要交易日曆，延到後續 change（見 Open Questions）。

## Decisions

### 三欄工作台的斷點與欄寬

新增 `HomeDeskLayout`，用 CSS grid：

- **≥1180px**：`grid-template-columns: 264px minmax(0,1fr) 300px`，間距 16px，內距 16px 20px 24px。1440 寬時中欄 = 1440 − 84（圖示軌）− 40 − 264 − 300 − 32 = 720px，與稿子一致。1180 寬時中欄 460px，仍放得下 K 線。
- **1024–1179px**：`minmax(0,1fr) 300px`；左欄改由頂欄「歷史報告」按鈕開 `Drawer side="left"`（沿用 change 1 已去模糊的 `Drawer`），風險利多面板移到右欄末尾。1024 寬時中欄 = 1024 − 84 − 40 − 300 − 16 = 584px。
- **768–1023px**：單欄；右欄三個面板在中欄下方排成 `repeat(2, minmax(0,1fr))` 兩欄（評分＋關鍵價位一欄、進場檢查＋風險一欄），避免 300px 窄面板拉滿 644px 寬留白。
- **<768px**：單欄，順序依規格；最後放精簡歷史清單（最近 6 筆＋「查看全部」開抽屜），對應稿子手機版底部的歷史列表。

每欄加 `data-desk-column`，作為驗收與測試的定位點。斷點 1180 取自稿子；768 與 change 1 外框一致；1024 是讓中欄 ≥ 560px（K 線至少 40 根燭、每根 ≥ 8px，估計值，以 1024 寬實際截圖確認）的最小寬。

替代方案：沿用現在左欄固定、右側捲動的兩欄。稿子的評分、價位與檢查會被擠到報告下方，看不到「結論旁的證據」，不採用。

### 首頁分析控制項移進頂欄插槽

新增 `HomeAnalysisBar`，由 `HomePage` 以 `useShellSlot().setSlot(<HomeAnalysisBar …/>)` 放入頂欄，元件卸載時 `setSlot(null)`。內容依序：

1. 歷史抽屜按鈕（只在 <1180px）：lucide `History` 圖示、可及名稱「歷史報告」、34px（手機 44px）。取代 ☰。
2. `StockAutocomplete`：≥1180px 寬 260px，以下彈性寬（最小 160px）；全圓角、1px `--input` 邊、`Search` 圖示；輸入字用等寬字；<768px 字級 16px。
3. 「分析」：反白中性主要按鈕（change 1 的 `Button` primary）。
4. 「大盤復盤」：secondary 按鈕，只在 ≥1024px。
5. 「分析選項」：`SlidersHorizontal` 圖示按鈕，打開以 portal 定位的 popover，分兩組：「個股分析」放策略單選（沿用現有策略選單的資料與鍵盤操作）；「大盤復盤」放 `MarketReviewRegionSelector`、推送通知勾選框，<1024px 時再加「大盤復盤」按鈕。

`ShellHeader` 在 <768px 且插槽有內容時改為兩列：第一列頁名與「DSA」標記，第二列插槽滿寬（`flex-wrap`，高度自動）。≥768px 維持 52px 單列。分析流程與狀態（`handleSubmitAnalysis`、`notify`、`selectedStrategyId`、市場復盤輪詢）原封不動留在 `HomePage`，只把畫面搬走；插槽內容以 props 傳入，`HomePage` 的狀態變動時重新 `setSlot`。

頂欄寬度試算（768px、有報告）：內容寬 684px = 內距 40 + 頁名約 40 + 間距 16 + 插槽（歷史 34＋搜尋 160＋分析約 56＋選項 34＋間距 24 = 308）+ 間距 16 + 精簡時鐘約 150 + 語言與主題 76 + 間距 16 ≈ 662px（估計值，以 768 寬 `scrollWidth` 驗收確認）。

替代方案：插槽只放搜尋與「分析」，其他控制項留在頁內。頁內仍需一列 header，稿子的版面放不下，不採用。

### 以 recharts 自訂 shape 繪製 K 線

新增 `KLineChart`：

- 價格區：`ComposedChart`，以 `Bar dataKey={[low, high]}` 提供每根的 y 範圍，自訂 `shape` 畫影線（1px 線）與燭身（矩形，寬 `max(3, 0.62 × 頻寬)`）；三條 `Line`（`dot={false}`、`type="linear"`、`isAnimationActive={false}`）畫 MA；`ReferenceLine` 畫目標與停損；右側 `YAxis` 寬 52px、5 個整數或 0.5 倍數刻度、不畫軸線；`CartesianGrid` 只畫橫線、`--border` 色。
- 量能區：第二個 `ComposedChart`（同 `syncId`），高度為總高 20%，`Bar` 自訂 `shape` 依方向著色並設不透明度。
- X 軸只在量能區下方，桌面 6 個、手機 4 個日期標籤（`MM/DD`），首尾貼齊圖內、不旋轉。
- 提示框：自訂 `content`，純文字方塊無箭頭，一行一項，數字等寬。鍵盤：圖表容器 `tabIndex=0`，左右鍵移動目前 K 棒、顯示同一提示框。
- 顏色以 `getComputedStyle` 讀 CSS 變數再傳給 SVG（recharts 的 `fill` 是屬性，不吃 `hsl(var(--x))` 以外的寫法時要確保有效），主題切換時以 `useTheme()` 的 resolvedTheme 觸發重算。

替代方案：手寫 SVG（如稿子的 `draw()`）。要自己處理座標、縮放、提示框與無障礙，等於重寫一個圖表元件；recharts 已有，不採用。

### K 線資料取得與快取

- `stocksApi.getHistory(code, days)` 呼叫 `GET /api/v1/stocks/{code}/history?period=daily&days=…`，把回應轉成 `KLineBar { date, open, high, low, close, volume, changePercent }`。
- `useStockKline(code, range)`：範圍對應顯示根數 1M=22、2M=42、6M=126、1Y=252；請求 `days = min(365, 顯示根數 + 30)`，多出的 30 筆給 MA20 暖機。後端 `days` 的單位（交易日或日曆日）未在 API 文件寫明，所以不假設回傳筆數：一律取最後「顯示根數」筆顯示，MA 用全部收盤價計算，資料不足時該點省略。
- 以 `${code}|${range}` 為鍵存在模組層的 `Map`，同一工作階段切換報告不重抓；錯誤不快取；「重試」清除該鍵再抓。
- `utils/kline.ts` 放純函式：`computeSma(closes, window)`、`toCandleDirection(bar)`、`pickTicks(min, max, count)`，全部有單元測試。

### 漲空心跌實心，夜盤日盤一致

使用者指定綠漲紅跌。日盤綠 #14784a 與紅 #c42b3f 的相對亮度幾乎相同（0.141 對 0.138，change 1 已測），只靠色相會讓色覺辨識障礙者分不出漲跌，所以漲燭畫空心（填 `--card`）、跌燭實心。稿子的夜盤也是空心漲（`--candle-up-fill: var(--surface)`），兩個主題用同一規則，不必記兩套。收盤等於開盤算漲（空心），與多數看盤軟體的十字線一致。

### 報告分頁的內容分配

新增 `ReportTabs`（`role="tablist"`，roving tabindex，左右鍵、Home、End），選取態為 `--foreground` 字加底緣 1px `--primary`，整列底部 1px `--border`；未選 `--secondary-text`，無填底。分頁內容：

| 分頁 | 內容（沿用既有元件） |
|------|----------------------|
| K 線 | `KLineChart`＋圖例＋範圍切換 |
| 報告 | `ReportOverview` 剩下的操作建議、趨勢預測、關聯板塊、`MarketStructureCard`（價格、評分、時段已移到別處） |
| 消息 | `ReportNews` |
| 作戰計畫 | 部位策略（建議部位、進場計畫、風控）、完整的 `action_checklist` 原文、`phase_decision` 的觀察條件與下次檢查時間；全部缺少時一句「此報告沒有作戰計畫」 |
| 原始資料 | `ReportDiagnostics`＋`ReportDetails` |

選取的分頁存在 `HomePage` 的 state（不寫入 localStorage），切換報告時保留。手機上分頁列在自己的列內橫向捲動（`overflow-x:auto`），範圍切換移到分頁列下方自成一列。

### 評分改為 20 格分段條

**Supersedes**: neutral-palette-single-brand-color / 圖表與儀表改為單一色相

新增 `ScoreSegmentBar`：20 格、每格代表 5 分，填滿格數 `floor(clamp(score,0,100)/5)`，填滿 `--foreground`、空格 `--hover`，整條 `aria-hidden`；分數以 30px 等寬數字顯示，旁邊是行動標籤與情緒標籤（如「觀望・中性」）。選 floor 而非 round：42 分顯示 8 格（40 分的位置），不會把 48 分畫成 50 分以上的樣子。半圓儀表（`ScoreGauge`）在收斂階段刪除。規格「Single-hue gauges and charts」據此修改。

### 關鍵價位與進場檢查從報告資料推導

新增 `utils/reportDesk.ts`，把報告整理成右欄用的資料，全部是純函式、有單元測試：

- `parseLevel(text)`：取第一個十進位數字為數值（允許千分位逗號），其餘為附註；沒有數字時數值為 null。
- `buildKeyLevels(strategy, currentPrice)`：四個價位加目前價，依數值由高到低；距離 = (價位 − 目前價) / 目前價 × 100，兩位小數、帶正負號（負號用 U+2212）；無數值者排最後、距離為 —。
- `parseChecklistItem(text)`：開頭 ✅→pass、⚠️（含不帶 FE0F 的 ⚠）→check、❌→fail、其他→unknown；移除 emoji 與 `檢查項N：`／`检查项N：` 前綴。
- `selectDashboard(report)`：從 `details.rawResult.dashboard` 安全取值（逐層型別檢查，非陣列或非字串的項目丟棄），回傳 `{ riskAlerts, positiveCatalysts, actionChecklist, suggestedPosition, nextCheckTime, positionStrategy, watchConditions }`。

面板元件：`KeyLevelsPanel`、`EntryChecklistPanel`、`RiskCatalystPanel`，空資料時保留標題加一句說明。報告內容（價位附註、檢查項文字）照報告語言原樣顯示；介面標籤（面板標題、通過／待查／不符）走 uiText。

### 資料狀態摘要移入核心結論面板

新增核心結論面板（中欄報價面板下方）：標籤「核心結論」加報告的時效與信心（取自 `dashboard.core_conclusion.time_sensitivity`，沒有則省略），結論句取 `summary.analysisSummary`，下方以 1px 分隔接 `AnalysisContextSummary`。理由是「結論旁邊就是它的資料可信度」，而且不受分頁切換影響。規格「Report data status summary line」的位置條款據此修改，分組與色調規則不變。

### 時鐘市場時段標示「報告時」

`ShellSlotContext` 新增第二組 context：`setMarketPhase(summary: MarketPhaseSummary | null)`／`useShellMarketPhase()`。`HomePage` 在選取報告改變時設定、卸載時清除。`MarketClock` 讀取後在兩個時區時間前顯示 6px 狀態點加「報告時 US · 盤前」（`getMarketPhaseSummaryValue`；en 為「At report」），768–1179px 隱藏台北時間。規格「Top bar with page title, market time, and page slot」據此修改，並加入 <768px 插槽成為第二列的規則。

「報告時」前綴是刻意的：`market_phase_summary` 是分析當下的快照，使用者看昨天的報告時，現在可能已是盤中；沒有交易日曆就不能宣稱是現在的狀態。狀態點顏色是狀態色（盤中漲色、盤前盤後等警示色、其他中性），不是選取色。

### 首頁選取標示一律改為線

**Supersedes**: night-desk-foundation / 主要按鈕改為反白中性、強調色只畫線

change 1 把首頁內容的強調色填底列為範圍外；本 change 收回這個例外（修改規格「Selection hue limited to selection lines, focus, links, and the main data series」，首頁各狀態連同抽屜與 popover 都不得有 `--primary`／`--primary-subtle` 填底），首頁全部改用線：

- `HomeStockWorkspace` 的歷史／自選／今日改為 `role="tablist"`，選取者底緣 1px `--primary`，整列底部 1px `--border`，沒有外框與填底。
- `.home-history-item-selected` 改為左緣 1px `--primary`（`box-shadow: inset 1px 0 0` 或 `border-left`，其餘邊為 `--border`），底色 `--hover`；`StockBarItem` 與 `HistoryListItem` 共用。
- `.home-accent-chip` 改為中性（`--hover` 底、`--border` 邊、`--secondary-text` 字、去掉 inset 白光）。這個 class 也被 `run-flow` 兩個元件使用；改 class 定義等於一起改成中性，符合同一規格，不另開任務。
- 勾選框（`StockBar`、`HistoryList`、`HistoryListItem`、分析選項 popover）改 `accent-foreground`，移除 `focus:ring-primary/30`（全域 focus 已處理）。
- 「歷史趨勢」按鈕開啟態改為 `aria-pressed="true"` 加底緣 1px `--primary`，不再填 `--primary-subtle`。
- 首頁相關檔案的 `rounded-xl`、`rounded-2xl`、`rounded-[0.875rem]` 等容器圓角改為 `rounded-[var(--radius)]`；按鈕與輸入維持全圓角。

### 等寬數字以 data-figure 標記

首頁與報告的每個數字元素加 `font-mono tabular-nums`（change 1 的 `font-mono` 已輸出 tabular-nums）與 `data-figure` 屬性；欄位型數字（價位表、歷史列的分數與漲跌）靠右。`data-figure` 讓驗收能用一個選擇器檢查全部數字，也讓治理測試之後可以擴充。規格「Night desk typography」的範圍條款據此把首頁數字納入本 change。

### 報告動作按鈕放在核心結論面板底部

重新分析、追問 AI、歷史趨勢、完整報告不在稿子裡，但都是在用的功能。放在核心結論面板底部一列：ghost 按鈕（靜止無框、hover 顯示 `--input` 邊）、16px 圖示加文字、高 34px（手機 44px，2×2 格）。理由：這些動作作用於「這份報告」，放在結論旁邊最近；放頂欄會擠掉搜尋。「歷史趨勢」開啟時，中欄報價面板內容換成 `StockHistoryTrendDrawer`（行為不變）。市場復盤報告則只顯示「重新復盤」。

### 擴充、遷移、收斂三階段分批

- **擴充**：先加資料層（API、hook、純函式）與新元件（`KLineChart`、`ReportTabs`、`ReportQuoteHeader`、`ScoreSegmentBar`、三個面板、`HomeAnalysisBar`、時鐘時段），舊首頁不動，各自有測試。
- **遷移**：分批換掉首頁：頂欄插槽 → 三欄版面 → 中欄 → 右欄 → 延後的選取線與圓角 → 等寬數字。
- **收斂**：刪除 `ScoreGauge`、頁內 header 與 ☰ 遮罩面板、`ReportSummary` 中被取代的首頁用法，治理測試加上首頁檔案禁止 `bg-primary`、`accent-primary`、`rounded-2xl`。

每一步結束時 `npm run lint`、`npm run build`、`npm test` 都通過。

## 設計依據

| 決策 | 引用的 skill 規則 | 證據 |
|------|-------------------|------|
| 三欄：報告在中、證據在右、歷史在左 | design-taste-frontend `references/app-screens.md` §2.2「Show the evidence beside the answer」與「Everything the brief names is on the first screen」；§3.4 右欄只放「a stable secondary stream」 | 現況評分、價位、資料狀態都在報告下方，1440×900 首屏看不到 |
| 1024–1179 收左欄、<1024 單欄、<768 獨立排序 | impeccable `reference/adapt.md`「Tablet: Master-detail views」「Side panels for secondary content」；`reference/operate.md`「Responsive behavior is structural (collapse sidebar…)」；app-screens §12「A right rail moves under the main column」 | 稿子 1180 以下即隱藏左欄 |
| 搜尋與分析移進頂欄 | app-screens §3.3「A top bar must hold something real: search…」；§2.2「The most frequent job is one click away」 | 現況頁內 header 佔一整列，頂欄插槽空著 |
| 手機輸入 16px、觸控 44px | impeccable `adapt.md`「Touch targets 44x44px minimum」「Larger text (16px minimum)」；app-screens §12「touch targets at least 44px tall」 | iOS 在輸入字 <16px 時聚焦會縮放 |
| 分析選項收進 popover、以 portal 定位 | impeccable `operate.md`「Overlays escape their container」與「Modal as first thought」為禁止項 | 現況策略選單是 `absolute` 定位在頁內 header |
| K 線只畫橫向格線、右側刻度、不旋轉日期 | app-screens §6.3「Gridlines run horizontally only」「No y-axis line」「X labels: 4-8 per chart, flat, never rotated」 | 稿子同樣只畫橫線、右側軸 |
| MA 直線段、無資料點、MA20 用選取色 | app-screens §6.4「Lines 1-3px … in straight segments … No point markers」「the one hue … goes on the screen's main data element」 | change 1 規格：選取色可用於「the main data series of a chart」 |
| 目標與停損為 1px 虛線、標籤在線端 | app-screens §6.4「reference lines … are 1px dashed with their label at the end」 | 稿子的 `3 3` 虛線 |
| 圖例 3 項、色塊即線條縮小版 | app-screens §6.4 Legends「five items at most」「Every swatch is the mark it explains」 | 稿子圖例 12×2px 線段 |
| 漲空心跌實心 | impeccable 無障礙原則（不只靠顏色，見 `audit.md`）；app-screens §5 Deltas「Colour says good or bad」 | 日盤綠紅相對亮度 0.141 對 0.138 |
| 最新收盤價標籤不用色塊白字 | app-screens §9.2「every tier that carries words reaches 4.5:1」 | 稿子白字對 #e5566f 約 3.6:1 |
| 載入保留最終高度、錯誤在區塊內加重試 | app-screens §11 Loading「the final layout … no shimmer」、Error「inside the block that failed … a Retry text button」；impeccable `operate.md`「Skeleton states for loading」 | 現況報告載入是整頁 spinner |
| 缺值一律灰色 —、零變化不著色 | app-screens §11「Missing or not applicable is a grey dash」；§5「Zero or undefined change is grey」 | 關鍵價位無數值時、目前價距離 |
| 分頁用 1px 底線、整列 1px 規線 | app-screens §4.4「Underline tabs … always sit on a full-width 1px rule; the indicator is 1-4px」；§13 禁止「coloured tab pills」 | 現況歷史／自選／今日是 `bg-primary-subtle` 膠囊 |
| 選取列只留邊緣線、不填強調色 | app-screens §13 禁止「The accent on chrome: a tinted nav row with a left bar」；§9.3「Accent on data only, or on one selected state」 | 現況整圈藍框加 `--primary-subtle` 底 |
| 評分改分段條、數字是主角 | app-screens §6.1「How far to the target? A progress bar, both ends labelled」；§13 禁止「Sparklines on KPIs」與裝飾性儀表；§9.1 KPI 數值 16–40px | 稿子 30px 數字＋20 格 |
| 數字等寬、靠右 | app-screens §9.1「Figures: tabular on every number」；§7.4／§13「Left-aligned numbers … banned」 | change 1 規格把首頁數字掃描留給本 change |
| 圓角 6px、按鈕全圓 | app-screens §9.4「Radius is bimodal … Controls follow the cards」 | 首頁 20 處 `rounded-xl`／`rounded-2xl` |
| 面板靜止無陰影、無模糊 | app-screens §9.4「A border or a shadow, never both」；§13「Glows, glass, backdrop blur」 | change 1 已鎖定 |
| 手機圖表高 240px（高於 §12 的 160–200） | app-screens §12「Charts go full width, 160-200px tall」；本設計刻意偏離：蠟燭需同時讀出開高低收四個值，200px 以下燭身多半只剩 1–2px（估計值，以 390 寬截圖確認） | 稿子手機 240px |
| 結論面板加報告動作、範圍切換手機保留 | impeccable 設計原則「Refinement preserves」：既有功能不刪；`adapt.md`「Prioritize primary content」 | 現況 4 個動作按鈕都有使用中的流程 |
| 「報告時」市場時段 | app-screens §11「Stale or static data … A snapshot that cannot refresh says so」 | `market_phase_summary` 是分析當下的快照 |

## Implementation Contract

**使用者看得到的行為**

- 1440×900 打開首頁並選一份個股報告：左欄是任務面板、歷史／自選／今日（底線分頁）與「風險 N・利多 N」；中欄是代碼、名稱、價格、漲跌、開高低收列、5 個分頁（預設 K 線，顯示 2M 日 K、量、MA5/10/20、目標與停損虛線）、核心結論與資料狀態列、報告動作；右欄是 20 格評分、關鍵價位表、進場檢查。
- 頂欄是「首頁」、搜尋框、反白「分析」、「大盤復盤」、分析選項、「報告時 US · 盤前」、美東與台北時間、語言、主題。
- 1024 寬：左欄消失，頂欄多一顆「歷史報告」按鈕開左側抽屜。390／360：頂欄第二列是歷史按鈕、搜尋、分析；內容單欄，最後是最近 6 筆歷史。
- 首頁沒有任何藍色填底；選取一律是 1px 藍線。

**介面與資料形狀**

- `stocksApi.getHistory(code: string, days: number): Promise<KLineBar[]>`；`KLineBar = { date: string; open: number; high: number; low: number; close: number; volume: number | null; changePercent: number | null }`。
- `useStockKline(code: string | null, range: '1M' | '2M' | '6M' | '1Y') => { bars: KLineBar[]; ma5: (number|null)[]; ma10: (number|null)[]; ma20: (number|null)[]; status: 'idle'|'loading'|'ready'|'empty'|'error'; retry(): void }`。
- `KLineChart` props：`{ code: string; stockName?: string; takeProfit?: number | null; stopLoss?: number | null; range; onRangeChange }`。
- `ReportTabs` props：`{ value: ReportTabKey; onChange(key); panels: Record<ReportTabKey, React.ReactNode> }`，`ReportTabKey = 'kline'|'report'|'news'|'plan'|'raw'`。
- `ScoreSegmentBar` props：`{ score: number; actionLabel?: string; sentimentLabel?: string }`。
- `utils/reportDesk.ts`：`parseLevel`、`buildKeyLevels`、`parseChecklistItem`、`selectDashboard`（簽名見決策）。
- `ShellSlotContext` 新增 `useShellMarketPhase()`、`useSetShellMarketPhase()`；`MarketClock` 新增 `phase?: MarketPhaseSummary | null`（未傳則讀 context）。
- `HomeAnalysisBar` props：查詢字串與 setter、送出、分析中、策略清單與選取、復盤市場、通知、復盤送出中、`showHistoryButton`、`onOpenHistory`。
- 新增 uiText 鍵（zh／en，再執行 npm run i18n:zh-tw）：`home.historyDrawer`（歷史報告）、`home.analysisOptions`（分析選項）、`home.analysisOptions.stock`、`home.analysisOptions.marketReview`、`home.viewAllHistory`（查看全部）、`report.tabs.kline`／`report`／`news`／`plan`／`raw`、`report.tabs.label`、`report.kline.range.1M`／`2M`／`6M`／`1Y`、`report.kline.loading`、`report.kline.empty`、`report.kline.error`、`report.kline.retry`、`report.kline.ariaLabel`（含 `{code}`、`{from}`、`{to}`、`{close}` 參數）、`report.kline.volume`、`report.kline.target`、`report.kline.stop`、`report.conclusion.title`、`report.score.title`、`report.levels.title`、`report.levels.current`、`report.levels.position`、`report.levels.empty`、`report.checklist.title`（含 `{passed}`、`{total}`）、`report.checklist.pass`／`check`／`fail`、`report.checklist.nextCheck`、`report.checklist.empty`、`report.riskCatalyst.title`（含 `{risks}`、`{catalysts}`）、`report.riskCatalyst.showAll`、`report.riskCatalyst.empty`、`report.plan.empty`、`layout.marketClock.phaseFromReport`（報告時）。

**失敗與退回**

- `/history` 失敗：只有 K 線區顯示錯誤句與「重試」，其他面板照常。回傳空陣列：顯示「沒有日線資料」。指數或沒有 `stockCode` 的報告：K 線分頁顯示同一句，不發請求。
- `rawResult.dashboard` 缺少或型別不符：相關面板保留標題並顯示一句說明，不拋錯。
- 策略價位沒有數字：該列顯示原文與 —，排在最後；不畫參考線。
- `currentPrice` 缺少：不插入目前價列，所有距離為 —。
- CSS 變數讀不到（理論上不會發生）：K 線退回 `currentColor`，不白屏。

**驗收條件**（Quinn 以 Chrome DevTools 截圖加 `evaluate_script` 驗證；在 1440×900、1024×768、768×1024、390×844、360×780 五種寬度，夜盤與日盤各一次，狀態涵蓋「無報告」「個股報告（含 dashboard 與 overview）」「大盤復盤報告」）：

1. **無橫向捲動**：`document.documentElement.scrollWidth === innerWidth`，所有寬度與狀態。
2. **欄位**：1440 有 left／center／right 三個 `[data-desk-column]` 且量測寬 264±1、300±1；1024 沒有可見的 left，頂欄有名為「歷史報告」的按鈕，點擊後出現 `role="dialog"` 且含歷史項目；768 只有一欄寬度；390 依規格順序由上而下（比較各面板 `getBoundingClientRect().top`），最後是 ≤6 筆歷史與「查看全部」。
3. **頂欄**：1440 時 `[data-testid="shell-top-bar-slot"]` 內有名為「股票代碼」的輸入與「分析」按鈕，`[data-testid="home-dashboard"]` 內沒有其他 `input[role="combobox"]` 或搜尋輸入；頂欄高 52px。390／360 時插槽在頁名下方另一列，輸入與「分析」高 ≥44px，輸入 `fontSize ≥ 16px`；頁面上沒有 ☰ 圖示按鈕（舊的 `M4 6h16M4 12h16M4 18h16` 路徑不存在）。
4. **K 線**：`[data-testid="kline-chart"]` 的 `role="img"`、可及名稱含代碼與最新收盤價；2M 時燭數 ≤42；任一漲燭燭身 `fill` 等於 `--card` 且 `stroke` 等於 `--market-up`，跌燭 `fill` 等於 `--market-down`；MA20 路徑 `stroke` 等於 `--primary`；圖高 330px（<768 為 240px）；切到 6M 後燭數 ≤126。用 DevTools 讓 `/history` 回 500：K 線區出現錯誤句與「重試」，其餘面板仍在。
5. **分頁**：`[role="tablist"]` 內 5 個 `role="tab"`，預設 K 線 `aria-selected="true"`；選取分頁的底緣指示元素高 1px、背景等於 `--primary`；按兩次 ArrowRight 到「消息」。
6. **無強調色填底**：沿用 change 1 的探針，再加一個 `--primary-subtle` 探針；兩者在首頁（含打開的歷史抽屜與分析選項 popover）計數皆為 0。
7. **選取線**：選取中的歷史列 `borderLeftColor`（或 inset shadow）等於 `--primary`，其他三邊不是；背景等於 `--hover`。歷史勾選框 `accentColor` 等於 `--foreground`。
8. **評分**：20 個 `[data-segment]`，填滿數等於 `floor(score/5)`，填滿者背景等於 `--foreground`。
9. **等寬數字**：所有 `[data-figure]` 的 `fontFamily` 以 `"IBM Plex Mono"` 開頭、`fontVariantNumeric` 含 `tabular-nums`；首頁可見的價格、漲跌、OHLC、刻度、分數、價位、距離、歷史時間與分數都帶 `data-figure`（截圖目視比對）。
10. **標題卡**：390、360 時 `[data-testid="report-quote-header"]` 的 `scrollWidth <= clientWidth`；用 40 字的股票名稱（DevTools 改 DOM 或測試資料）再測一次。
11. **圓角**：`[data-testid="home-dashboard"]` 內所有元素的 `borderTopLeftRadius` 為 0、≤6px，或 ≥ 元素高度的一半（膠囊）。
12. **時段**：選一份 `marketPhaseSummary={market:'us',phase:'premarket'}` 的報告，1440 時頂欄時鐘群組文字以「報告時 US · 盤前」開頭；1024 時仍顯示時段與美東、不顯示台北；選無 summary 的報告時沒有時段文字；切到 `/chat` 時沒有時段文字且插槽為空。
13. **資料狀態**：切到「原始資料」分頁後，核心結論面板內仍有資料狀態列。
14. **手機最後內容**：390 捲到底，最後一個元素的底緣在底部導覽上緣之上（change 1 規格）。
15. **截圖**：存到 `.claude/reviews/ui-audit/<日期>/`（不入庫），與 `c-night-desk-1440.png`、`c-night-desk-1440-light.png`、`c-night-desk-390-full.png`、`c-night-desk-390-light.png` 對照版面結構。

自動化測試（vitest）：`kline.test.ts`（SMA、方向、刻度）、`reportDesk.test.ts`（規格的價位與檢查項範例表）、`useStockKline.test.ts`（範圍對應 days、快取、重試）、`KLineChart.test.tsx`（漲空心跌實心、MA20 色、錯誤與空狀態）、`ReportTabs.test.tsx`（鍵盤、aria）、`ScoreSegmentBar.test.tsx`（規格的格數範例表）、`KeyLevelsPanel.test.tsx`、`EntryChecklistPanel.test.tsx`、`RiskCatalystPanel.test.tsx`、`MarketClock.test.tsx`（時段標示與清除）、`HomeAnalysisBar.test.tsx`、`HomePage.test.tsx`（插槽、三欄、送出分析不變）、`AnalysisContextSummary` 相關測試（位置）、`ui_governance.test.ts`（首頁檔案禁止規則）；最後 `npm run i18n:zh-tw -- --check`。

**範圍**

- **範圍內**：上列首頁版面、頂欄插槽內容與手機兩列、K 線、分頁、評分條、三個面板、核心結論面板、時鐘時段、延後的首頁選取線／勾選框／圓角／等寬數字、`home-accent-chip` 中性化、`ScoreGauge` 刪除、相關測試、uiText、`docs/CHANGELOG.md` 一行。
- **範圍外**：其他頁面、`StockHistoryTrendDrawer` 內部樣式、舊 token 刪除、後端與 API、交易日曆與即時時段、週線／月線。

## Risks / Trade-offs

- **[風險] `HomePage.tsx` 已 1898 行，搬動 header 與版面容易動到分析流程** → 遷移任務只搬 JSX，送出、輪詢、策略、通知的 state 與 handler 不動；`HomePage.test.tsx` 既有的送出分析與復盤測試先跑一次當基準，每個遷移任務後重跑。
- **[風險] `/history` 的 `days` 是交易日還是日曆日未確認，1Y 可能拿不到 252 根** → 不假設筆數，顯示「最後 N 筆」；驗收第 4 項只要求 ≤ 上限。實作時以 PLTR 實測 1Y 回傳筆數並記錄在任務備註。
- **[風險] 美股資料源降級時 `/history` 可能很慢或失敗**（`dsa-local-setup` 記錄過美股資料警告） → K 線獨立載入、錯誤只影響圖表區，有重試；不阻擋報告其他部分。
- **[風險] recharts 自訂 shape 在 300 根以上時重繪成本** → 1Y 最多 252 根加 3 條線，關閉動畫；提示框只在 hover 時渲染。以 Performance 面板量 1Y 範圍切換，目標單次 commit < 50ms（估計門檻，量測後記錄）。
- **[風險] 頂欄 768–1179px 寬度吃緊** → 精簡時鐘（藏台北）、大盤復盤收進分析選項（<1024）；驗收第 1、3 項在 768 與 1024 量 `scrollWidth`。
- **[取捨] 「報告時」時段可能與現在不同** → 以前綴明示是快照；即時時段延後（Open Questions）。
- **[取捨] 1024–1179px 看不到歷史欄，多一次點擊** → 頂欄按鈕固定在搜尋左邊；換到單欄閱讀的寬度才收，是寬度與 K 線可讀性的交換。

## Migration Plan

1. change `night-desk-foundation` 已封存；實作前以 `spectra list` 確認沒有其他進行中的 change 修改 `web-workbench-shell` 或 `web-visual-theme`。
2. 依 tasks.md 順序實作，每個任務結束 `npm run lint`、`npm run build`、`npm test` 通過。
3. 回滾：revert 本 change 的 commits。後端、API、localStorage 鍵都沒有變更，不需資料遷移；`ScoreGauge` 隨 revert 回來。

## Open Questions

- **「距開盤」倒數與即時市場時段**：稿子時鐘有「美股盤前・距開盤 4:35」。需要交易日曆（假日、提前收盤）才能正確，本 change 改用報告快照加「報告時」。建議另開 change（暫名 `market-session-clock`，需後端提供交易日曆或 `/api/v1/market/session`），列入路線圖 #2 之後；在使用者決定前不實作。
- **K 線範圍**：照稿子用 1M／2M／6M／1Y、預設 2M。若使用者偏好常見的 3M，只改範圍對照表，不影響其他任務。
- **1024–1179px 的歷史欄**：預設收進抽屜。若使用者常在 13 吋筆電（約 1280–1440 寬）使用，這個區間影響不大；若主要用 1024 寬的平板橫放，可改為窄版歷史欄（200px）。實作後依截圖再決定。

## 實作調整（2026-11-18，實作與修正輪）

實作與審查、QA 回饋後，以下幾點和上文的估算或稿子不同，以這裡為準：

- **頂欄 768–1179px**：實測放不下估算寬度（en 的 Analyze、Language 更寬）。有頁面插槽時語言與主題切換在 <1440px 只顯示圖示（可及名稱保留）；時鐘在 768–1179px 只留時段狀態點，「報告時 US · 盤前」移到時鐘群組的可及名稱（`sr-only`，≥1180px 才顯示文字）；搜尋框最小寬 96px、此區間 placeholder 改為短字「代碼或名稱」；≥1180px 搜尋框 260px 但可收縮。zh 與 en 在 768／1024／1180／1440 實測插槽、時鐘、切換鈕互不重疊。
- **表單字型重設**：`index.css` 原本未分層的 `button, input, select, textarea { font: inherit }` 會壓過所有 Tailwind 字級 utility，移進 `@layer base`。另加未分層的 <768px 文字欄位 16px 規則，避免 iOS 聚焦縮放（這是重設搬家前的實際字級）。此改動影響所有頁面按鈕的字級（多數由 16px 回到元件原本寫的 14px，按鈕高度不變）。
- **K 線止於報告日**：圖表預設止於報告的有效日線日（`effectiveDailyBarDate`，沒有則用報告日期），與報價列一致；有較新的日線時圖下顯示一行「最新 MM/DD 收 X」，不切換、不重畫。請求天數會加上報告日到今天的日數（上限 365）。跨年範圍的日期刻度帶年份，可及名稱一律帶年份。
- **報價列來源**：開高低收與昨收取報告日那根日線（未截取的全部日線）；`/history` 失敗或沒有那一天時，改用報告自己存的 `market_snapshot`。報告標記日線未完成時，列尾顯示「日線未完成」。
- **範圍切換**放在圖上方右側，不在分頁列內（`ReportTabs` 介面沒有附加內容的插槽）；手機觸控高 44px。
- **目標／停損標示**：線維持 1px 虛線；名稱與數值放在圖例，價格軸只放數值標籤，與收盤價標籤互相錯開（間距 ≥16px），不再壓在 K 棒上。
- **蠟燭與量能**以純 SVG 畫在 recharts 圖層下方（MA 線、參考線、格線在上），快取命中的 1Y 切換 render＋commit 由 39–50ms 降到 13–16ms；K 線範圍 state 放在中欄元件內。
- **大盤復盤報告**：首頁保留「重新復盤」「歷史趨勢」「完整分析報告」三個動作（既有功能，稿子沒畫）；指數表數字改等寬、右對齊；英文的 "MARKET REVIEW"／"Overview" 改走報告語言文案，標題去掉表情符號；有指數資料時不顯示「暫無資料」。
- **手機最近報告**：依時間排序的最近 6 筆歷史紀錄（不依股票合併）加「查看全部」。
- **選取線的畫法**：分頁、範圍、歷史趨勢按鈕的 1px 線用 `::after` 偽元素或 1px 邊框畫，強調色填底探針（只看元素本身的背景）計數為 0；歷史趨勢視圖內部色塊（`StockHistoryTrendDrawer`）依 Non-Goals 留給 `night-desk-pages-research`。
- **ReportSummary** 只剩大盤復盤用途；個股報告一律由中欄（`HomeReportCenter`）與右欄面板呈現，資料狀態列在核心結論面板內、結論句之後。
