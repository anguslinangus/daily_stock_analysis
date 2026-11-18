## Context

路線圖 #4。change 1–3（`night-desk-foundation`、`night-desk-report-workspace`、`night-desk-pages-research`）皆已於 2026-11-18 封存，本 change 沿用它們留下的模式，不新增 token：`DeskPanel`（`--card`、6px、1px `--border`、無陰影、12px 標題）、`ReportTabs` 的 `::after` 1px `--primary` 底線、`data-figure` 加 `font-mono`（輸出 tabular-nums）、`ShellSlotContext` 頂欄插槽（<768px 成為第二列）＋ `sr-only` h1、`Drawer`、`EmptyState variant="desk"`、`utils/signedNumber.ts`（`formatSignedNumber`、`signedTone`）、`AllocationBarList`、≥1180px 用 `useMediaQuery('(min-width: 1180px)')` 選 class（Tailwind 產出的 CSS 把 `min-[1180px]:` 排在 `md:` 之前，混用時 `md:` 勝出）、每頁一組治理守門路徑。以下現況皆於 2026-11-18 開原始碼確認（行數為 `wc -l`，違規數為 grep `bg-primary|accent-primary|ring-primary|border-primary/|rounded-(xl|2xl|3xl)|rounded-[|glass-|shadow-(sm|md|lg|xl|2xl|card|soft-card)|text-[10px]|PageHeader|EmptyState|<h1` 的命中行數）：

| 頁面／元件 | 行數 | 命中 | 主要問題 |
|---|---|---|---|
| `pages/StockScreeningPage.tsx` | 2264 | 21 | 可見 h1 前有 `border-primary` 圓圈圖示；狀態膠囊 `rounded-2xl shadow-soft-card`；熱點為 `md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4` 的一樣卡片，各有名次圓、`getHotspotIcon` 彩色圖示圓與 `MiniSparkline`（以 heatScore 推算的假曲線，選取時 `--primary` 14% 填色）；結果表 `min-w-[860px]`、表頭 `bg-surface` 色帶、數字靠左；展開詳情內 `rounded-xl bg-secondary` 小卡 |
| `pages/BacktestPage.tsx` | 725 | 6 | 外框 `rounded-[1.5rem]`；輸入 `rounded-xl`；兩張 `PerformanceCard` 與 `RunSummary`；結果表 `min-w-[900px]` 與 `scrollHint`；空狀態 `border-dashed`；`index.css` 的 `--backtest-border-cyan-soft`＝`--primary`、`--backtest-bg-cyan-subtle`＝`--primary-subtle`、`--backtest-spinner-head`＝`--primary`；沒有任何圖表 |
| `pages/SettingsPage.tsx` | 1748 | 19 | 可見 h1＋說明句的頁首卡內放「重設」「儲存設定 (N)」；`rounded-2xl` 卡片 12 處以上、`shadow-soft-card`；分類導覽在 `<1024px` 是 `overflow-x-auto` 膠囊列 |
| `components/settings/LLMChannelEditor.tsx` | 2672 | 14 | `rounded-xl`、`rounded-[1.35rem]`、`hover:translate-y-[-1px]`、10px「已啟用」計數（寫死簡體）；自有「儲存 AI 設定」按鈕與 `onDirtyChange`／`onSavingChange` |
| 其他設定元件 | 1–7 各 | 合計 19 | `IntelligentImport` 7、`SettingsHelpButton` 3、兩個 backend status panel 各 2、`NotificationTestPanel` 2、`AuthSettingsCard`／`SettingsField`／`SettingsLoading` 各 1 |
| `components/settings/SettingsCategoryNav.tsx` | 99 | 0 | 選取態 `settings-nav-item-active` 填色、藍色圖示、`info` 計數徽章；`lg:` 以上直向，以下 `overflow-x-auto` 並露出捲軸 |
| `components/common/StickyActionBar.tsx` | 16 | — | 已存在（`sticky bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] md:bottom-4`、`--card`、1px `--border`），`grep` 確認沒有任何頁面使用 |
| `pages/AlertsPage.tsx`＋`components/alerts/` | 376＋3 檔 | 7 | `PageHeader` 與寫死簡體「告警中心」及說明；三個表格 `min-w-[680px]`／`[960px]`／`[860px]`；`EmptyState` 預設變體 3 處；`document.title = '告警中心 - DSA'` |
| `pages/DataCenterPage.tsx` | 213 | 8 | `PageHeader eyebrow="Data Center"`；來源與優先序為 `rounded-xl` 卡格；資料集表 `min-w-[720px]`；`EmptyState` 預設 3 處 |
| `pages/TokenUsagePage.tsx` | 300 | 8 | 期間切換選取 `bg-primary-subtle`；統計用 `StatCard` 卡格；呼叫類型比例條 `h-2 rounded-full bg-primary`，寬度 `Math.max(4, …)`（最短 4%，不是真實比例）；表格 `rounded-2xl shadow-soft-card` |
| `pages/LoginPage.tsx` | 243 | 4 | 120vh 裝飾圓與 `Cpu`／`TrendingUp` 圖示、motion 視差、`DAILY STOCK`／`Analysis Engine` 大寫追蹤字距、`V3.X QUANTITATIVE SYSTEM` 10px 膠囊、卡片 `rounded-3xl`；登入頁在殼層外，h1 是表單標題 |
| `pages/NotFoundPage.tsx`、`components/layout/RouteBoundary.tsx` | 39、≈100 | 1、3 | 404 置中 `text-8xl`、寫死簡體「页面未找到」；錯誤卡 `rounded-2xl`、轉圈 `border-t-primary` |
| 首頁遺留 | — | — | `HomePage` 在 1024–1179px 把 `RiskCatalystPanel` 放在右欄第二格（`isWideDesk ? null : riskCatalystPanel`）；`truncateStockName` 被 `HistoryListItem`、`StockBarItem`、`HomeStockWorkspace` 使用，中文名一律截到 8 字加「.」；10px：`StockBarItem` 3 處、`HistoryListItem` 1、`HistoryList` 1（`bottomReached`，另為大寫追蹤字距）、`HomeStockWorkspace` 1、`.history-batch-delete-button`、`RunFlowGraph` 的 `text-[10px]` 與 `text-[9px]`；左欄空狀態用 `DashboardStateBlock`（`items-center text-center`）；只有 `ReportQuoteHeader` 會畫 h1，沒選報告或大盤復盤時首頁沒有 h1；`MarketReviewRegionSelector` 命中 4；tailwind `fontSize.xxs: '10px'` 已無人使用 |
| 持股遺留 | — | — | `PortfolioRiskFlagRow` 每列都有「狀態點＋名稱＋狀態徽章＋數值＋次行」，狀態點與徽章重複表達同一件事 |
| `EmptyState` 預設變體 | — | — | 以多行解析計數：本 change 範圍外只剩 `components/run-flow/RunFlowPanel.tsx` 2 處；範圍內 11 處（警示 3、回測 2、資料中心 3、設定 1、用量 1，加上 `AlertTriggerHistory`、`AlertRuleList` 已計入警示） |

zh-TW 文案：`layout.nav.alerts` 與 `layout.route.alerts.title` 為「告警」，`decisionSignals.sourceType.alert` 也是「告警」；`runFlow.severity.warning`「告警」是嚴重度「警告」的意思，不屬同一詞義。

## Design Source

- **來源**：Mira 的風格探索稿 `.claude/reviews/style-explore/20261117/c-night-desk.html`（2026-11-17，使用者同日選定 C 夜盤；`?theme=day` 為日盤）。稿子只畫了首頁；本 change 的頁面沒有專屬稿，版面與元件規則由稿中的面板、表格列、分頁底線與分段條推導，並以 change 2、3 已實作的元件為準。
- **快取**：`.spectra/design-cache/night-desk-pages-tools/c-night-desk.html`（`.spectra/` 已被 .gitignore 排除）。
- **沿用的關鍵數值**（token 色值見 change 1 的 HSL 表）：

