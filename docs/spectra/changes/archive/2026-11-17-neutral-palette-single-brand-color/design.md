## Context

DSA Web（`apps/dsa-web`，React 19 + Vite + Tailwind v4 經 `@config` 載入 `tailwind.config.js`，主題由 `next-themes` 以 `<html class="dark|light">` 切換）目前的視覺是「海軍藍底 + 青色品牌 + 紫色輔色」：

- 深色 `--background: 228 35% 7%`（海軍藍）、`--primary: 190 100% 50%`（`#00d4ff`）；淺色 `--primary: 193 100% 43%`。
- `tailwind.config.js` 把 `cyan` 對映到 `--primary`、`purple` 對映到 `--accent`，另有 `glow-cyan`、`glow-purple`、`cyan/20` 等彩色陰影、`primary-gradient`（硬寫 `#00d4ff → #00a8cc`）、`gradient-purple-cyan` 等漸層與 `pulseGlow` 動畫。
- `src/index.css` 的 `:root` / `.dark` 區塊（約 560 行）除了基礎 token，還有大量頁面 token（`--home-*`、`--settings-*`、`--chat-*`、`--backtest-*`、`--login-*`），其中很多直接寫死 `hsl(193 100% 43% / …)`、`hsl(190 100% 50% / …)`、`hsl(247 84% 66% / …)`，不會跟著 `--primary` 改變。
- 股價漲跌用 `--home-price-up`（紅）/ `--home-price-down`（綠），即「紅漲綠跌」，在 `ReportOverview` 的 `getPriceChangeStyle` 與 `StockHistoryTrendDrawer` 使用；Web 沒有設定可切換。後端 `MARKET_REVIEW_COLOR_SCHEME`（`green_up` / `red_up`，預設 `green_up`）只影響大盤復盤的 Markdown 表格與分享圖，不影響 Web。回測報酬（`BacktestPage` 實際報酬欄）與持股未實現損益卻用 `text-success`（綠）表示正值，與股價的紅漲不一致。
- **使用者決定（2026-11-17）**：品牌色確認為鈷藍 222°；漲跌改為**綠漲紅跌**（綠＝上漲／正值，紅＝下跌／負值），套用到 Web 所有帶正負號的價格、漲跌幅、報酬、損益與漲跌指示。這與後端 `MARKET_REVIEW_COLOR_SCHEME` 的預設 `green_up` 一致，後端不改。
- `next-themes` 已在 `<html>` 設定 `color-scheme`（2026-11-17 實測 `style="color-scheme: light;"`），`index.html` 有預載主題的 bootstrap（`tests/index.theme-bootstrap.test.ts` 鎖住）。
- 既有守門測試：`apps/dsa-web/tests/ui_governance.test.ts`（掃描 `src/` 原始碼）、`apps/dsa-web/tests/login-theme-tokens.test.ts`（要求 `--login-*` token 同時存在於 `:root` 與 `.dark`）。

**利害關係人**：使用者（台灣個人投資者，深色為預設主題，每天使用）、Felix（實作）、Quinn（以截圖與 `evaluate_script` 驗收）。

### 改版前量測

量測時間 2026-11-17，伺服器 http://127.0.0.1:8002，PLTR 報告 id 7。

截圖（本地，不入庫）在 `.claude/reviews/ui-audit/20261117/`：

| 頁面 | 1440×900 深色 | 1440×900 淺色 | 390×844 深色 | 390×844 淺色 |
| --- | --- | --- | --- | --- |
| 首頁 | `palette-before-home-desktop-dark.png` | `palette-before-home-desktop-light.png` | `palette-before-home-mobile-dark.png` | `palette-before-home-mobile-light.png` |
| 報告（首頁報告區捲動 760px／手機 1100px） | `palette-before-report-desktop-dark.png` | `palette-before-report-desktop-light.png` | `palette-before-report-mobile-dark.png` | `palette-before-report-mobile-light.png` |
| 問股 | `palette-before-chat-desktop-dark.png` | `palette-before-chat-desktop-light.png` | — | — |
| 設定 | `palette-before-settings-desktop-dark.png` | `palette-before-settings-desktop-light.png` | — | — |

量測值（computed style 取值後以 WCAG 2.x 相對亮度公式計算；「目前」欄）：

| 配對 | 目前 | AA 門檻 |
| --- | --- | --- |
| 深色：`--muted-text` 在卡片 | 3.85:1 | 4.5:1 |
| 深色：`Button` 焦點框 `ring-cyan/15` 對底色 | 約 1.31:1 | 3:1 |
| 淺色：白字在 `--primary`（主要按鈕、焦點框對底色） | 2.47:1 | 4.5:1 / 3:1 |
| 淺色：「跌」`#00d668` 在白卡片 | 1.94:1 | 4.5:1 |
| 淺色：「漲」`#f34949` 在白卡片 | 3.58:1 | 4.5:1 |
| 深色首頁一個畫面中 computed 顏色落在青（色相 175–200°）或紫（250–300°）且彩度足夠的元素數 | 59 個 | 0 |

其他觀察：首頁「分析」與設定頁「簡短試跑」是 135° 青色漸層按鈕，後者另有 `0 12px 28px rgba(0,212,255,.2)` 光暈；側欄外框、導覽選中列、Logo 方塊都是青色；市場情緒儀表為紫色弧線加光暈；狙擊點位四張卡分別用綠／青／紅／琥珀大字與底部漸層光條；問股標題旁「預設模型」為紫色標籤。

### 盤點

指令：以 Python 走訪 `apps/dsa-web/src` 下所有 `.ts` / `.tsx` / `.css`，每檔計數下列 regex 出現次數（2026-11-17 於 commit `182a1e2e` 執行）。

- 青：`cyan`
- 紫系：`purple|violet|fuchsia|indigo`
- 漸層：`bg-gradient|linear-gradient|radial-gradient|conic-gradient|\bfrom-[a-z\[]|\bvia-[a-z\[]|gradient-`
- 光暈：`shadow-\[|drop-shadow|glow`
- hex：`#[0-9a-fA-F]{3,8}\b`
- rgb：`rgba?\(`
- hsl 字面值：`hsla?\(\s*\d`

總計：73 個檔案命中，其中 61 個非測試檔、12 個測試檔。非測試檔中 8 個是誤判（註解或文案裡的 `#` 編號、API 路徑中的 `from-`）。另以 `(text|bg|border|ring|…)-(red|green|emerald|amber|blue|…)-[0-9]{2,3}` 找到硬寫 Tailwind 色階：`StockScreeningPage.tsx` 39 處、`JsonViewer.tsx` 9、`SettingsPage.tsx` 6、`SuggestionsList.tsx` 6、`LoginPage.tsx` 4、`PortfolioPage.tsx` 3、`ConfirmDialog.tsx` 3、`index.css` 3、`ChatPage.tsx` 2，其餘各 1。