| 項目 | 數值（稿中出處） |
|---|---|
| 圓角 | 6px（`--r`），實作為 `var(--radius)` |
| 面板 | 夜盤 `--surface:#111114` 於 `--ground:#171719`；日盤 `#ffffff` 於 `#f4f4f5`；1px `--border`（夜 `#232326`、日 `#e4e4e7`）；無陰影 |
| 列分隔 | `--rule`（夜 `#1d1c21`、日 `#eeeef0`），實作為 `--border` |
| 選取列 | 左緣 1px `--accent:#4a8ad6`（`inset 1px 0 0`），底色改 `--hover` |
| 分頁 | `.tabs`：gap 22px、項目上下 9px、`--muted` 字；選取 `--text` 字加 `::after` 底緣 1px `--accent`；整列下緣 1px `--border`；手機 `overflow-x:auto; scrollbar-width:none` |
| 分段條 | 20 格、格距 2px、格高 6px、未亮 `--raised`、亮格 `--text`；兩端標籤 11px `--faint` |
| 文字 | 次行 12px `--faint`；附註最小 11.5px（本 change 下限 11px） |
| 漲跌 | 夜 `--up:#3fb37f`／`--down:#e5566f`；日 `#14784a`／`#c42b3f`（即 `--market-up`／`--market-down`） |
| 圖示 | lucide outline 14–16px、灰：`RefreshCw`（重新整理）、`Play`（執行回測、開始選股）、`RotateCcw`（重設）、`Check`（儲存）、`Home`（回首頁）、`AlertTriangle`（錯誤畫面標題前） |

## Goals / Non-Goals

**Goals:**

- 選股、回測、設定、警示、資料中心、用量、登入、404、路由錯誤在 1440／1024／768／390／360、夜盤與日盤都符合夜盤規則：不透明面板、選取只用 1px `--primary` 線、無 `--primary`／`--primary-subtle`／部分透明 `--primary` 填底、無靜止陰影、容器 `var(--radius)`、數字等寬帶 `data-figure`、漲綠跌紅、文字 ≥11px、任何寬度不橫向捲動。
- 殼層內頁面頁名只在頂欄、頁面動作進插槽、各頁一個 `sr-only` h1。
- 設定：可見且不會被捲走的儲存列（含手機）、分類導覽選取線／底線分頁、768px 無捲軸、長表單在 360 不溢出。
- 表格：數字欄等寬靠右、表頭無色帶、平板保留 4–5 欄並把次要欄位改為次行、<768px 兩行列表。
- 回測與用量的數字與比例遵守 dataviz：KPI 用分隔條、比例條是真實比例、不畫假資料。
- 收掉路線圖指給本 change 的首頁與持股遺留項目。
- 治理測試延伸到本 change 的頁面，並禁止全站 <11px 文字 class 與非 desk 的 `EmptyState`。

**Non-Goals:**

- 刪除舊 token 與元件（`PageHeader`、`StatCard`、`Card` 的舊變體、`--settings-*` 別名、`shadow-soft-card`、`EmptyState` 預設分支本身）、`SidebarNav` default 變體、全站禁止靜止陰影：路線圖 #5 `night-desk-contract`。本 change 只刪自己取代且已無人使用的程式（見收斂階段）。
- 寫死簡體字串的全面清理（`AlertsPage` 的規則表單與成功訊息、`LLMChannelEditor` 的「保存中...」「保存 AI 配置」、`StockScreeningPage` 後端進度字串等）：另開 zh cleanup change。本 change 只把「本來就要重寫的字串」（被移除的頁首、新的儲存列、404、錯誤畫面、登入頁被刪掉的標語、`LLMChannelEditor` 的 10px 計數）改走 uiText，其他保留並在驗收任務備註列出。
- 合併設定頁與 LLM 通道的兩個儲存動作、改變任何 API、驗證或回滾行為。
- 新增回測圖表（`BacktestPage` 目前沒有時間序列資料可畫；需要後端提供逐筆權益曲線時另開 change）。
- 登入頁的驗證流程、首次設定密碼流程與欄位；只改外觀。
- `RunFlowGraph` 的圖形排版；只把 <11px 文字改為 11px。

## Decisions

### 殼層內的工具頁頁名只在頂欄，動作進插槽

本決策把 `night-desk-pages-research` 的「頁名只留在頂欄，頁內放 sr-only h1」延伸到本 change 的頁面（不取代它）。

`/screening`、`/backtest`、`/settings`、`/alerts`、`/data`、`/usage` 拿掉頁內可見 h1、eyebrow、說明句與 `PageHeader`，各放一個 `<h1 className="sr-only">`，文字等於頂欄頁名（`layout.route.*.title`）。頁面動作用 `useShellSlot().setSlot(...)` 放進頂欄，卸載時 `setSlot(null)`：

- `/screening`：選股功能狀態（6px 狀態點＋文字「選股已啟用／未啟用」，取代 `rounded-2xl` 膠囊），只是狀態不是按鈕；「開始選股」維持在篩選面板內（它屬於表單送出，app-screens §8.1「16px to the Save button」）。
- `/backtest`：無插槽內容；「執行回測」是表單送出，留在參數面板。
- `/settings`：無插槽內容；儲存動作在儲存列（見下一條決策）。
- `/alerts`：無插槽內容。
- `/data`、`/usage`：「重新整理」（lucide `RefreshCw`，行為不變）。

被移除的說明句若有資訊價值，移到對應面板標題下一行 13px `--secondary-text`；`/alerts` 的長說明刪除（它只是列出頁面功能）。<768px 插槽成為頂欄第二列，每個控制項高 ≥44px。`document.title` 改由 uiText 依介面語言產生。

替代方案：保留頁內標題、只換樣式。頂欄已有頁名，重複的 24px h1 是 app-screens §4.3 指出的雙標題；不採用。

### 設定儲存列接上 StickyActionBar

`StickyActionBar` 擴充（舊的 `children`／`className` 介面保留，現在沒有呼叫端）：新增 `status?: React.ReactNode`（左側狀態文字）、`error?: React.ReactNode`（在按鈕列上方）、`'data-state'?: 'dirty' | 'saving' | 'error' | 'saved'`；根元素 `role="region"` 帶 `aria-label`（`settings.saveBar.label`「儲存變更」），狀態文字放在 `aria-live="polite"` 容器。外觀維持現狀（`--card`、1px `--border`、`var(--radius)`、無陰影），`<768px` 時 `bottom: calc(4rem + env(safe-area-inset-bottom) + 0.75rem)`（底部導覽上方，現值不變），`≥768px` 時 `bottom: 16px`。

`SettingsPage`：頁首卡刪除，「重設」「儲存設定 (N)」與 `saveError` 移入儲存列，放在內容欄（`section`）最後，`sticky` 只在內容欄寬度內：

| 條件 | 儲存列 |
|---|---|
| 沒有未儲存變更、不在儲存、沒有錯誤、沒有剛儲存 | 不渲染 |
| `effectiveHasDirty` | 狀態「{count} 項未儲存」（`data-figure` 數字）；「重設」secondary、「儲存設定」primary |
| 只有 `llmChannelHasDirty` | 狀態「AI 通道有未儲存的變更，請在 AI 通道區塊儲存」；「儲存設定」disabled 且 `aria-describedby` 指向該狀態文字 |
| `isSaving` 或 `llmChannelIsSaving` 或 `isImportingEnv` | 狀態「儲存中…」；兩個按鈕 disabled，「儲存設定」顯示 loading |
| `saveError` | 錯誤列為既有 `ApiErrorAlert`（含「重試儲存」），在按鈕列上方；狀態維持 dirty 文字 |
| 儲存成功後 3 秒內 | 狀態「已儲存」（`--success` 6px 點＋文字），無按鈕；3 秒後不渲染；期間若再編輯則立即回到 dirty |

儲存列可見時，內容欄底部加上等於儲存列高度＋16px 的內距，讓最後一個欄位不被蓋住。離開頁面的守門（`ConfirmDialog`、`beforeunload`）與儲存流程（`handleSaveConfig`、`resetAllDrafts`、`retry`）不改。LLM 通道區塊仍用自己的儲存按鈕（兩個 API、兩套驗證）。

替代方案：把儲存放進頂欄插槽。1440 可行，但 <768px 插槽成為頂欄第二列、會隨頁捲走，且與欄位距離遠（app-screens §8.2「one Save per panel at the panel's bottom right」）；不採用。

### 設定分類導覽改為選取線與底線分頁

- **≥1024px**：260px 欄內的直向清單，維持 `lg:sticky lg:top-4`。項目：圖示 16px `--muted-text`、名稱 14px、說明 12px 兩行截斷、計數為靠右 12px `data-figure` `--muted-text` 純數字（不用徽章）。目前項目 `aria-current="page"`、`--hover` 底、左緣 1px `--primary`（`box-shadow: inset 1px 0 0 hsl(var(--primary))`），名稱 `--foreground`；其他項目 hover 只換 `--hover` 底。去掉 `settings-nav-item-active` 填色、藍色圖示與 `info` 徽章，去掉「分類導覽」大寫追蹤字距標題（保留為 `aria-label`）。
- **<1024px**：一列底線分頁（同 `ReportTabs`：項目間距 22px、9px 上下內距、未選 `--secondary-text`、選取 `--foreground` 加 `::after` 底緣 1px `--primary`、整列下緣 1px `--border`），只顯示名稱與計數，不顯示圖示與說明；分頁列在自身容器內水平捲動，`scrollbar-width: none` 加 `::-webkit-scrollbar { display: none }`，頁面本身不橫向捲動；切換分類時把目前項目 `scrollIntoView({ inline: 'nearest', block: 'nearest' })`；<768px 每個分頁高 ≥44px。
- 語意維持按鈕清單加 `aria-current`（不改成 `role="tablist"`，因為內容不是分頁面板而是同一頁的分區切換，且既有測試以 `aria-current` 查詢）。

### 設定表面改為不透明並統一圓角

夜盤的 `--settings-surface`、`--settings-surface-hover`、`--settings-surface-strong`、`--settings-surface-panel`、`--settings-surface-overlay*`、`--settings-border*`、`--settings-secondary-*`、`--settings-skeleton-*` 改指向與日盤相同的不透明 token（`--card`、`--hover`、`--background`、`--secondary`、`--border`、`--input`），即 `index.css` 第一組（日盤）已採用的對應；token 名稱保留給 change 5 刪除。`SettingsPage`、`components/settings/` 內所有 `rounded-xl`、`rounded-2xl`、`rounded-[1.35rem]`、`rounded-lg` 容器改為 `rounded-[var(--radius)]`；`shadow-soft-card`、`shadow-inner` 移除；`hover:translate-y-[-1px]` 移除；`bg-card/90`、`bg-background/35` 等部分透明底改為不透明 token。區塊標題沿用 `SettingsSectionCard`，改為 `DeskPanel` 的標題規格（12px／500 `--muted-text`），區塊之間 16px。欄位維持標籤在上（`SettingsField` 現狀），<768px 標籤欄堆疊在控制項上方；所有輸入 `min-w-0 w-full`，固定寬度的時間輸入在 <768px 改為 `w-full`。

### 選股熱點改為排序清單並刪除假走勢線

熱點卡格改為 `DeskPanel`（標題沿用 `copy.hotspots`）內的有序清單 `<ol>`：

- 列（≥768px）：名次（12px `--muted-text` `data-figure`，寬 24px 靠右）、名稱 14px／500（一行截斷）、強度（沿用 `getHotspotStrength` 的文字，改為 12px 中性 `Badge`，「強」「中」「弱」不用色彩）、熱度（16px `data-figure` 靠右）；次行 12px `--muted-text`「漲跌 +1.23%・趨勢 72・持續 64・樣本…・領漲…」，漲跌幅用 `formatSignedNumber` 與 `signedTone` 著色。列高約 56px、1px `--border` 分隔。
- 選取列：`aria-pressed="true"`（列是切換篩選條件的按鈕）、`--hover` 底、左緣 1px `--primary`；hover 只換底色，不位移。
- <768px：同一清單，次行改為兩行內換行（`flex-wrap`，項目以「・」接在下一項前、`nowrap`）。
- 刪除 `MiniSparkline` 與 `getHotspotIcon` 的彩色圖示圓與名次圓。

替代方案：保留卡格、只換顏色。卡格是一排一樣的圖示卡（design-taste `SKILL.md`「No icon-topped feature cards, no rows of identical cards」），走勢線不是資料（app-screens §13「Sparklines on KPIs」與 §13「vanity figures」）；不採用。

### 表格共同規則：等寬靠右、平板五欄、手機兩行列

適用：選股結果、回測結果、警示規則清單、警示觸發紀錄、警示通知嘗試、資料中心資料集、用量明細。

- 表頭 12px `--muted-text`、無色帶（刪 `bg-surface`、`backtest-table-head` 底色）、句首大寫、數字欄靠右並與儲存格右緣對齊（≤1px）。
- 數字欄（價格、漲跌幅、分數、報酬、勝率、token 數、次數、耗時、時間）`font-mono` 加 `data-figure`、靠右、`whitespace-nowrap`；漲跌與報酬用 `formatSignedNumber`／`signedTone`（負號 U+2212，0 中性）；缺值為 `--muted-text` 的「—」（取代 `--`）。
- 列 1px `--border` 分隔、無斑馬紋；選取或展開中的列 `--hover` 底加左緣 1px `--primary`。
- 拿掉所有 `min-w-[…px]` 與「可左右捲動」提示；寬度分三段：≥1180px 全欄；768–1179px 保留 4–5 個主要欄、其餘移到識別欄次行（12px 等寬）；<768px 為 `<ul>` 兩行列：第一行識別（名稱＋代碼）與主要數字，第二行 13px `--muted-text` 其餘欄位以「・」串接，列尾動作保留為文字按鈕或 44px 圖示按鈕。各表的欄位分配見 Implementation Contract。
- 768–1179 與 ≥1180 的切換用 `useMediaQuery('(min-width: 1180px)')`，<768 用 `useMediaQuery('(max-width: 767px)')`，不混用 `md:` 與 `min-[1180px]:`。
- 分頁沿用 `Pagination`，改 `var(--radius)`，頁數與總數 `data-figure`。

### 回測績效改為分隔條，不新增圖表

`PerformanceCard`（整體、單一股票兩張）各改為一個 `FigureStrip`：勝率為主數字（30px），方向準確率、平均報酬、停損觸發率、停利觸發率等為 20px 次數字（沿用 `MetricRow` 的資料，不新增指標）；`accent` 欄位不再用 `--primary` 字色。`RunSummary` 改為面板標題下一行 13px 的鍵值列（`data-figure`）。不新增圖表：資料是「一個比例＋幾個比例」，dataviz `choosing-a-form.md`「A handful of headline numbers → KPI row」；`backtest-spinner` 頭色改 `--foreground`。參數表單改為 `DeskPanel`，輸入 `var(--radius)`；「隔日驗證」（`handleShowNextDay`，切換檢視模式）與「強制重跑」（`forceRerun` 開關）維持按鈕，但補上 `aria-pressed`，外觀由 `.backtest-force-btn.active` 的 `--primary-subtle` 底與 `--primary` 點改為中性切換鈕：未按下 1px `--border`、`--secondary-text` 字、6px `--muted-text` 點；按下 1px `--input`、`--hover` 底、`--foreground` 字、6px `--foreground` 點；高 36px（<768px 44px）。行為與 handler 不變。績效卡內「勝／敗／平」計數維持狀態色，但每個數字前加 6px 狀態點與文字標籤（dataviz「Status colors…ship with an icon + label, never color alone」）；`avgDaysToFirstHit` 等缺值由 `--` 改為灰色 —。

### 用量呼叫類型改為真實比例細條