| 檔案（`apps/dsa-web/src/` 之下） | 青 | 紫系 | 漸層 | 光暈/`shadow-[` | hex | rgb() | hsl 字面值 | 判定 | 任務 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `index.css` | 39 | 27 | 100 | 74 | 24 | 20 | 223 | 納入 | 1.1、2.1–5.3、6.1（依區塊） |
| `pages/StockScreeningPage.tsx` | 36 | 4 | 3 | 4 | 2 | 6 | 0 | 納入 | 5.1 |
| `components/common/ScoreGauge.tsx` | 2 | 2 | 2 | 27 | 9 | 4 | 0 | 納入 | 2.3 |
| `pages/LoginPage.tsx` | 0 | 0 | 17 | 8 | 0 | 0 | 4 | 納入 | 5.3 |
| `components/common/Button.tsx` | 11 | 1 | 2 | 7 | 0 | 0 | 0 | 納入 | 2.1 |
| `components/StockAutocomplete/SuggestionsList.tsx` | 6 | 9 | 0 | 0 | 0 | 4 | 0 | 納入 | 3.2 |
| `components/common/Badge.tsx` | 4 | 4 | 0 | 6 | 0 | 0 | 0 | 納入 | 2.1 |
| `pages/DecisionSignalsPage.tsx` | 0 | 0 | 0 | 12 | 0 | 0 | 0 | 納入（`input-focus-glow` 類別名） | 5.2 |
| `pages/PortfolioPage.tsx` | 3 | 0 | 0 | 2 | 6 | 0 | 0 | 納入（`PIE_COLORS` 六色） | 5.2 |
| `components/settings/SettingsHelpButton.tsx` | 4 | 1 | 3 | 0 | 0 | 0 | 0 | 納入 | 4.1 |
| `components/i18n/UiLanguageToggle.tsx` | 6 | 0 | 0 | 1 | 0 | 1 | 0 | 納入 | 2.4 |
| `components/decision-signals/DecisionSignalTimeline.tsx` | 0 | 0 | 0 | 0 | 3 | 4 | 0 | 納入 | 5.2 |
| `components/decision-signals/DecisionSignalDisplay.tsx` | 6 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 5.2 |
| `components/common/StatusDot.tsx` | 1 | 0 | 0 | 5 | 0 | 0 | 0 | 納入 | 2.1 |
| `types/analysis.ts` | 0 | 0 | 0 | 0 | 5 | 0 | 0 | 納入（`getSentimentColor` 五色） | 2.3 |
| `components/settings/SettingsAlert.tsx` | 1 | 1 | 3 | 0 | 0 | 0 | 0 | 納入 | 4.1 |
| `components/common/Input.tsx` | 0 | 0 | 0 | 5 | 0 | 0 | 0 | 納入 | 2.2 |
| `pages/TokenUsagePage.tsx` | 5 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 5.2 |
| `pages/ChatPage.tsx` | 4 | 0 | 0 | 1 | 0 | 0 | 0 | 納入 | 4.1 |
| `utils/decisionSignalTimeline.ts` | 0 | 0 | 0 | 0 | 4 | 0 | 0 | 納入 | 5.2 |
| `components/theme/ThemeToggle.tsx` | 2 | 0 | 0 | 1 | 0 | 1 | 0 | 納入 | 2.4 |
| `components/history/StockBarItem.tsx` | 0 | 0 | 0 | 0 | 1 | 3 | 0 | 納入 | 3.2 |
| `pages/BacktestPage.tsx` | 0 | 0 | 0 | 4 | 0 | 0 | 0 | 納入（`input-focus-glow`） | 5.2 |
| `components/settings/LLMChannelEditor.tsx` | 1 | 0 | 1 | 1 | 0 | 0 | 0 | 納入 | 4.1 |
| `components/common/ConfirmDialog.tsx` | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/Pagination.tsx` | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/InlineAlert.tsx` | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/ParticleBackground.tsx` | 0 | 0 | 0 | 0 | 0 | 3 | 0 | 納入（canvas 粒子顏色） | 5.3 |
| `components/StockAutocomplete/StockAutocomplete.tsx` | 2 | 0 | 0 | 1 | 0 | 0 | 0 | 納入 | 3.2 |
| `components/watchlist/HomeStockWorkspace.tsx` | 2 | 0 | 0 | 0 | 1 | 0 | 0 | 納入（hex 為註解誤判） | 3.2 |
| `pages/SettingsPage.tsx` | 3 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 4.1 |
| `pages/NotFoundPage.tsx` | 0 | 0 | 1 | 0 | 2 | 0 | 0 | 納入（青→紫漸層） | 5.2 |
| `pages/HomePage.tsx` | 1 | 0 | 0 | 1 | 1 | 0 | 0 | 納入（hex 為註解誤判） | 3.1 |
| `components/tasks/TaskPanel.tsx` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 3.2 |
| `components/layout/SidebarNav.tsx` | 0 | 0 | 0 | 2 | 0 | 0 | 0 | 納入 | 2.4 |
| `components/layout/RouteBoundary.tsx` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.4 |
| `components/common/Card.tsx` | 0 | 0 | 2 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/JsonViewer.tsx` | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/StatCard.tsx` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/Tooltip.tsx` | 0 | 0 | 0 | 1 | 0 | 1 | 0 | 納入 | 2.2 |
| `components/common/Checkbox.tsx` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/run-flow/RunFlowGraph.tsx` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 3.2 |
| `components/report/MarketStructureCard.tsx` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 3.2 |
| `components/report/ReportDiagnostics.tsx` | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 3.2 |
| `components/report/ReportStrategy.tsx` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 納入（卡片底部漸層光條） | 3.2 |
| `components/settings/NotificationTestPanel.tsx` | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 納入 | 4.1 |
| `components/settings/SettingsField.tsx` | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 納入 | 4.1 |
| `components/common/Loading.tsx` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/EmptyState.tsx` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/Collapsible.tsx` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/common/Select.tsx` | 0 | 0 | 0 | 1 | 0 | 0 | 0 | 納入 | 2.2 |
| `components/run-flow/RunFlowNodeDetails.tsx` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 3.2 |
| `components/run-flow/RunFlowSummaryBar.tsx` | 1 | 0 | 0 | 0 | 0 | 0 | 0 | 納入 | 3.2 |
| `utils/chatStockCode.ts`、`utils/stockCode.ts`、`components/report/ReportSummary.tsx`、`components/settings/AuthSettingsCard.tsx` | 0 | 0 | 0 | 0 | 各 1 | 0 | 0 | 誤判（註解中的 issue / PR 編號） | — |
| `utils/systemConfigI18n.ts`、`utils/systemConfigI18n.zhTW.generated.ts` | 0 | 0 | 0 | 0 | 各 1 | 0 | 0 | 誤判（文案中的 `#`） | — |
| `utils/searchStocks.ts` | 0 | 0 | 0 | 0 | 1 | 0 | 0 | 誤判（HTML entity `&#039;`） | — |
| `api/stocks.ts` | 0 | 0 | 1 | 0 | 0 | 0 | 0 | 誤判（API 路徑 `extract-from-image`） | — |

不在上表但會一併處理：`components/report/ReportOverview.tsx`、`components/history/StockHistoryTrendDrawer.tsx`（讀 `--home-price-up/down`，任務 3.3 改讀 `--market-up/down`）、`components/history/HistoryListItem.tsx`（呼叫 `getSentimentColor`，任務 2.3）。

測試檔（12 個）中真正斷言色彩類別名的只有 3 個，需隨批次更新：`src/App.test.tsx`（`.border-t-cyan`，任務 2.4）、`src/components/common/__tests__/JsonViewer.test.tsx`（`text-cyan-400`、`text-purple-400`，任務 2.2）、`src/pages/__tests__/BacktestPage.test.tsx`（`input-focus-glow`，任務 5.2）。其餘 9 個命中是測試資料中的 `#` 編號，不需改。

### 漲跌著色盤點

2026-11-17 於 commit `182a1e2e` 以下列方式找出所有替帶正負號數值或漲跌指示上色的地方：`grep -rnE "home-price-(up|down)"`、`grep -rnE "text-(red|green|emerald|rose)-[0-9]{3}|bg-(red|green|emerald)-[0-9]{3}/"`、`grep -rnE "(Pnl|pnl|Pct|pct|Percent|Return|Change|change)[A-Za-z?.]*\s*(>|<|>=|<=)\s*0"`，再逐筆開檔確認語意。