- 統計卡改 `FigureStrip`（總 token 為主數字 30px；呼叫次數、輸入、輸出 20px）。
- 期間切換（7／30／90 日等）改為底線分頁（同設定 <1024 規格），選取 `::after` 1px `--primary`、無填底。
- 呼叫類型比例條改 `AllocationBarList emphasis="none" barHeight={4}`，權重為該類型 token ÷ 全部 token ×100 的真實比例（取消最短 4%），列名右側顯示 token 數（`data-figure`）與百分比一位小數。
- 明細表依表格共同規則。

### FigureStrip 共用分隔條元件

change 3 的持股總覽、決策訊號統計、歷史趨勢指標都是各頁內聯的分隔條；本 change 又有回測兩個、用量一個、資料中心一個，因此抽成 `components/common/FigureStrip.tsx`（只供本 change 新呼叫端，change 3 的內聯版本由 change 5 決定是否改用）：

- props：`{ items: Array<{ key: string; label: string; value: React.ReactNode; hint?: React.ReactNode; lead?: boolean }>; ariaLabel: string; className?: string }`。
- 一個 `--card` 容器、1px `--border`、`var(--radius)`、無陰影；格與格之間 1px `--border`；標籤 12px `--muted-text` 在上，值 20px `data-figure`（`lead` 為 30px，同一條最多一個 `lead`），`hint` 12px `--muted-text`。
- ≥768px 格數＝項目數等寬；<768px 兩欄，`lead` 佔滿第一列，其餘兩欄，扣掉 lead 後若為奇數則最後一格佔滿整列。
- 結構：`<dl>`，每格 `<div><dt/><dd/></div>`。

### 警示與資料中心改為面板與列

- 警示：頁首改 sr-only h1「警示」；「存在環境變數警示規則」提示沿用 `InlineAlert`；建立規則表單（`AlertRuleForm`）放在 `DeskPanel`，欄位結構不動，只改容器、輸入圓角與間距；規則清單、觸發紀錄、通知嘗試三表依表格共同規則；`Pagination` 與篩選 `Select` 不改行為。
- 資料中心：資料來源卡格改為 `DeskPanel` 內的列（名稱、狀態點＋文字、延遲或最後成功時間靠右 `data-figure`、次行說明）；資料集品質表依表格共同規則；優先序卡格改為列（情境名稱＋來源順序以「→」串接的 13px 次行）。總覽數字（若有）用 `FigureStrip`。

### 空狀態全部改用 desk 變體

本 change 範圍內 11 處與範圍外僅存的 `RunFlowPanel` 2 處全部改 `EmptyState variant="desk"`，各自寫清楚「這裡會出現什麼」與下一步（例如回測「尚無回測結果：選擇股票與日期後按「執行回測」」）。完成後全站沒有預設變體的呼叫端，路線圖「虛線空狀態看不見」由此消失；預設分支本身在 change 5 刪除（`web-research-pages`「Default variant unchanged」情境在那之前仍成立）。`DashboardStateBlock` 新增 `align?: 'center' | 'start'`（預設 `center`，class 不變），`start` 為靠左、無圖示圓、`py-3`；首頁左欄個股欄、今日、歷史清單的空與錯誤狀態改用 `align="start"`。

### 告警在 zh-TW 改為警示

在 `zhTwOverrides.ts` 的 `ZH_TW_UI_TEXT_KEY_OVERRIDES` 新增 `layout.nav.alerts`、`layout.route.alerts.title`、`decisionSignals.sourceType.alert` 三個鍵的 zh-TW 值「警示」，執行 `npm run i18n:zh-tw`。不加片語覆寫（`告警` 在 `runFlow.severity.warning` 是「警告」的意思，`runFlow.events.filter.problems` 也不應改成「警示」）。zh 原文與 en 不變。`AlertsPage` 內寫死的簡體「告警」字串（表單、成功訊息）屬於 zh cleanup change，本 change 只改被移除的頁首與 `document.title`（改用 `layout.route.alerts.title`）。

### 登入、404、路由錯誤去裝飾

- **登入**（殼層外，沒有頂欄）：刪除 120vh 裝飾圓與兩個大圖示、motion 視差與入場動畫、`Analysis Engine` 大寫追蹤字距副標與 `V3.X QUANTITATIVE SYSTEM` 膠囊。版面：`--background` 底上，一個 360px 寬（<400px 時寬為 100% 減 32px）的 `--card` 面板，`var(--radius)`、1px `--border`、無陰影，上方 32px 是 `DSA` 等寬字標記加「Daily Stock Analysis」14px `--secondary-text`；面板內可見 h1（既有表單標題，20px）、欄位、primary 按鈕（44px 高、`var(--radius)`）。`--login-accent-*`、`--login-brand-*` 不再使用（收斂階段刪除）。主題與語言切換若現狀有就保留在面板上方右側。
- **404**（殼層內）：頂欄顯示 `layout.appFallbackTitle`；內容為靠左的 `EmptyState variant="desk"`，標題（h1，見下）「找不到這個頁面」、描述「網址可能打錯，或頁面已移除。」、動作 `Button variant="secondary"`「回首頁」（lucide `Home`）。404 不是導覽頁面，頁內 h1 可見（頂欄不是同一個字），`document.title` 走 uiText。為了讓 desk 變體能輸出 h1，`EmptyState` 新增 `titleAs?: 'h1' | 'h2' | 'h3'`（預設 `h3`，不改現有輸出）。
- **路由錯誤**（`RouteBoundary`）：錯誤卡改為靠左 `DeskPanel` 版型（`var(--radius)`、1px `--border`），標題前 16px `AlertTriangle` `--destructive`，說明與「重新載入」「回首頁」兩個 secondary 按鈕；載入轉圈改 `border-t-foreground` 並 `motion-safe:animate-spin`。

### 首頁 1024 風險面板移到中欄

**Supersedes**: night-desk-report-workspace / 三欄工作台的斷點與欄寬（僅 1024–1179px 風險面板的位置；其他斷點與欄寬不變，規格以 MODIFIED「Three-column report workspace」同步）

`HomePage` 在 1024–1179px（`!isWideDesk && !isPhone && 寬度 ≥1024`，以 `useMediaQuery('(min-width: 1024px)')` 判斷）把 `RiskCatalystPanel` 放在中欄最後（報告分頁之後），右欄只留評分、關鍵價位、進場檢查；768–1023px（右欄是中欄下方的兩欄格）與 <768px 維持現狀；≥1180px 維持在左欄底部。驗收以 change 2 QA 用的同一份報告（`GET /api/v1/history` 最新一筆個股報告）在 1024×768 量測。

### 股票名稱改由 CSS 截斷

`HistoryListItem`、`StockBarItem`、`HomeStockWorkspace` 改為渲染完整名稱，由容器 `min-w-0 truncate` 截斷；被截斷時以既有 `Tooltip` 元件顯示全名（治理測試禁止原生 `title`），判斷依據為 `scrollWidth > clientWidth`（在 `ResizeObserver` 回呼中更新）。`utils/stockName.ts` 的 `truncateStockName`／`isStockNameTruncated` 在三個呼叫端都改掉後於收斂階段刪除（連同 `utils/__tests__/stockName.test.ts`）。

### 首頁左欄的小字、空狀態與無報告 h1

- 10px 文字全部改為 11px（`text-label`）：`StockBarItem` 的次數膠囊與時間、`HistoryListItem` 的次數膠囊、`HistoryList` 的「已到底」（同時去掉 `uppercase tracking-[0.2em]`）、`HomeStockWorkspace` 的欄標、`.history-batch-delete-button`（字 11px、高 24px）、`RunFlowGraph` 的 `text-[10px]`（SVG 文字）與 `text-[9px]`（縮放按鈕，高 18px 改 20px）。膠囊高度隨之由內容決定，不固定高度。
- 個股欄、今日、歷史清單的空狀態改 `DashboardStateBlock align="start"`。
- 首頁在沒有渲染 `ReportQuoteHeader` 時（無報告、載入中、大盤復盤）渲染 `<h1 className="sr-only">`，文字為 `layout.route.home.title`；有個股報告時沿用報告標題 h1，全頁仍只有一個 h1。
- `MarketReviewRegionSelector`：觸發鈕與選單選取項去掉 `bg-primary/10` 類填底與 `--primary` 字，選取改為 `Check` 圖示（`--foreground`）加 `aria-checked`；選單 `var(--radius)`、1px `--border`、`--card` 底，浮層保留陰影（浮層例外）。

### 持股風險旗標去掉重複徽章

`PortfolioRiskFlagRow` 刪除狀態徽章（狀態點已表達狀態），改為：狀態點＋名稱（左）、數值（右，`data-figure`）；只有 `warning`／`danger` 的列在名稱後加 12px 狀態字（「注意」「警示」，`--color-warning`／`--destructive` 字色，非填底），`success`／`neutral` 不加字；`neutral`（資料不足）的數值顯示 —。列的順序改為 danger → warning → success → neutral（同級維持原順序）。次行說明保留。這樣四列只有在真的有風險時才不同，不再是四個一樣的樣板。

### 治理測試擴充到工具頁與全站字級

`tests/ui_governance.test.ts`：

- 匯出 `TOOLS_GUARDED_PATHS`，規則重用 `researchAccentFillPattern`；路徑在各遷移任務完成時加入：`pages/StockScreeningPage.tsx`、`pages/BacktestPage.tsx`、`pages/SettingsPage.tsx`、`components/settings/`、`pages/AlertsPage.tsx`、`components/alerts/`、`pages/DataCenterPage.tsx`、`pages/TokenUsagePage.tsx`、`pages/LoginPage.tsx`、`pages/NotFoundPage.tsx`、`components/layout/RouteBoundary.tsx`、`components/market-review/`。
- 新增全站規則 `findSmallTextViolations(files)`：`src/` 內任何 `.tsx` 出現 `text-xxs`、`text-[Npx]`（N<11）、`text-[0.6Nrem]`（<0.6875rem）即報錯；`index.css` 內任何 `font-size` 小於 11px（含 `0.625rem`）即報錯。擴充階段先以「目前違規清單」作為允許集合（測試列出已知違規），每個遷移任務移除自己修掉的項目，收斂階段允許集合必須為空。
- 新增全站規則 `findDefaultEmptyStateCalls(files)`：多行解析每個 `<EmptyState …>` 開頭標籤，沒有 `variant="desk"` 即報錯；同樣以允許集合逐步清空。
- 新增 `tests/tools-pages-styles.test.ts`：`index.css` 中選擇器以 `.settings-`、`.backtest-`、`.login-` 開頭的規則，不得含 `--primary-subtle` 或 `hsl(var(--primary) /`，也不得含 `box-shadow` 非 `none` 的靜止陰影；夜盤區塊的 `--settings-surface*` 值不得含 `/`（不透明）。

### 擴充、遷移、收斂三階段

- **擴充**：uiText 鍵與 zh-TW 覆寫；`FigureStrip`、`StickyActionBar` 新介面、`DashboardStateBlock align`、`EmptyState titleAs`；治理輔助函式與允許集合。頁面不動。
- **遷移**：設定（儲存列 → 導覽與表面 → 各設定卡）、選股（頁首與熱點 → 結果表）、回測、警示、資料中心與用量、登入／404／錯誤、首頁左欄小項、首頁版面與持股；每批結束把路徑加入 `TOOLS_GUARDED_PATHS` 並從允許集合移除已修項目。
- **收斂**：刪 `MiniSparkline`、`getHotspotIcon` 色彩對照、`truncateStockName`、tailwind `fontSize.xxs`、`--backtest-border-cyan-soft`／`--backtest-bg-cyan-subtle`、`--login-accent-*`／`--login-brand-*`、`.backtest-force-btn.active` 中用到 `--backtest-*-cyan-*` 的規則；允許集合清空；`docs/CHANGELOG.md` 一行；全寬度驗收。

每一步結束時 `npm run lint`、`npm run build`、`npm test` 都通過。

### 若需要拆分

本 change 15 個任務（上限）。估計（未量測）最重的是 2.3（`LLMChannelEditor` 2672 行加 5 個設定元件）與 2.4／2.5（選股 2264 行）。若 2.3 在一個工作視窗內做不完，切成「`LLMChannelEditor`」與「其他設定卡」兩個任務並把 3.2 的驗收併入 3.1；若整體需要拆成兩個 change，切點是：**4a `night-desk-pages-settings`**＝1.1、1.2、2.1–2.3、2.10、2.11（設定與首頁／持股遺留），**4b `night-desk-pages-tools`**＝2.4–2.9（選股、回測、警示、資料中心、用量、登入、404、路由錯誤），兩者各自帶收斂與驗收任務；4b 依賴 4a 的擴充任務。

## 設計依據