| 檔案（`apps/dsa-web/src/` 之下） | 位置（函式／欄位） | 目前 | 改版後 | 任務 |
| --- | --- | --- | --- | --- |
| `index.css` | `--home-price-up` / `--home-price-down`（`:root`、`.dark`） | 紅漲綠跌 | 擴充期改指向 AA 數值但維持紅漲（過渡），收斂期刪除 | 1.1、6.1 |
| `components/report/ReportOverview.tsx` | `getPriceChangeStyle`（報告概覽漲跌幅，PLTR `-2.09%`） | 紅漲綠跌 | **翻轉**：正 `--market-up`（綠）、負 `--market-down`（紅）、0 或缺值不上色 | 3.3 |
| `components/history/StockHistoryTrendDrawer.tsx` | `getPriceChangeStyle`（歷史趨勢抽屜漲跌） | 紅漲綠跌 | **翻轉**：同上 | 3.3 |
| `pages/StockScreeningPage.tsx` | `getHotspotStrength` 的 `leadingStrength`（熱點領漲標籤 `bg-red-500/10 text-red-500`） | 紅＝強勢上漲 | **翻轉**：`--market-up`（綠）淡底 | 5.1 |
| `pages/BacktestPage.tsx` | 回測結果表「實際報酬」欄（`actualReturnPct`） | 綠正紅負（`text-success` / `text-danger`） | 方向不變，改用 `--market-up` / `--market-down` | 5.4 |
| `pages/PortfolioPage.tsx` | 持股表未實現損益與損益 %（`unrealizedPnlBase`、`unrealizedPnlPct`，目前 `>= 0` 即綠） | 綠正紅負，0 也標綠 | 方向不變，改用 `--market-up` / `--market-down`；0 改 `--muted-text` | 5.4 |
| `utils/decisionSignalTimeline.ts` | `getPointColor`（bullish＝buy/add/hold `#16a34a`、defensive＝sell/reduce/avoid `#dc2626`） | 綠看多紅防守 | 方向不變，改讀 `--market-up` / `--market-down` | 5.4 |

確認不屬於漲跌、維持狀態色的：`BacktestPage` 勝／敗次數（`winCount` / `lossCount`）、`DecisionSignalDisplay` 停損 `danger`／目標價 `success`、`DecisionSignalsPage` 命中率、`DecisionSignalProfileCalibration` 命中率／失誤率、各頁成功／警示圖示。確認目前不上色、本次也不新增上色的漲跌數字：`MarketStructureCard`、`MarketReviewReportView` 指數與板塊漲跌、選股頁 `changePct` 文字。`MarketStructureCard` 標題旁的 `TrendingUp` 圖示（`text-success`）是區塊裝飾而非漲跌指示，改中性（任務 3.2）。

合計：會改變漲跌顏色方向的 4 個檔案（`index.css` 過渡 token、`ReportOverview.tsx`、`StockHistoryTrendDrawer.tsx`、`StockScreeningPage.tsx`），方向不變但改用漲跌 token 的 3 個檔案（`BacktestPage.tsx`、`PortfolioPage.tsx`、`utils/decisionSignalTimeline.ts`）。

## Goals / Non-Goals

**Goals:**

- 深色主題改為中性灰黑、淺色主題改為中性淺灰白，兩者都只有一個品牌色相。
- 品牌色有完整衍生 token（primary、primary-foreground、hover、active、文字用、淡底、ring），深淺各一套，數值與對比列在本文件。
- 所有內文、次要文字、主要按鈕、焦點框、語意色、漲跌色在兩個主題都達 WCAG AA（文字 4.5:1、UI 元件與焦點框 3:1）。
- 移除所有光暈（彩色 box-shadow / drop-shadow / blur 光斑）與裝飾性漸層（按鈕、卡片、文字、底色、光條）。
- 漲跌顏色改為綠漲紅跌（使用者決定），套用到所有帶正負號的價格、漲跌幅、報酬、損益與漲跌指示，數值達 AA，並與 success / warning / danger 分成兩組 token。
- 分批遷移，每批結束時 `npm run lint`、`npm run build`、`npm test` 都通過。

**Non-Goals:**

- 手機版版面重排（另開 change）。
- 硬寫簡體中文清理（另開 change）。
- 後端任何改動，包括 `MARKET_REVIEW_COLOR_SCHEME` 的預設值或讓 Web 讀取它。
- 字體、字級、間距、圓角、版面結構。只改顏色、陰影、漸層；光暈移除後若卡片需要明度階層區分，只動背景與邊框色。
- 替目前沒有上色的漲跌數字新增顏色（例如大盤復盤指數表、選股頁漲跌幅文字）。
- 移除登入頁粒子背景與格線本身（只把顏色改成中性）。
- 新增 Web 端「漲跌配色」使用者設定。

## Decisions

### 中性灰黑底與低彩度灰階

深淺主題的底、卡片、浮層、hover、邊框、輸入框邊框、三階文字全部改為色相 220°、彩度 4–8% 的灰（只帶一點冷調讓品牌藍不突兀），取代目前色相 228°、彩度 35% 的海軍藍。表面之間只靠明度差區分（深色：底 7% → 卡片 10% → 浮層 13% → hover 16%），不靠陰影或光暈。

替代方案：純中性灰（彩度 0）。可行，但與品牌藍並列時顯得偏暖、偏髒；220° 低彩度灰在截圖上仍讀作中性。

### 單一品牌色採用鈷藍（色相 222°）

**使用者已確認（2026-11-17，選項 A）。** 鈷藍與所有語意色在色相上都至少相距 75°（漲／成功 145°、跌／危險 0°、警示 30–38°），不落在青（175–200°）或紫（250–300°）範圍，深淺兩套都能讓主要按鈕文字與焦點框過 AA。

曾提出的替代方案：琥珀（38°，與 warning 撞色，需把 warning 移到 18° 橘紅，且橘紅接近「跌」的紅）；鋼藍（212°，低彩度、更安靜，但與舊青色只差 12–20° 色相，改版後辨識度低）。

### 品牌色只用在主要動作、目前選取、焦點與主資料

品牌色出現的地方限定為：每個畫面一個主要動作按鈕（首頁「分析」、設定頁「儲存配置」、問股「發送」、設定頁「簡短試跑」等原本 `primary` / `gradient` / `settings-primary` 變體）、焦點框、文字連結、目前選取的分頁或選項的指示、圖表的主資料系列、Logo 標記。導覽列選中項改為中性 hover 色塊 + 前景色文字，僅圖示用品牌色；其他次要按鈕（`home-action-ai`、`home-action-report`、`outline`、`settings-secondary`）一律中性。標籤（Badge `info`）改中性，Badge `history` 改中性。

替代方案：主要按鈕用近黑／近白、品牌色只留焦點與連結（design-taste-frontend app screens 的預設）。不採用為預設，因使用者明確要單一品牌色，且首頁「分析」是全站最高頻動作，用品牌色標出有助辨識；列為品牌色選項的變化，可在套用時以 token 切換。

### 焦點框統一為 2px 實心品牌色外框

在 `index.css` 的 `@layer base` 加入全域 `:focus-visible { outline: 2px solid hsl(var(--ring)); outline-offset: 2px; }`，並移除元件上的 `focus-visible:outline-none` + 半透明 `ring-cyan/15`、`ring-cyan/40`、`ring-primary/30` 組合。輸入框（`.input-surface`）聚焦時維持原本邊框（`--input`），只顯示全域 2px 外框，不再有 4px 半透明光暈（`--input-surface-focus-ring`），避免邊框與外框疊成兩條線（2026-11-17 驗收後修正）。側欄導覽連結位於會水平裁切的捲動容器內，改用內縮外框（`outline-offset: -2px`，僅限導覽連結）。`::selection` 用 `--primary-subtle` 底 + 前景色文字。