| 決策 | 引用的 skill 規則 | 證據 |
|---|---|---|
| 頁名只在頂欄、頁內 sr-only h1、動作進插槽 | design-taste-frontend `references/app-screens.md` §4.3「Every screen has one h1」與頂欄命名頁面；§4.4「scope on the left…utility and refresh on the right」；impeccable `reference/clarify.md`「Say each idea once. If the heading already explains the state, the introduction should add new information or disappear」 | 六頁各有可見 h1 或 `PageHeader`，與頂欄頁名重複 |
| 表單送出（開始選股、執行回測）留在表單內 | app-screens §8.1「16px to the Save button」；§8.3「One filled primary per screen」 | 送出鈕與欄位分離會讓動作和輸入脫節 |
| 設定儲存列：可見、只有一個儲存模型、說明 disabled 原因 | app-screens §8.2「One save model per view…one Save per panel at the panel's bottom right. Never a mix of both on one view」；§8.1「Disabled controls stay legible and say why they are disabled」；impeccable `reference/clarify.md`「Success confirms the completed outcome…Routine success should be brief」 | `StickyActionBar` 零呼叫端；儲存鈕在頁首、捲動後看不到 |
| 儲存列在手機底部導覽上方、按鈕 44px | impeccable `reference/adapt.md`「Touch targets 44x44px minimum」；app-screens §12「touch targets at least 44px tall」 | `StickyActionBar` 既有 `bottom-[calc(4rem+…)]` |
| 分類導覽：直向清單左緣線、窄寬度底線分頁、隱藏捲軸 | app-screens §13 禁止「The accent on chrome: a tinted nav row with a left bar, coloured tab pills」（本 change 只留 1px 線、不填色）；§4.4「Underline tabs…always sit on a full-width 1px rule」；§12「tabs scroll sideways inside their own row, never the page」；impeccable `reference/operate.md`「Accent color used for primary actions, current selection, and state indicators only」 | `settings-nav-item-active` 填色、藍色 info 徽章、768 露出捲軸 |
| 設定表面不透明、統一圓角、去陰影與位移 | app-screens §13「Glows, glass, backdrop blur」禁止、「Opaque surfaces one tone step from the ground」；§9.4／§13「A border or a shadow, never both」；impeccable `reference/operate.md`「Motion conveys state, not decoration」 | 夜盤 `--settings-surface: hsl(0 0% 100% / 0.02)`；`rounded-[1.35rem]`、`hover:translate-y-[-1px]` |
| 熱點改排序清單、刪假走勢線與彩色圖示圓 | design-taste-frontend `SKILL.md` House rules「No icon-topped feature cards, no rows of identical cards」；app-screens §13「An icon in a coloured circle or tinted square on every KPI or card」「Sparklines on KPIs」「vanity figures」為禁止項；§6.1「Who ranks? A sorted horizontal bar list」；dataviz `references/anti-patterns.md`「Eight categorical hues when the story is one number」 | `MiniSparkline` 由 heatScore 推算曲線、`getHotspotIcon` 每類一色 |
| 表格：表頭無色帶、數字靠右等寬、缺值灰 —、無斑馬紋 | app-screens §7.2「No fill band」「Numeric headers are right-aligned and flush with their values」；§7.3「No zebra striping」；§7.4「Numbers right-aligned, in tabular figures」「A sign on every change」；§7.5「A missing value is a grey dash」 | 選股表頭 `bg-surface`、數字靠左；回測 `--` 缺值 |
| 表格不橫向捲動：平板 4–5 欄＋次行、手機兩行列 | app-screens §12「Tables become lists of two-line rows below about 640px…Fields move to line 2; they are never dropped…the page never scrolls sideways」「The tablet (641-1100px) is its own band…tables keep four or five columns with secondary fields as sublines」；impeccable `reference/adapt.md`「Tables: Transform to cards on mobile」（本 change 取 app-screens 的兩行列） | 六個 `min-w-[680–960px]` 與回測「可左右捲動」提示 |
| 回測、用量、資料中心統計改一條分隔條，主數字 30px | app-screens §5「The default is one container split by 1px dividers」「The answer figure leads…30-36px and at least 1.3 times its sibling figures」「No icon in a coloured circle…no tinted tile」；§12「KPIs: a divided container becomes a 2-column grid…let the last cell take the full width」；dataviz `choosing-a-form.md`「A handful of headline numbers → KPI row of stat tiles」 | 兩張 `PerformanceCard`、用量 `StatCard` 卡格 |
| 回測不新增圖表 | app-screens §6.1「When there are only a few numbers, draw no chart」；dataviz `choosing-a-form.md`「sometimes the right form is not a chart」 | 回測 API 回傳彙總比例與逐筆結果，無時間序列 |
| 用量比例條改真實比例、細、灰 | dataviz `marks-and-anatomy.md`「Meter: …the unfilled track is a lighter step of the same ramp」；app-screens §11「Limits and usage: a bar at the true ratio」；§7.9「Inline bars in a list are thin and grey unless they are the screen's main series」；dataviz 不可違反條「Text wears text tokens, never the series color」 | `bg-primary` 2px 高條、`Math.max(4, …)` 最短 4% |
| 期間切換改底線 | app-screens §13 禁止「coloured tab pills」；§4.4 underline tabs | `bg-primary-subtle` 選取膠囊 |
| 回測切換鈕改中性按下態並補 `aria-pressed` | impeccable `reference/operate.md`「Every interactive component has: default, hover, focus, active, disabled, loading, error」「Heavy color or full-saturation accents on inactive states」為禁止項；app-screens §13「a brand fill on every button」為禁止項 | `.backtest-force-btn.active` 用 `--primary-subtle` 底、沒有可及的按下狀態 |
| 空狀態靠左、說明下一步，取代看不見的虛線卡 | impeccable `reference/operate.md`「Empty states that teach the interface, not "nothing here."」；`clarify.md`「An empty state distinguishes first use, no results, filters, permissions, and failure. Explain the state and provide the next useful action」；app-screens §11「An empty section keeps its frame and its header and adds one sentence」 | 預設 `EmptyState` `border-border/60 bg-card/50` 虛線 |
| 錯誤畫面：說明失敗、提供復原 | impeccable `reference/clarify.md`「An actionable error answers: what failed; why, when known; how to recover」；app-screens §11 Error「One sentence saying what failed…and a Retry text button. The negative colour only on a small icon」 | `RouteBoundary` 置中卡、404 置中 8xl 數字 |
| 登入去裝飾 | design-taste-frontend `SKILL.md` House rules「No tiny uppercase letter-spaced labels」「No eyebrows…no pill badge above the headline」「No emoji, no gradient blobs, no decorative shapes」；impeccable `reference/operate.md`「No orchestrated page-load sequences」 | 120vh 圖示、視差、`V3.X QUANTITATIVE SYSTEM` 10px 膠囊 |
| 文字 ≥11px | app-screens §13「Small labels…Meta and axis text 11-12px. Nothing under 11px」；§7.6「nothing under 11px here」 | 10 處 10px／9px 文字與 `fontSize.xxs` |
| 名稱用 CSS 截斷、懸停看全名 | app-screens §7.4「Truncate to one line with an ellipsis; never break inside a word」「The identity column…is never the one cut off at desktop width」；impeccable `reference/harden.md`「Very long text (names, descriptions, titles)」與 Text Overflow & Wrapping | `truncateStockName` 固定 8／10／15 字 |
| 1024 風險面板移到中欄 | app-screens §12「two narrow panels stack once either would be under about 340px」「A right rail moves under the main column」；design-taste `SKILL.md` Space「No blank stretches」 | 右欄四個面板堆疊、中欄下方大片空白 |
| 持股風險旗標去重複徽章、只標示有風險的列 | app-screens §7.6「One status mark per row. A tag and a badge that say the same thing are flagged」；§11「Red is a signal, not a texture」；design-taste `SKILL.md`「no rows of identical cards」 | 四列都是點＋徽章＋值 |
| 首頁無報告時仍有 h1 | app-screens §4.3「Every screen has one h1」；design-taste `SKILL.md` §6.8「the first screen carries the page's title in an h1」 | 無報告時文件中 0 個 h1 |
| zh-TW「警示」 | ui-ux-designer 角色規範的台灣用語（本專案 `.claude/agents/ui-ux-designer.md` 語言規範）；impeccable `reference/clarify.md`「Write complete translatable messages」 | 導覽「告警」為中國大陸用語 |
| 既有功能全部保留 | impeccable `SKILL.md`「Refinement preserves」 | 稿子沒有畫這些頁 |

## Implementation Contract

**使用者看得到的行為**

- `/settings`（1440）：頂欄「設定」；左側 260px 分類清單（目前分類左緣藍線、計數為灰色數字）；右側各區塊面板。改任何欄位後，內容欄底部出現儲存列「1 項未儲存　重設　儲存設定」，捲到哪都看得到；按儲存後列顯示「已儲存」3 秒後消失；失敗時列上方出現錯誤與「重試儲存」。768：分類是一列底線分頁、沒有捲軸。390／360：分類底線分頁在自己那一列可滑動；儲存列貼在底部導覽上方，兩顆按鈕 44px；所有欄位寬度不超出畫面。
- `/screening`：頂欄「選股」與狀態點；熱點是一張排序清單（名次、名稱、強度、熱度），點一列成為篩選條件且左緣藍線；結果是表格（≥1180 全欄、平板 5 欄、手機兩行列），展開詳情在列下方。
- `/backtest`：參數面板（含「隔日驗證」「強制重跑」兩個中性切換鈕與「執行回測」）、兩條績效分隔條（勝率最大）、結果表（同上三段）。
- `/alerts`：頂欄「警示」（zh-TW）；建立規則面板、規則清單、觸發紀錄、通知嘗試四個面板。
- `/data`、`/usage`：頂欄「重新整理」；用量期間是底線分頁、呼叫類型是灰色細條與數字。
- 登入：一個面板，沒有背景大圖示與動畫。404：靠左面板「找不到這個頁面」與「回首頁」。
- 首頁 1024：風險面板在中欄底部；左欄名稱只在真的放不下時才截斷；沒有 10px 字；沒選報告時有 sr-only h1。持股：風險旗標只有有風險的列多一個狀態字。

**介面與資料形狀**

- `StickyActionBar` props：`{ children: React.ReactNode; className?: string; status?: React.ReactNode; error?: React.ReactNode; 'data-state'?: 'dirty' | 'saving' | 'error' | 'saved'; ariaLabel?: string }`。
- `FigureStrip` props：`{ items: Array<{ key: string; label: string; value: React.ReactNode; hint?: React.ReactNode; lead?: boolean }>; ariaLabel: string; className?: string }`；渲染 `<dl data-figure-strip>`，每格 `[data-figure-cell]`。
- `DashboardStateBlock` 新增 `align?: 'center' | 'start'`（預設 `center`）。
- `EmptyState` 新增 `titleAs?: 'h1' | 'h2' | 'h3'`（預設 `h3`）。
- `tests/ui_governance.test.ts` 匯出 `TOOLS_GUARDED_PATHS`、`findSmallTextViolations(files)`、`findDefaultEmptyStateCalls(files)`，兩個允許集合 `SMALL_TEXT_ALLOWED`、`DEFAULT_EMPTY_STATE_ALLOWED`（收斂後為空）。
- 各表欄位分配（識別欄｜平板保留欄｜手機第一行右側｜其餘移到次行）：
  - 選股結果：名稱＋代碼｜價格、漲跌幅、分數、風險｜分數｜名次、產業、排序依據、漲跌幅（手機）。
  - 回測結果：股票｜分析日、AI 預測、實際報酬、結果｜結果 Badge｜時段、方向是否命中、狀態。
  - 警示規則：名稱｜類型、標的、啟用、最後觸發｜啟用開關｜條件、通知渠道。
  - 觸發紀錄：規則名稱｜標的、觸發值、時間｜時間｜訊息。
  - 通知嘗試：渠道｜狀態、時間｜狀態｜錯誤訊息。
  - 資料集品質：資料集｜完整度、最後更新、狀態｜狀態｜來源、筆數。
  - 用量明細：時間｜模型、呼叫類型、token｜token｜輸入、輸出、耗時。
  實作時若某欄在現有表中不存在，以現有欄位為準並在任務備註記錄。