替代方案：保留每個元件各自的 `ring-*`。目前有 15 個檔案各寫一套、透明度從 15% 到 40% 不等，深色底上最低約 1.31:1；集中到全域規則才能保證一致。

### 漲跌改為綠漲紅跌並與狀態色分成兩組 token

**使用者決定（2026-11-17）**：綠漲紅跌。新增 `--market-up`（綠）與 `--market-down`（紅），用於所有帶正負號的價格、漲跌幅、報酬、損益與漲跌指示（範圍見「漲跌著色盤點」）；`--success` / `--warning` / `--destructive` 只用於系統狀態（成功、警示、錯誤、風險旗標、勝敗次數、停損與目標價）。兩組的綠與紅本次取相同數值（`--market-up` = `--success`、`--market-down` = `--destructive`），語意一致（上漲＝好、下跌＝壞），但 token 分開，日後若要加入配色設定只需改漲跌 token。值為 0 或缺值時不上色（`--muted-text` 或沿用文字色）。正負號：`ReportOverview` 的漲跌幅文字（`formatChangePct`）與 `PortfolioPage` 的損益 %（`formatSignedPct`）已顯示正負號，本次不移除任何既有正負號，也不新增只靠顏色的漲跌指示。

遷移順序：擴充期 `--home-price-up/down` 先換成 AA 數值但維持紅漲（過渡，避免第一批就半套翻轉）；任務 3.3 把報告與歷史抽屜改讀 `--market-up/down`（此時翻轉），5.1 翻轉選股熱點標籤，5.4 把回測報酬、持股損益、決策訊號時間軸改讀漲跌 token（方向原本就是綠漲）；6.1 刪除 `--home-price-*`。

與後端一致：`MARKET_REVIEW_COLOR_SCHEME` 預設 `green_up`，與 Web 新方向一致，不改後端。

替代方案：維持紅漲綠跌（台股慣例）。使用者明確選擇綠漲紅跌，理由是主要觀察清單為美股（如 PLTR），且回測、持股、決策訊號原本就是綠正紅負；改版後全站只剩一種方向。另一替代方案「Web 加配色設定並讀後端設定」需後端配合，不在本次範圍。

### 移除光暈與漸層，以明度階層區分表面

刪除所有彩色 `box-shadow` 光暈（`glow-*`、`shadow-cyan/20`、`--nav-indicator-shadow`、`--settings-primary-shadow`、`--backtest-shadow-cyan-glow*`、`[data-sentiment-glow]`、`.gauge-glow`、`pulse-glow` 動畫、`drop-shadow-[…glow]`、登入頁 `blur-[100px]` 光斑）與裝飾漸層（`bg-primary-gradient`、`bg-gradient-to-r from-cyan to-purple`、`.terminal-card::before`、`.glass-card::before`、`.dashboard-card::before`、`.gradient-border-card`、`--home-panel-gradient-*`、`--home-hero-gradient-*`、`--home-rail-bg`、狙擊點位卡片的漸層光條、`NotFoundPage` 的青紫漸層字、登入頁漸層字與漸層按鈕、shimmer）。保留的陰影只用在真正浮起的元素（下拉選單、對話框、Tooltip、抽屜），顏色為黑色低透明度。卡片之間用背景明度與 1px 中性邊框區分，同一元素不同時有邊框與大陰影。

替代方案：保留陰影但換成品牌藍。仍是光暈，與「中性 + 單一品牌色」決策衝突。

### 圖表與儀表改為單一色相

市場情緒儀表（`ScoreGauge`）弧線改用 `--primary` 單色、軌道用 `--border`，數字用前景色，狀態文字（貪婪／中性／恐懼）用 `--secondary-text`，移除 SVG `linearGradient` 與所有 glow 濾鏡；分數的高低由數字與文字表達，不再以紅／紫／青三色區分。`getSentimentColor`（目前紅、橘、黃、綠、翠綠五色 hex）改為回傳中性 token 字串 `hsl(var(--muted-text))`（歷史清單左側情緒條、情緒分數文字只作中性標記，品牌色保留給主要動作、選取與焦點；2026-11-17 驗收 F4 後修正），函式簽章不變；儀表弧線的品牌色由 `ScoreGauge` 自行指定，不經過此函式。持股頁 `PIE_COLORS`（六色 hex）改為品牌色 + 五階中性灰，依金額大小排序上色。選股頁走勢線的 `#f97316` / `#3b82f6` 改為：選中 `--primary`、未選中 `--muted-text`。

替代方案：保留情緒分數的紅黃綠刻度。紅綠在本 App 已代表漲跌（綠漲紅跌），情緒分數再用紅綠會讓「恐懼＝紅」與「下跌＝紅」混成同一訊號。

### 硬寫顏色依原語意對應到 token

每個硬寫顏色先判斷它表達什麼，再對應到 token；除「漲跌改為綠漲紅跌並與狀態色分成兩組 token」列出的翻轉外，不改變方向：青色系 → `primary`（動作、選取）或中性（裝飾）；紫色系 → 中性（`secondary-text` / `hover`）；`text-red-*` / `text-green-*` / `text-emerald-*` 表示漲跌時 → `market-up` / `market-down`，表示狀態時 → `danger` / `success`；`amber` / `yellow` / `orange` 表示提醒 → `warning`；決策訊號時間軸 `bullish #16a34a` → `market-up`、`defensive #dc2626` → `market-down`、其他 `#0891b2` → `primary`、`terminal #8a9099` → `muted-text`；選股頁 `leadingStrength` 的 `bg-red-500/10 text-red-500`（領漲）→ `market-up`（綠，翻轉）。canvas 等無法用 class 的地方，以 `getComputedStyle(document.documentElement).getPropertyValue('--token')` 讀 token。

### 擴充、遷移、收斂三階段分批

1. **擴充**（任務 1.x）：改 token 數值、新增 token 與 Tailwind 色名；舊的 `cyan`、`purple`、`glow-*`、`gradient-*`、`primary-gradient` 暫留，但重新指向新 token 或中性值（`purple` → 中性、`glow-*` → `none`、`primary-gradient` → 單色），整個 App 第一批後即換色、建置不壞。
2. **遷移**（任務 2.x–5.x）：依區域逐批把元件改用語意 token、移除光暈與漸層；每批只動該批列出的檔案與 `index.css` 中對應區塊。新類別 `.input-focus` 與舊 `.input-focus-glow` 在遷移期間並存。
3. **收斂**（任務 6.1）：刪除舊別名、舊變數、舊類別與 `Button` 的 `glow` prop、`gradient` 變體，加入守門測試。

替代方案：先遷移元件再改 token。中間狀態會出現新舊兩種藍並存，截圖驗收困難。

### 以 token 測試與原始碼守門測試防止回退

新增 `apps/dsa-web/tests/theme-palette-tokens.test.ts`（node 環境，比照 `login-theme-tokens.test.ts` 讀 `src/index.css`）：解析 `:root` 與 `.dark` 區塊的 HSL 三元組，斷言必備 token 存在、品牌色相不在 175–200° 與 250–300°、並以相對亮度公式計算本文件「對比表」中每一組配對不低於門檻。收斂階段在 `apps/dsa-web/tests/ui_governance.test.ts` 新增一條守門：`src/` 非測試原始碼不得出現下列 regex（`index.css` 只檢查 `:root` / `.dark` 以外的部分）：