- 新增 uiText 鍵（zh 簡體原文／en；改完執行 `npm run i18n:zh-tw`；已存在的同義鍵優先沿用，以 `grep` 確認）：`settings.saveBar.label`（保存变更／Save changes）、`settings.saveBar.dirty`（`{count} 项未保存`／`{count} unsaved`）、`settings.saveBar.llmPending`（AI 通道有未保存的变更，请在 AI 通道区块保存／AI channel changes are saved in the AI channel section）、`settings.saveBar.saving`（保存中…／Saving…）、`settings.saveBar.saved`（已保存／Saved）、`settings.llm.enabledCount`（`{enabled}/{total} 已启用`／`{enabled}/{total} enabled`）、選股狀態字沿用 `StockScreeningPage` 既有的 `statusText`（來自 `locales/screening.ts`，不新增鍵）；回測空狀態說明（选择股票与日期后按「执行回测」。／Pick a stock and dates, then run the backtest.）加在 `locales/featureText.ts` 的 `BACKTEST_TEXT`；`notFound.title`（找不到这个页面／Page not found）、`notFound.description`（网址可能打错，或页面已移除。／The address may be wrong, or the page was removed.）、`notFound.home`（回首页／Go home）、`notFound.documentTitle`（找不到页面 - DSA／Not found - DSA）、`login.tagline`（Daily Stock Analysis，zh 與 en 同字）、持股風險旗標的狀態字（注意／Watch、警示／Alert；zh 原文寫「警示」）放在持股頁現有文案來源 `locales/featureText.ts` 的風險儀表文案物件中（鍵名依該物件慣例），改完執行 `npm run i18n:zh-tw`。zh-TW 覆寫：`layout.nav.alerts`、`layout.route.alerts.title`、`decisionSignals.sourceType.alert` → 警示。產生後逐一檢查本表新鍵的 zh-TW 值：「保存」須為「儲存」、「变更」須為「變更」、「页面」須為「頁面」、「网址」須為「網址」；不符者在 `ZH_TW_UI_TEXT_KEY_OVERRIDES` 加單鍵覆寫，不加片語覆寫（避免影響其他鍵）。

**失敗與退回**

- 設定載入失敗：沿用 `ApiErrorAlert`（內容欄頂部），儲存列不渲染。
- 儲存失敗：儲存列 `data-state="error"`，錯誤在列內，草稿保留；「重試儲存」沿用 `retry`。
- 只有 AI 通道有變更：儲存列說明並 disable「儲存設定」，不呼叫設定儲存 API。
- 選股熱點 API 失敗或為空：熱點面板內 desk 空狀態（沿用現有文案），結果區不受影響。
- 表格欄位缺值：一律 `--muted-text` 的「—」；數字非有限值（`Number.isFinite` 為否）視為缺值。
- 用量總 token 為 0：呼叫類型清單顯示 desk 空狀態，不畫空軌道。
- 名稱為空字串：顯示代碼。
- 路由錯誤：「重新載入」呼叫 `window.location.reload()`（沿用現狀），「回首頁」導到 `/`。

**驗收條件**（Quinn 以 Chrome DevTools 截圖加 `evaluate_script`；寬度 1440×900、1024×768、768×1024、390×844、360×780，夜盤與日盤各一次；不按會花錢或改資料的動作：不按「開始選股」「執行回測」「儲存設定」「分析」，儲存列以改一個欄位後觀察、再按「重設」還原；狀態涵蓋：設定「乾淨」「有 1 項變更」、選股「有熱點＋選取一個」「有結果＋展開一列」（用既有結果或 XHR 模擬）、回測「無結果」「有結果」（XHR 模擬）、警示「無規則」「有規則」、資料中心、用量「有資料」、登入、404、路由錯誤（以測試路由觸發）、首頁 1024「個股報告」、首頁「無報告」、持股「有風險旗標」）：

1. **無橫向捲動**：所有寬度與狀態 `document.documentElement.scrollWidth <= document.documentElement.clientWidth`；設定分類分頁列與表格容器自身也沒有 `scrollWidth > clientWidth` 的情形，唯一例外是 <1024px 設定分類分頁列（它在自身列內捲動，且 `getComputedStyle(el).scrollbarWidth === 'none'`）。
2. **頁名**：六個殼層頁各只有一個 `h1`、皆為 `sr-only`、文字等於頂欄頁名；頁面上沒有其他可見元素文字等於頁名；zh-TW 下 `/alerts` 的圖示軌與頂欄為「警示」，全站 zh-TW 產生檔的 `layout.nav.alerts`、`layout.route.alerts.title`、`decisionSignals.sourceType.alert` 為「警示」。404 的 h1 可見且只有一個；登入頁只有一個 h1。
3. **插槽**：`/data`、`/usage` 插槽內有「重新整理」且點擊會重新載入；`/screening` 插槽內有狀態點與狀態字；其他頁插槽為空；離開頁面後插槽為空；<768px 插槽控制項高 ≥44px。
4. **儲存列**：改一個欄位後 `[data-state="dirty"]` 出現、文字含「1 項未儲存」；捲到頁面最底與最頂時儲存列都在視窗內（`getBoundingClientRect().bottom <= innerHeight`）；390／360 時儲存列底緣在底部導覽頂緣之上 ≥8px、兩顆按鈕高 ≥44px；按「重設」後儲存列消失；最後一個欄位的底緣不被儲存列遮住（兩者矩形不相交）。
5. **分類導覽**：1440 目前項目左緣（inset box-shadow 或 border-left）為 `--primary`、其餘三邊不是、背景為 `--hover`，計數元素沒有 `bg-` 填色；768 與 390 為底線分頁，目前項目 `::after` 背景為 `--primary` 高 1px，分頁列 `scrollbarWidth === 'none'`，<768 每個分頁高 ≥44px。
6. **無強調色填底**：沿用 change 2 的探針（背景等於 `--primary`、`--primary-subtle`，或 RGB 同 `--primary` 而 alpha <1）；本 change 所有頁面與狀態計數為 0（primary 按鈕是反白中性色，不計入）。
7. **選取線**：選股熱點選取列、展開中的結果列、設定目前分類：左緣為 `--primary`、其他三邊不是、背景為 `--hover`。
8. **等寬數字**：所有 `[data-figure]` 的 `fontFamily` 以 `"IBM Plex Mono"` 開頭、`fontVariantNumeric` 含 `tabular-nums`；目視確認熱度、價格、漲跌幅、分數、勝率、報酬、token、次數、耗時、時間、分類計數、未儲存數都帶 `data-figure`。
9. **數字靠右**：每個表格的每個數字欄，表頭與該欄儲存格的右緣差 ≤1px。
10. **漲跌**：選股漲跌幅與回測報酬正值文字色為 `--market-up` 且以「+」開頭、負值為 `--market-down` 且以「−」開頭、0 為 `--muted-text`。
11. **分隔條**：回測兩條、用量一條各為一個 `[data-figure-strip]`；`lead` 格字級 30px 且為其他格的 ≥1.3 倍；390 時為兩欄、奇數尾格滿寬。
12. **比例條**：用量呼叫類型每列 `[data-bar]` 寬度百分比等於該類 token 占比（誤差 ≤0.5 個百分點），沒有任何列的條背景為 `--primary`；頁面上沒有寬度大於 0 而 token 為 0 的條。
13. **不是假資料**：`/screening` 沒有 `svg path` 以 `M2 35 C` 開頭（`MiniSparkline` 的路徑），也沒有每列一色的圖示圓。
14. **字級**：本 change 頁面、首頁與持股所有可見文字 `fontSize >= 11px`；`findSmallTextViolations` 允許集合為空。
15. **圓角與陰影**：所有元素 `borderTopLeftRadius` 為 0、≤6px，或 ≥ 元素高度一半（膠囊、圓點）；靜止狀態下除 Drawer、popover、tooltip、選單浮層外 `boxShadow === 'none'`；夜盤設定頁所有面板背景 alpha 為 1。
16. **空狀態**：本 change 頁面的空狀態 `data-variant="desk"`、`textAlign` 為 `left`／`start`、`borderStyle` 為 `solid`；首頁左欄空狀態 `textAlign` 為 `left`／`start`；`findDefaultEmptyStateCalls` 允許集合為空。
17. **首頁 1024**：以同一份個股報告，1024×768 時 `[data-desk-column="right"]` 的高度不超過 `[data-desk-column="center"]` 的高度；`RiskCatalystPanel` 在中欄內；1180 與 768 時位置與改版前相同。
18. **名稱截斷**：1440 左欄名稱「台積電」「Taiwan Semiconductor Manufacturing」各自完整顯示時 `scrollWidth <= clientWidth` 且文字無「.」結尾；放不下時以 CSS 省略號截斷並在 hover 與鍵盤聚焦時出現 Tooltip 全名。
19. **首頁 h1**：無報告與大盤復盤狀態文件中恰好一個 h1 且為 `sr-only`；個股報告狀態恰好一個 h1（報告標題）。
20. **持股旗標**：`[data-risk-flag]` 列內沒有 Badge 元素；只有 tone 為 warning／danger 的列有狀態字；列順序 danger → warning → success → neutral。
21. **鍵盤**：設定分類可 Tab 到並以 Enter 切換，切換後目前項目可見（不在分頁列可視範圍外）；選股熱點列可 Tab 並以 Enter／Space 切換 `aria-pressed`；表格展開按鈕可 Tab 並以 Enter 開合；儲存列按鈕可 Tab 到達。
22. **截圖**：存到 `.claude/reviews/ui-audit/<日期>/`（不入庫），每頁 5 寬度 × 2 主題，與 `c-night-desk-1440.png`／`c-night-desk-1440-light.png` 的面板、列、選取線、分頁底線樣式對照。