```
\bcyan\b|-cyan\b|\bpurple\b|-purple\b|\bviolet\b|\bfuchsia\b|\bindigo\b|glow|bg-gradient|primary-gradient|drop-shadow-\[|rgba\(0, ?212, ?255|#00d4ff|#a855f7|hsl\(247 84%|hsl\(19[03] 100%|['"`]#[0-9a-fA-F]{3,8}['"`]
```

## Implementation Contract

### A. Token 數值

位置：`apps/dsa-web/src/index.css` 的 `:root`（淺色）與 `.dark`（深色）區塊。

格式沿用現有慣例：基礎 token 存 HSL 三元組（`220 6% 7%`），以 `hsl(var(--x))` 使用。hex 為換算參考。

| Token | 深色（`.dark`） | hex | 淺色（`:root`） | hex |
| --- | --- | --- | --- | --- |
| `--background` | `220 6% 7%` | `#111113` | `220 8% 97%` | `#F7F7F8` |
| `--card` | `220 5% 10%` | `#18191B` | `0 0% 100%` | `#FFFFFF` |
| `--popover` / `--elevated` | `220 5% 13%` | `#1F2123` | `0 0% 100%` | `#FFFFFF` |
| `--hover` / `--accent` | `220 5% 16%` | `#27282B` | `220 8% 93%` | `#ECEDEF` |
| `--secondary` / `--muted` | `220 5% 13%` | `#1F2123` | `220 8% 94%` | `#EEEFF1` |
| `--border` | `220 5% 22%` | `#35373B` | `220 8% 86%` | `#D8DADE` |
| `--input`（表單控制項邊框） | `220 5% 42%` | `#666970` | `220 6% 54%` | `#838791` |
| `--foreground` 等前景 | `220 8% 93%` | `#ECEDEF` | `220 15% 10%` | `#16181D` |
| `--secondary-text` | `220 5% 72%` | `#B4B6BB` | `220 8% 30%` | `#464A53` |
| `--muted-text` / `--muted-foreground` | `220 4% 60%` | `#95989D` | `220 6% 42%` | `#656972` |
| `--primary` | `220 85% 64%` | `#5589F1` | `222 72% 47%` | `#2255CE` |
| `--primary-foreground` | `220 6% 7%` | `#111113` | `0 0% 100%` | `#FFFFFF` |
| `--primary-hover`（新增） | `220 85% 70%` | `#719DF4` | `222 72% 41%` | `#1D4AB4` |
| `--primary-active`（新增） | `220 85% 60%` | `#427CF0` | `222 72% 36%` | `#1A419E` |
| `--primary-text`（新增，連結與淡底上的品牌字） | `220 85% 72%` | `#7BA3F4` | `222 72% 47%` | `#2255CE` |
| `--primary-subtle`（新增，選取底、`::selection`、品牌淡底） | `220 27% 18%` | `#212939` | `223 71% 96%` | `#EEF2FC` |
| `--ring` | `220 85% 64%` | `#5589F1` | `222 72% 47%` | `#2255CE` |
| `--success` | `145 55% 48%` | `#37BE6F` | `145 70% 27%` | `#15753D` |
| `--warning` | `38 90% 56%` | `#F4AA2A` | `30 95% 33%` | `#A45404` |
| `--destructive` / `--danger` | `0 75% 64%` | `#E85E5E` | `0 72% 42%` | `#B81E1E` |
| `--destructive-foreground` | `220 6% 7%` | `#111113` | `0 0% 100%` | `#FFFFFF` |
| `--market-up`（新增，漲／正值，綠） | `145 55% 48%` | `#37BE6F` | `145 70% 27%` | `#15753D` |
| `--market-down`（新增，跌／負值，紅） | `0 75% 64%` | `#E85E5E` | `0 72% 42%` | `#B81E1E` |

衍生規則：

- 主要按鈕：底 `--primary`、字 `--primary-foreground`；hover 底 `--primary-hover`；active 底 `--primary-active`；disabled 維持既有 `opacity-50`。
- 品牌淡底（選取中的分頁、`::selection`、Badge 選取態）：底 `--primary-subtle`、字 `--primary-text`；不用半透明疊色。
- 語意色淡底標籤（Badge success / warning / danger）：底為該色 10%（深色）／8%（淺色）透明疊在卡片上，字用該語意色本身；計算值見對比表。
- 頁面 token（`--home-*`、`--settings-*`、`--chat-*`、`--backtest-*`、`--nav-*`、`--login-*`、`--shell-*`、`--input-surface-*`）一律改為引用上表 token，不得再含 `193 100% 43%`、`190 100% 50%`、`247 84%`、`#04d1f6`、`#2dcae6` 等舊值；`--login-*` 名稱全部保留（`tests/login-theme-tokens.test.ts` 鎖住名稱）。
- `--home-price-up` / `--home-price-down` 在擴充階段改為 `hsl(var(--market-down))` / `hsl(var(--market-up))`（過渡：數值達 AA、方向仍為紅漲，直到任務 3.3 呼叫端改讀 `--market-*`），收斂階段刪除。
- `--color-cyan*` 在擴充階段指向 `--primary`；`--color-purple*`、`--sentiment-neutral` 指向 `--secondary-text`；`--glow-*`、`--*-glow` 設為 `transparent`；`--sentiment-greed` / `--sentiment-fear` 改指向 `--primary`。

### B. 對比表

計算值，WCAG 2.x 相對亮度公式；`apps/dsa-web/tests/theme-palette-tokens.test.ts` 逐列斷言。

| 配對 | 深色 | 淺色 | 門檻 |
| --- | --- | --- | --- |
| 前景字 / 背景 | 16.02 | 16.57 | 4.5 |
| 前景字 / 卡片 | 14.96 | 17.74 | 4.5 |
| 前景字 / hover | 12.54 | 15.10 | 4.5 |
| 次要字 / 卡片 | 8.69 | 8.83 | 4.5 |
| 輔助字 `--muted-text` / 卡片 | 6.05 | 5.51 | 4.5 |
| 輔助字 / 背景 | 6.48 | 5.15 | 4.5 |
| 輔助字 / hover | 5.07 | 4.69 | 4.5 |
| 主要按鈕字 / `--primary` | 5.60 | 6.42 | 4.5 |
| 主要按鈕字 / `--primary-hover` | 7.01 | 7.77 | 4.5 |
| 主要按鈕字 / `--primary-active` | 4.82 | 9.13 | 4.5 |
| `--primary-text` / 卡片 | 7.04 | 6.42 | 4.5 |
| `--primary-text` / `--primary-subtle` | 5.84 | 5.72 | 4.5 |
| 焦點框 `--ring` / 背景 | 5.60 | 6.00 | 3 |
| 焦點框 `--ring` / 卡片 | 5.23 | 6.42 | 3 |
| 輸入框邊框 `--input` / 卡片 | 3.21 | 3.59 | 3 |
| 輸入框邊框 `--input` / 背景 | 3.43 | 3.35 | 3 |
| 漲 `--market-up`（綠）/ 卡片 | 7.31 | 5.76 | 4.5 |
| 跌 `--market-down`（紅）/ 卡片 | 5.20 | 6.47 | 4.5 |
| 漲（綠）/ 背景 | 7.83 | 5.38 | 4.5 |
| 跌（紅）/ 背景 | 5.56 | 6.04 | 4.5 |
| `--success` / 卡片 | 7.31 | 5.76 | 4.5 |
| `--warning` / 卡片 | 8.87 | 5.45 | 4.5 |
| `--danger` / 卡片 | 5.20 | 6.47 | 4.5 |
| `--destructive-foreground` / `--destructive` | 5.56 | 6.47 | 4.5 |
| 跌字（紅）/ 跌色淡底（深 12%、淺 8%） | 4.51 | 5.66 | 4.5 |
| 漲字（綠）/ 漲色淡底（淺 8%） | — | 5.15 | 4.5 |
| 警示字 / 警示淡底（淺 8%） | — | 4.88 | 4.5 |
| `--border` / 卡片（裝飾性分隔，不作為唯一辨識） | 1.48 | 1.39 | 不適用 |