自動化測試（vitest）：`StickyActionBar.test.tsx`（status／error／data-state／aria-live）、`FigureStrip.test.tsx`（lead 字級 class、窄寬度兩欄與奇數尾格 class、`<dl>` 結構）、`DashboardStateBlock.test.tsx`（`align="start"` 與預設 class 不變）、`EmptyState.test.tsx`（`titleAs`）、`SettingsPage.test.tsx`（儲存列的六種狀態、sr-only h1、儲存與重設呼叫既有 handler）、`SettingsCategoryNav` 測試（`aria-current`、計數無 Badge）、`LLMChannelEditor.test.tsx`（計數文案走 uiText）、`StockScreeningPage.test.tsx`（熱點 `<ol>` 與 `aria-pressed`、沒有 sparkline、結果表數字 `data-figure`、窄寬度兩行列）、`BacktestPage.test.tsx`（兩個 `[data-figure-strip]`、兩個切換鈕 `aria-pressed` 隨點擊改變、空狀態 desk）、`AlertsPage.test.tsx`、`AlertRuleList.test.tsx`、`DataCenterPage.test.tsx`、`TokenUsagePage.test.tsx`（比例等於占比、無 4% 下限、期間底線）、`LoginPage.test.tsx`（無裝飾元素、仍可登入）、`RouteBoundary.test.tsx`、`HomePage.test.tsx`（1024 風險面板在中欄、無報告 sr-only h1）、`HistoryList.test.tsx`／`StockBarItem.test.tsx`（全名渲染）、`MarketReviewRegionSelector.test.tsx`、`PortfolioPage.test.tsx`（旗標列）、`ui_governance.test.ts`、`tools-pages-styles.test.ts`；最後 `npm run i18n:zh-tw -- --check`。

**範圍**

- **範圍內**：上述頁面與元件的外框、清單、表格、統計、空與錯誤狀態、手機版；設定儲存列；`FigureStrip`、`StickyActionBar`、`DashboardStateBlock`、`EmptyState` 的擴充；首頁與持股的遺留項目；zh-TW「警示」；相關 uiText 鍵；治理與樣式測試；`docs/CHANGELOG.md` 一行。
- **範圍外**：Non-Goals 所列；設定各欄位的驗證、預設值與 API；`LLMChannelEditor` 的通道模板與表單結構（只改容器、圓角、間距、計數字級）；警示規則表單的欄位與驗證；選股與回測的演算法與 API 參數。

## Risks / Trade-offs

- **[風險] `SettingsPage` 與 `LLMChannelEditor` 合計超過 4400 行，改版容易動到儲存與離開守門** → 遷移只改 JSX 結構與 class；`handleSaveConfig`、`resetAllDrafts`、`retry`、`onDirtyChange`、`onSavingChange`、`ConfirmDialog` 守門原樣保留；任務開始前先跑 `SettingsPage.test.tsx`、`LLMChannelEditor.test.tsx` 當基準。
- **[風險] 儲存列貼在內容欄底部，若內容欄比視窗短，列會停在內容結尾而非視窗底** → `sticky` 本來就是這個行為，且此時整頁都在視窗內、列可見；驗收第 4 條同時量頁頂與頁底。
- **[風險] 「已儲存」3 秒後自動消失是新的時間行為** → 只影響狀態文字，不影響資料；有 `aria-live` 宣告；測試以 fake timers 斷言。
- **[風險] 表格改為三段版型後，平板次行可能太長** → 次行一行截斷，完整值在展開或 Tooltip；以 768 與 1024 截圖確認。
- **[風險] 刪除熱點走勢線，使用者少一個「看起來有趨勢」的視覺** → 那條線不是資料；次行的趨勢分數與持續分數是真實值。
- **[風險] 允許集合讓治理測試在遷移期間通過，可能被忘記清空** → 收斂任務斷言兩個允許集合為空，且 3.1 的 grep 驗證。
- **[取捨] `EmptyState` 預設分支與 `PageHeader`、`StatCard` 在本 change 後已無呼叫端但仍存在** → 依路線圖由 change 5 刪除，避免本 change 擴大到元件庫清理。
- **[取捨] 寫死的簡體字串仍會出現在 zh-TW 介面**（例如警示表單、`LLMChannelEditor`「保存中...」） → 列入 zh cleanup change。
- **[取捨] 估計值**：「15 個任務可放在一個 change」「2.3 可在一個工作視窗完成」是依行數與 grep 命中數的估計，未量測；確認方式是實作 2.3 時是否需要壓縮上下文；若需要，依「若需要拆分」切開（只影響任務切分，不影響規格）。

## Migration Plan

1. 實作前以 `spectra list` 確認沒有其他進行中的 change 修改 `web-visual-theme`、`web-report-workspace`、`web-research-pages`。
2. 依 tasks.md 順序實作，每個任務結束 `npm run lint`、`npm run build`、`npm test` 通過。
3. 回滾：revert 本 change 的 commits。沒有後端、API、localStorage 鍵變更，不需資料遷移。

## Open Questions

- **回測要不要加權益曲線圖**：需要後端提供逐筆或逐日的累積報酬；本 change 不做，若要做另開 change 並同步 `backtest` 規格。
- **設定與 AI 通道是否要合併成一個儲存**：需要統一兩個 API 的驗證與回滾，屬行為變更，延後。
- **熱點強度是否要有色**：目前改為中性徽章；若使用者希望「強」用強調色，與選取色衝突，需另定 token。