`--border` 只用於卡片與分隔線（裝飾性），表單控制項的邊界一律用 `--input`（≥ 3:1）。

### C. Tailwind 對應

位置：`apps/dsa-web/tailwind.config.js`。

- 新增色名：`primary.hover`、`primary.active`、`primary.text`、`primary.subtle`、`market.up`、`market.down`（皆 `hsl(var(--…))`）。
- 擴充階段：`cyan.*` 維持指向 `--primary`；`purple.*` 改指向 `--secondary-text`；`boxShadow` 的 `glow-*`、`cyan/20`、`cyan/22` 改為 `none`；`backgroundImage.primary-gradient` 改為 `linear-gradient(hsl(var(--primary)), hsl(var(--primary)))`（單色，過渡用）；`gradient-purple-cyan`、`gradient-card-border`、`gradient-cyan` 改為 `none`；`pulseGlow` keyframes 改為不變動陰影。
- 收斂階段刪除：`cyan`、`purple`、全部 `glow-*`、`cyan/20`、`cyan/22`、`gradient-*`、`primary-gradient`、`pulse-glow` 動畫與 `pulseGlow` keyframes。

### D. 元件對應規則

| 元件 / 類別 | 改版後 |
| --- | --- |
| `Button` `primary`、`gradient`、`settings-primary` | 平塗 `bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-active`，無陰影、無漸層；`gradient` 與 `settings-primary` 在遷移期改為 `primary` 的別名，收斂階段刪除 `gradient` 變體並把呼叫端改為 `primary` |
| `Button` `secondary`、`outline`、`ghost`、`settings-secondary`、`action-*`、`home-action-*` | 中性：`border-border bg-card text-foreground hover:bg-hover`（`ghost` 無邊框、字 `text-secondary-text`）；不得含品牌色或紫色 |
| `Button` `danger` | `bg-destructive text-destructive-foreground`，無陰影；`danger-subtle` 維持淡底 |
| `Button` `glow` prop | 遷移期為 no-op，收斂階段刪除 prop 與所有呼叫端傳入值 |
| `Badge` `info`、`history` | 中性 `border-border bg-hover text-secondary-text`；`glow` prop 同上處理 |
| `StatusDot` `info` | `bg-primary`，無外環光暈 |
| 導覽選中項（`SidebarNav`、`--nav-*`） | 底 `--hover`、字前景色、圖示 `--primary`；無左側光條陰影、無品牌色外框；側欄外框 `--border`；導覽連結焦點框內縮（`outline-offset: -2px`），避免被捲動容器裁切 |
| Logo 方塊 | 平塗 `--primary`、圖示 `--primary-foreground`，無光暈 |
| 分頁切換（首頁「歷史／自選／今日」等） | 選中：`--primary-subtle` 底 + `--primary-text` 字；未選中：`--secondary-text` |
| 卡片類（`.terminal-card`、`.glass-card`、`.dashboard-card`、`.home-*-card`、`.gradient-border-card`、`Card`） | `bg-card` + 1px `--border`，無 `::before` 漸層、無大陰影；hover 只把邊框改為 `--input` |
| 狙擊點位卡片（`ReportStrategy`） | 數值字一律前景色；卡片標籤字 `--secondary-text`；「停損價位」標籤用 `--danger`；移除底部漸層光條 |
| 漲跌與損益（`ReportOverview`、`StockHistoryTrendDrawer`、`BacktestPage` 實際報酬、`PortfolioPage` 未實現損益、決策訊號時間軸、選股領漲標籤） | 正值 `hsl(var(--market-up))`（綠）、負值 `hsl(var(--market-down))`（紅），0 或缺值不上色 |
| 載入轉圈（`RouteBoundary`、`StockAutocomplete`、`Loading`） | `border-border border-t-primary` |
| 程式碼檢視（`JsonViewer`） | key 用 `--primary-text`、布林／數字用 `--secondary-text`、字串用前景色；不用 cyan / purple 色階 |
| 輸入框（`.input-surface`、`Input`、`Select`） | 邊框 `--input`，hover `--secondary-text` 色邊框，focus 維持原邊框、只顯示全域 outline；新增 `.input-focus`（無光暈）取代 `.input-focus-glow` |
| 登入頁 | 刪除光斑、漸層字、漸層按鈕、shimmer、內角光暈；按鈕用 `Button primary` 樣式；粒子與格線保留但顏色改讀 `--muted-text` / `--border` |

### E. 每批完成條件

實作者每批自檢。

每個遷移任務完成時，對該任務列出的檔案執行：

```bash
cd apps/dsa-web
grep -nE "cyan|purple|violet|fuchsia|indigo|glow|bg-gradient|from-(cyan|purple|\[)|primary-gradient|drop-shadow-\[|shadow-\[0_0|rgba\(0, ?212|#00d4ff|#a855f7|hsl\(247 84%|hsl\(19[03] 100%" <該批檔案>
npm run lint && npm run build && npm test
```

grep 結果為空（`index.css` 只看該批對應的類別區塊）；三個指令結束碼為 0。另外，該批檔案中 `focus-visible:outline-none` / `focus:outline-none` 若搭配半透明 `ring-*`，一律刪除改由全域 `:focus-visible` 外框呈現；`grep -nE "(focus|focus-visible):outline-none" <該批檔案>` 剩下的每一處都必須同一元素另有 `outline-[hsl(var(--ring))]` 或在 tasks.md 變更紀錄說明理由。若 `npm test` 失敗的只有本變更之前即失敗的既有測試（例如 `tests/ui_governance.test.ts` 的 native title 與 `DecisionSignalsPage.test.tsx` 日期 fixture），在 tasks.md 變更紀錄寫明，不以跳過處理。

### F. 驗收條件

Quinn 以截圖與 `evaluate_script` 驗證。

截圖：與改版前同一組 12 張（頁面、尺寸、捲動位置相同），檔名以 `palette-after-` 開頭，存 `.claude/reviews/ui-audit/<YYYYMMDD>/`（不入庫）。主題切換方式：`navigate_page` 帶 `initScript: localStorage.setItem('theme','dark'|'light')`。

1. **無青、紫色**：在首頁（含報告捲動位置）、問股、設定，深淺各執行下列腳本，`count` 必須為 0。

   ```js
   () => { const hue=(r,g,b)=>{const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn; if(d<40) return null; let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4; return (h*60+360)%360;}; const bad=s=>[...s.matchAll(/rgba?\((\d+), (\d+), (\d+)/g)].some(([,r,g,b])=>{const h=hue(+r,+g,+b); return h!==null&&((h>=175&&h<=200)||(h>=250&&h<=300));}); const hits=[]; document.querySelectorAll('body *').forEach(e=>{const s=getComputedStyle(e); if(bad([s.color,s.backgroundColor,s.borderTopColor,s.borderLeftColor,s.outlineColor,s.boxShadow,s.backgroundImage,s.fill,s.stroke].join(' '))) hits.push(e.tagName+'.'+String(e.className).slice(0,50));}); return {count:hits.length, sample:hits.slice(0,10)}; }
   ```

2. **無漸層、無彩色光暈**：同上頁面，`backgroundImage` 含 `gradient` 的元素數為 0；`boxShadow` 中出現彩度（max−min ≥ 40）顏色的元素數為 0。
3. **焦點框**：在首頁按 Tab 讓焦點落在「分析」按鈕、資料摘要列按鈕、導覽「問股」連結各一次，`getComputedStyle(document.activeElement)` 的 `outlineStyle` 為 `solid`、`outlineWidth` ≥ `2px`、`outlineColor` 等於 `hsl(var(--ring))` 的 computed rgb（深色 `rgb(85, 137, 241)`、淺色 `rgb(34, 85, 206)`，容許各通道 ±2）。截圖存一張深色、一張淺色的焦點狀態。
4. **品牌色用量**：首頁深色 1440×900，computed `backgroundColor` 等於 `--primary` 的元素只有「分析」按鈕與 Logo 方塊（≤ 2 個）。
5. **對比抽查**：以 `evaluate_script` 取下列元素的 `color` 與最近不透明祖先的 `backgroundColor`，計算對比：報告概覽的漲跌幅文字（≥ 4.5）、報告「核心洞察」內文（≥ 4.5）、歷史清單時間戳等輔助字（≥ 4.5）、「分析」按鈕文字（≥ 4.5），深淺各一次，記錄數值。
6. **綠漲紅跌**：PLTR 報告的 `-2.09%` 在深淺色的 computed `color` 都等於 `--market-down`（紅，色相 350–10°；深 `rgb(232, 94, 94)`、淺 `rgb(184, 30, 30)`，各通道容許 ±2）；以歷史中任一正漲幅報告或在 `ReportOverview` 測試中以 `changePct=1.5` 驗證正值為 `--market-up`（綠，色相 130–160°）。另以 `evaluate_script` 在持股頁或回測頁抽查一個正值與一個負值（若無資料，記錄「無資料，由單元測試覆蓋」）。
7. **語意色仍可分辨**：設定頁「首次啟動配置檢查」的成功圖示為綠、選股風險提示為警示色，色相分別落在 130–160° 與 25–45°。
8. **手機**：390×844 首頁與報告深淺各一張，條件 1、2 同樣成立。

### G. 範圍

- **範圍內**：`apps/dsa-web/tailwind.config.js`、`apps/dsa-web/src/index.css`、`apps/dsa-web/src/components/theme/ThemeToggle.tsx`，以及盤點表「納入」的元件與頁面中的顏色、陰影、漸層；三個斷言色彩類別名的測試；新增 token 測試與守門測試；`docs/CHANGELOG.md` 一行。
- **範圍外**：版面、字體、間距、圓角、文案；手機版重排；簡體中文清理；後端；`apps/dsa-desktop` 程式（外觀隨 Web 建置改變，不改程式）；`MARKET_REVIEW_COLOR_SCHEME`（預設 `green_up` 已與本設計一致）；替目前沒有上色的漲跌數字新增顏色。

## 設計依據

每列：決策 → 來源 skill → 該 skill 內的原則或章節（原文引用，2026-11-17 重讀 skill 檔案）→ 證據（改版前截圖在 `.claude/reviews/ui-audit/20261117/`；程式位置以 commit `182a1e2e` 為準，以 token 或函式名定位）。skill 路徑：impeccable = `~/.claude/skills/impeccable/reference/*.md`；taste = design-taste-frontend 的 `references/app-screens.md`（app screens 路線）與 `references/colour.md`；tells = ai-design-tells `SKILL.md`。「專案限制」表示依據來自使用者決定、規格、AGENTS.md 或既有程式，而不是 skill。

| # | 決策 | 來源 | 原則 / 章節（原文） | 證據 |
| --- | --- | --- | --- | --- |
| 1 | 改用中性灰黑、捨棄青色與紫色 | **專案限制（使用者決定）** + taste | 使用者 2026-11-16 選定「中性灰黑 + 單一品牌色」（推薦案是保留深色＋青色，使用者未採）。taste §13 Banned：「A dark or saturated sidebar on a light screen; a navy or slate dark theme → The page ground for the sidebar; true neutral darks」；§14：「Neon on dark, glowing borders, glass → True neutral darks, lightness steps, colour on the data.」 | `palette-before-home-desktop-dark.png`：海軍藍底、青色外框側欄；`index.css` `.dark` 的 `--background: 228 35% 7%` |
| 2 | 灰階帶 220° 低彩度、表面以明度分層 | impeccable / taste | colorize.md › Apply at system scale：「Tint neutrals only when the brand hue genuinely creates cohesion. Neutral gray is valid when it serves the world.」；colorize.md › Apply at system scale：「In dark mode, design surface elevation and contrast explicitly; do not invert the light theme mechanically.」；taste colour.md §6 Dark pages：「Depth on dark comes from a lighter surface step, never from glows or coloured light.」 | `palette-before-report-desktop-dark.png`：卡片以青色外框與光暈區分；對比表 B 的表面明度 7/10/13/16% |
| 3 | 移除所有光暈與裝飾漸層 | impeccable / taste / tells | quieter.md › Simplification：「Remove decorative elements: Gradients, shadows, patterns, textures that don't serve purpose」「Clean up effects: Reduce or remove blur effects, glows, multiple shadows」；taste §13 Banned：「Gradients on grounds, buttons, cards, text and KPI tiles … → Flat fills」「Glows, glass, backdrop blur → Opaque surfaces one tone step from the ground」；tells Legacy：「Indigo-to-purple gradient, especially on a dark hero」 | `palette-before-settings-desktop-light.png`「簡短試跑」漸層按鈕 + 光暈（computed `linear-gradient(135deg, rgba(0,212,255,.96), …)`、`0 12px 28px rgba(0,212,255,.2)`）；`palette-before-report-desktop-dark.png` 狙擊點位底部漸層光條；`NotFoundPage` 青→紫漸層；`tailwind.config.js` `glow-*`、`primary-gradient` |
| 4 | 品牌色只用在主要動作、選取、焦點、主資料；導覽選中改中性 | impeccable / taste | operate.md › Color：「Accent color used for primary actions, current selection, and state indicators only, not decoration.」；taste §13 Banned：「The accent on chrome: a tinted nav row with a left bar, coloured tab pills, a brand fill on every button → The accent on data and at most one control」；taste 開頭第 6 點：「Navigation recedes. The active item is a neutral grey pill or a change of text colour」 | `palette-before-home-desktop-dark.png`：導覽選中列青底青框、Logo 光暈、「重新分析／追問 AI／歷史趨勢／完整分析報告」四顆青色外框按鈕；首頁量測 59 個青／紫元素 |
| 4b | 主要按鈕仍用品牌色填色（不採近黑主按鈕） | **專案限制（使用者決定）**；與 taste 部分衝突 | taste §14：「The accent on every button, tab and link → No filled primary on 12 of 23; near-black where there is one.」**skill 建議近黑主按鈕，本決策保留品牌色主按鈕**，理由是使用者要「單一品牌色」且「分析」是最高頻動作；以「每畫面一顆」限制用量以貼近 skill 精神 | `palette-before-home-desktop-dark.png` 右上「分析」 |
| 5 | 品牌色相 222° 鈷藍（避開青、紫、綠、琥珀） | taste / tells / impeccable | taste colour.md §9：「Violet and indigo. The first wave of generated pages was purple; it still reads that way.」；tells Current：「Sage / olive / forest green accent」（綠色品牌是當前 tell，且與跌色撞色）；colorize.md › Apply at system scale：「Keep semantic meanings consistent, but respect platform and domain conventions instead of assuming fixed hues.」（品牌色不得佔用漲跌與警示的色相）。**選 222° 而非其他藍是設計判斷，skill 未指定色相**；使用者 2026-11-17 確認（選項 A） | 對比表 B |
| 6 | 焦點框 2px 實心品牌色、全域規則 | impeccable / taste | colorize.md › Contrast and perception 表：「controls, icons, focus indicators｜3:1」；craft-floor.md › Verify（Browser surfaces）：「Text selection, the caret, custom scrollbars, focus rings … ship with browser defaults that belong to no design system. Theme them from the palette.」；taste colour.md §8：「Focus states and hover states increase contrast, never reduce it.」 | `Button.tsx` `focus-visible:ring-cyan/15`（約 1.31:1）；15 個檔案各自寫 `focus:ring-*`；`index.css` 無 `::selection` |
| 7 | 輔助字提到 4.5:1、淺色主按鈕與漲跌色重新取值 | impeccable / taste | craft-floor.md › Verify：「Contrast: body and placeholder text ≥4.5:1, large text ≥3:1.」；taste colour.md §6：「Secondary text is where dark pages fail: check `--muted` against the ground (4.5:1).」 | 改版前量測表：深色輔助字 3.85、淺色主按鈕 2.47、淺色跌色 1.94；`palette-before-report-mobile-light.png` 綠色狙擊點位字 |
| 8 | 品牌淡底用不透明值而非半透明疊色 | impeccable | colorize.md › Contrast and perception：「Prefer explicit colors over chains of translucent overlays when alpha would make contrast context-dependent.」 | `--nav-active-bg: hsl(var(--primary) / 0.11)`、`--overlay-selected` 等半透明 token；對比隨底色而變 |
| 9 | 綠漲紅跌，漲跌 token 與狀態 token 分開 | **專案限制（使用者決定）** + taste / impeccable | 使用者 2026-11-17 選定綠漲紅跌，與其主要觀察清單（美股，如 PLTR）的市場慣例一致。taste §5 KPIs：「Colour says good or bad, not up or down」— 上漲＝綠＝好、下跌＝紅＝壞，與 success / danger 的語意一致，全站只剩一種方向；impeccable operate.md › Color：「State-rich semantic vocabulary: … error, warning, success, info. Standardize these.」（漲跌與狀態各自一組 token） | `ReportOverview` `getPriceChangeStyle` 讀 `--home-price-up`（紅漲）；`BacktestPage` 實際報酬與 `PortfolioPage` 未實現損益用 `text-success`（綠正）；`palette-before-home-desktop-dark.png` `-2.09%` 為綠；見「漲跌著色盤點」 |
| 10 | 情緒儀表、情緒點、持股圓餅改單一色相 | taste | §13 Banned：「Rainbow charts: more than four hues, a hue per bar, one subject in two hues → One hue per chart, neutrals for the rest」；§6 Charts：「Status colours are for status.」 | `palette-before-home-desktop-dark.png` 紫色情緒弧＋光暈；`getSentimentColor` 五色 hex；`PortfolioPage` `PIE_COLORS` 六色 |
| 11 | 狙擊點位數值改前景色，只留停損標籤警示色 | taste / tells | taste §13 Banned：「Every row a different hue … → Grey for what is fine; colour only on the rows at risk or over」；tells Structural：「Evenly distributed color with no dominant hue and no sharp accent」 | `palette-before-report-desktop-dark.png`：四張卡綠／青／紅／琥珀大字 |
| 12 | 擴充 → 遷移 → 收斂、每批建置與測試通過 | **專案限制（無 skill 依據）** | spectra-propose 規則「Use expand → migrate → contract … The codebase builds and its tests pass at the end of every stage and every batch.」；AGENTS.md §1.2「最小化影響面」 | 盤點：61 個非測試檔、`index.css` 2,924 行 |
| 13 | 以測試鎖住 token 對比與禁用樣式 | **專案限制** | AGENTS.md「优先复用现有模块、配置入口、脚本和测试，不新增平行实现」：沿用 `tests/ui_governance.test.ts` 掃描模式與 `tests/login-theme-tokens.test.ts` 讀 CSS 模式 | 兩個既有測試檔 |
| 14 | 保留登入頁粒子與格線、只改中性色 | **專案限制** | AGENTS.md「默认稳定性优先于“顺手优化”」；移除整個背景屬版面改動，不在本次範圍 | `LoginPage.tsx` 使用 `ParticleBackground` 與格線遮罩 |

**自檢（ai-design-tells › Self-check）**：

1. 一句話方向：「中性灰黑的工作台，只有一個鈷藍標出『現在要按的』與『現在選的』，綠漲紅跌只留給漲跌與狀態」。
2. 最接近的 tell：Legacy 的「Indigo-to-purple gradient, especially on a dark hero」（改版前就有青→紫漸層與紫色儀表），本設計全部移除；Structural 的「Evenly distributed color with no dominant hue and no sharp accent」（改版前狙擊點位四色並列），改為中性為主、單一強調。Current tells（米色底、襯線標題、鼠尾草綠）均未使用；品牌色刻意避開綠色。字體（Inter）屬 Legacy tell，但不在本 change 範圍，記為後續項目。
3. 辨識性：在十個「深色 + 霓虹」投資工具中，本設計的辨識點是「整頁幾乎無彩，只有漲跌紅綠與一個鈷藍主按鈕」，讓資料本身成為畫面上最有顏色的東西。

## Risks / Trade-offs

- [第一批換 token 後，尚未遷移的元件中半透明 `cyan/xx` 會變成藍色淡底，與最終設計（中性）短暫不同] → 每批結束都可建置與使用；Quinn 只在 6.x 完成後做正式驗收。
- [`purple` 別名改指中性後，仍以紫色表達「歷史」等意義的地方失去區分] → 盤點中紫色只用於裝飾與標籤（`Badge history`、情緒中性、`home-action-report`），無資料意義；遷移時逐處確認。
- [`index.css` 很大，單一任務改太多區塊容易超出工作脈絡] → 每個遷移任務只改它負責頁面的類別區塊，區塊名稱列在任務中。
- [遷移時把硬寫顏色對應錯語意（例如把「強勢」紅色當成危險）] → 依「硬寫顏色依原語意對應到 token」逐處判斷，不確定處在任務中列出原值與新 token。
- [全域 `:focus-visible` outline 可能與既有 `ring` 疊成雙框] → 遷移時同步移除元件上的 `focus-visible:ring-*`；驗收條件 3 會截圖檢查。
- [使用者可能已習慣舊版的紅漲（報告概覽、歷史抽屜、選股領漲標籤）] → 方向由使用者明確決定；CHANGELOG 條目寫明「漲跌改為綠漲紅跌」；既有正負號不移除。
- [紅綠色覺障礙者無法以顏色分辨漲跌] → 不移除既有正負號；本次不新增僅靠顏色的指示；其餘位置的正負號完整性不在本次範圍。
- [淺色 `--muted-text` 在 hover 底上 4.69:1，餘裕小] → 對比表已列入測試；若之後加深 hover 底需重算。
- [深色 `--primary-active` 上的按鈕字 4.82:1，餘裕小] → 同上，列入測試。

## Migration Plan

1. 依 tasks.md 順序：1.x（token）→ 2.x（共用元件與殼層）→ 3.x（首頁與報告）→ 4.x（問股與設定）→ 5.x（其他頁面）→ 6.x（收斂、文件、驗收）。
2. 每批獨立可建置；若某批出問題，只回退該批的檔案，token 仍可保留。
3. 全部回滾：還原 `tailwind.config.js` 與 `src/index.css`，以及各批改動的元件檔案（純前端，無資料或 API 遷移）。

## Open Questions

無待決問題。2026-11-17 使用者已決定：品牌色相採鈷藍 222°（原選項 A）；漲跌採綠漲紅跌，套用到所有帶正負號的金融數字（見「單一品牌色採用鈷藍（色相 222°）」與「漲跌改為綠漲紅跌並與狀態色分成兩組 token」）。
