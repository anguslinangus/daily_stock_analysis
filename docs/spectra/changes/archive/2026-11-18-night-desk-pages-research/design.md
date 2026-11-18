## Context

路線圖 #3。change 1（`night-desk-foundation`）與 change 2（`night-desk-report-workspace`）皆已於 2026-11-18 封存，提供了本 change 要沿用的模式：`DeskPanel`（`--card`、6px、1px `--border`、無陰影、12px 標題）、`ReportTabs` 的 `::after` 1px 底線、`data-figure` 加 `font-mono`（輸出 tabular-nums）、`ShellSlotContext` 頂欄插槽（<768px 成為第二列）、`Drawer`（含 focus trap、`side="left"`）、每頁一組治理測試。以下現況皆於 2026-11-18 開原始碼確認：

- **`ChatPage.tsx`（1519 行）**：頁內 `<h1>` 含 ☰ 按鈕（`M4 6h16M4 12h16M4 18h16`）、`text-primary` 燈泡圖示、「问股」字樣與後端 Badge；下方 `chat.introDefault` 說明句。桌面對話清單是 `w-64 rounded-[1.25rem]` 欄；手機是自繪 `fixed inset-0` 遮罩加 `glass-card … shadow-2xl` 面板。訊息區外框 `bg-card/78 glass-card`。策略選擇：`MAX_SELECTED_SKILLS = 3`、`toggleSkillSelection` 加入或移除、「通用分析」是 `checked={selectedSkillIds.length === 0}` 的勾選框；`.chat-skill-checkbox:checked` 為 `--foreground` 填色加 `inset 0 0 0 2px --card`（方框中一個實心方塊，無打勾）。輸入框 placeholder 是寫死的簡體長句含 Enter 提示；`.input-surface` 字級 `text-sm`。載入中是 `border-primary border-t-transparent animate-spin` 圓圈。`index.css` 的 `.session-item.active` 為 `--primary` 32% 邊框加 `--primary-subtle` 底、hover 有 `translateY(-1px)`；`.chat-progress-item-thinking/tool/generating` 為 `--primary-subtle` 底；`.chat-bubble-*` 為 1rem 圓角。`ChatPage.test.tsx` 有「sends multiple selected skills in order」與「caps concrete skill selection at three…」。
- **`DecisionSignalsPage.tsx`（1633 行）**：`PageHeader`（`glass-panel-lg`）＋ eyebrow `decisionSignals.activeOnly`；一串 `Card`：股票脈絡、7 欄篩選表單、統計（`sm:grid-cols-2 xl:grid-cols-5` 卡片）、最新訊號、時間軸、清單（`DecisionSignalCard` 的 `xl:grid-cols-2` 卡片格）；詳細資料在 `Drawer max-w-3xl`。`DecisionSignalCard`（`DecisionSignalDisplay.tsx`）是 `rounded-2xl`，選取時 `border-primary bg-primary-subtle`；只有本頁與其測試使用它。`DecisionSignalProfileCalibration` 的選取膠囊 `border-primary/70 bg-primary/10`。
- **`DecisionSignalTimeline.tsx`**：recharts `ScatterChart`，點的顏色來自 `utils/decisionSignalTimeline.ts` 的 `getPointColor`（中性動作回傳 `hsl(var(--primary))`）；圖例是三個 `rounded-full` 色點，其中中性為 `bg-primary`，但點的形狀有圓形與菱形、還有虛線狀態環，色點與點不同形；提示框 `rounded-xl … shadow-card`。
- **`PortfolioPage.tsx`（2157 行）**：頁內 h1＋說明；帳戶工具列 `rounded-xl border-white/10 bg-white/[0.02]`；四張總覽卡；風險面板內 `PortfolioRiskFlagCard`（`rounded-xl`）與 `PortfolioExposureList`（比例條 `h-1.5 rounded-full bg-primary`）；持股表 `min-w-[860px]` 放在 `overflow-x-auto`，數字靠右但非等寬，損益已用 `text-market-up/down`；集中度是 recharts `PieChart` 加 `PIE_COLORS`（最大片 `--primary`，其餘 5 階灰）與預設 `Legend`。文案來自 `locales/featureText.ts`（已有 zh-TW 產生檔）。
- **`StockHistoryTrendDrawer.tsx`**：`MetricCard` 四格 `rounded-xl`；範圍按鈕選取態 `border-primary/50 bg-primary/10 text-primary`；標題前 `bg-primary/12 text-primary` 圖示方塊；表格表頭 `bg-background/35` 色帶；選取列 `bg-primary/10 ring-1 ring-primary/35`；「開啟」按鈕 `border-primary/35 bg-primary/8`。`tests/ui_governance.test.ts` 的 `HOME_GUARD_EXEMPT` 唯一一項就是這個檔案。
- **`MarketReviewReportView.tsx`**：`insightCards` 四張 `Card`，各有 `bg-hover` 圖示方塊＋`label-uppercase` 標籤＋缺值時的整句（如 `noRotationView`）；廣度四格各自一個框；每個 markdown 區塊標題前也有圖示方塊。
- **首頁無報告狀態**：`HomePage` 在中欄放 `flex h-full items-center justify-center` 的 `EmptyState`（`max-w-xl border-dashed`，含長條圖示）。`EmptyState`（common）預設 `border-dashed … text-center`，被 37 處（非測試）使用，含 change 4 範圍的頁面。
- **文案**：導覽 `layout.nav.decisionSignals`、`layout.route.decisionSignals.title`、`decisionSignals.title` 在 zh 為「AI 建议」，產生的 zh-TW 為「AI 建議」；`web-workbench-shell` 規格已寫明導覽項目是「決策訊號」。OpenCC 轉換會把「信号」轉為「訊號」（現有 `decisionSignals.emptyTitle` 已是「暫無決策訊號」）。ChatPage 大量簡體寫死字串（如「历史对话」「上下文压缩」「导出会话为 Markdown 文件」）。

## Design Source

- **來源**：Mira 的風格探索稿 `.claude/reviews/style-explore/20261117/c-night-desk.html`（2026-11-17，使用者同日選定 C 夜盤）與截圖 `c-night-desk-1440.png`、`c-night-desk-1440-light.png`、`c-night-desk-390.png`、`c-night-desk-390-full.png`、`c-night-desk-390-light.png`。稿子只畫了首頁；本 change 三頁沒有專屬稿，版面與元件規則由稿中首頁的面板、表格列與選取列推導，並以 change 2 已實作的元件為準。
- **快取**：`.spectra/design-cache/night-desk-pages-research/c-night-desk.html`（.gitignore 已排除 `.spectra/`）。
- **沿用的關鍵數值**（token 色值見 change 1 的 HSL 表，本 change 不新增 token）：

| 項目 | 數值（稿中出處） |
|------|------------------|
| 面板 | `--card` 底、6px（`--r`）、1px `--border`、靜止無陰影；標題 12px／500 `--muted-text`，內距 14px 16px 8px（同 `DeskPanel`） |
| 列 | 內距 8px 16px（`.hist a`）或 7px 16px（`.lv td`）；列與列之間上緣 1px 分隔（稿中 `--rule`，實作用 `--border`） |
| 選取列 | 左緣 1px `--accent`（`.hist a[aria-current]`、`.lv tr.now td` 的 `inset 1px 0 0`）；底色稿中為 `--sel-bg`，本 change 同 change 2 改為 `--hover` |
| 次行 | 12px `--faint`（`.hist small`）；附註 11.5px（`.lv small`）——本 change 下限 11px、次行 12–13px |
| 數字欄 | 最後一欄靠右（`.lv td:last-child`、`.hist .s`），等寬字（`--mono`） |
| 漲跌 | 夜盤 `--up:#3fb37f`／`--down:#e5566f`；日盤 `#14784a`／`#c42b3f`（即 `--market-up`／`--market-down`） |
| 寬度 | 左欄 264px（工作台格線第一欄），本 change 用於問股對話清單 |
| 圖示 | lucide outline：History（歷史對話）、Download（匯出會話）、SquarePen（新對話）、RefreshCw（重新整理）、Check（勾選）、SlidersHorizontal（手機策略收合鈕，沿用現狀） |

## Goals / Non-Goals

**Goals:**

- 三頁在 1440／1024／768／390／360、夜盤與日盤都是夜盤樣式：不透明面板、選取只用 1px `--primary` 線、無 `--primary`／`--primary-subtle`／部分透明 `--primary` 填底（集中度最大一列除外）、無靜止陰影、容器 `var(--radius)`、數字等寬帶 `data-figure`、綠漲紅跌、任何寬度不橫向捲動。
- 頁名只出現在頂欄；頁面動作進插槽；導覽改名「決策訊號」。
- 問股：對話清單面板與手機抽屜、策略複選的正確語意與外觀、窄螢幕輸入框、中性的訊息與進度。
- 決策訊號：表格列／兩行列表、選取線、時間軸不用選取色且圖例同形。
- 持股：總覽分隔條、持股表等寬右對齊與手機兩行列表、集中度排序橫條、曝險細條。
- 首頁收尾：歷史趨勢視圖、大盤復盤摘要、無報告的開始面板；移除 `StockHistoryTrendDrawer` 治理例外。
- 治理測試延伸到三頁與 `index.css` 的問股樣式區塊。

**Non-Goals:**

- 選股、回測、設定、告警、資料中心、用量、登入、404：路線圖 #4 `night-desk-pages-tools`。
- 刪除舊 token（`--chat-bubble-*`、`shadow-soft-card`、`--home-accent-*` 等）、`PageHeader` 元件本身、`EmptyState` 預設樣式改為 desk、全站禁止靜止陰影：路線圖 #5 `night-desk-contract`。本 change 只刪自己取代且已無人使用的程式（`DecisionSignalCard`、`PIE_COLORS` 與 `Pie` 用法、被取代的問股 CSS 規則）。
- 寫死的簡體字串全面清理（ChatPage、PortfolioPage 的「手工录入：…」、後端 `/api/v1/agent/skills` 的簡體策略名）：另開 zh cleanup change。本 change 只把「本來就要改寫的字串」（被移除的頁首、placeholder、策略選擇的新文字、送出鈕、頂欄按鈕）改走 uiText，其他保留原樣並在任務備註列出。
- 後端或 API 變更；策略選擇的數量上限與送出格式不變。
- 問股訊息的 markdown 排版（`.chat-prose`）只改容器，不改內文排版。

## Decisions

### 頁名只留在頂欄，頁內放 sr-only h1

頂欄的頁名是 `<p>`（`ShellHeader`），三頁目前各自又畫一個可見 h1，形成重複。改為：三頁拿掉可見 h1、eyebrow 與說明句（問股的 `chat.introDefault` 移到空狀態描述），各放一個 `<h1 className="sr-only">` 與頂欄同字，讓螢幕閱讀器與「每頁一個 h1」都成立。頁面動作用 `useShellSlot().setSlot(...)` 放進頂欄，`useEffect` 卸載時 `setSlot(null)`，與 `HomePage` 同一寫法。持股的帳戶、成本法、幣別是會改變全頁資料的篩選，不是動作，且在 768–1179px 頂欄放不下三個 select（估計值：三個 select 至少 3×140px，加頁名與時鐘超過 684px 內容寬；以 768 寬 `scrollWidth` 驗證），所以留在頁內第一列工具列。

替代方案：把 `ShellHeader` 頁名改成 h1。會讓首頁出現兩個 h1（首頁報告代碼已是 h1），也會影響 change 4 的頁面，不採用。

### 問股對話清單：264px 面板，手機改用共用抽屜

對話清單改為 `DeskPanel`（標題「歷史對話」，右側新對話改由頂欄提供，面板內不再有 + 圖示）。列：標題一行截斷；次行「{n} 則對話・{日期}」12px `--muted-text`，數字與日期帶 `data-figure`，日期用 `Intl.DateTimeFormat(language, {month:'2-digit', day:'2-digit'})`（目前寫死 `zh-CN`）。目前列：`aria-current="page"`、`--hover` 底、左緣 1px `--primary`；刪除鈕維持 hover／focus 顯示。移除 hover 位移（`transform`）。<768px：頂欄「歷史對話」按鈕開 `Drawer side="left"`（取代自繪遮罩與 `glass-card shadow-2xl`），選一個對話後關閉。

替代方案：手機改為「清單／對話」兩個畫面切換（app-screens §12「Several panes: one region at a time」）。需要新的返回導覽與捲動位置保存，且使用者多數時間在單一對話裡追問；抽屜已足夠，不採用。

### 策略選擇維持最多 3 個的複選，把語意與外觀做對

**這是對路線圖描述的更正**：路線圖寫「勾選框表現得像單選」，但程式（`MAX_SELECTED_SKILLS = 3`）、測試與 `agent-strategy-chat` 規格都是複選。看起來像單選的原因是：勾選態是方框中的實心方塊（`inset 0 0 0 2px --card`），沒有打勾；「通用分析」也是勾選框，勾它會清空其他項——這是單選鈕的行為。

新元件 `components/chat/ChatStrategyPicker.tsx`：

- `<fieldset>`＋`<legend>策略</legend>`；每個策略是原生 `input type="checkbox"`（保留鍵盤、表單語意），外觀以 `.chat-strategy-checkbox` 畫 14×14px、3px 圓角、1px `--input` 框；勾選時 `--foreground` 底，內含 lucide `Check` 10px、stroke 2、顏色 `--background`（以相鄰 `<svg aria-hidden>` 疊在框上，不用 `::after` 畫勾，避免依賴字型）。
- 狀態列：未選時「未選策略時使用通用分析」；有選時「已選 {n}/3」＋文字按鈕「清除」。「通用分析」不再是勾選框。
- 選滿 3 個時，未勾選的選項 `disabled`，並以 `aria-describedby` 指向可見提示「最多選 3 個」（只在選滿時顯示）。
- 策略說明：沿用現有懸停提示，並在選項取得鍵盤焦點時也顯示（目前只有 `onMouseEnter`）。
- <768px：收合按鈕（高 44px、`aria-expanded`、`aria-controls`）顯示目前選擇摘要，展開後為直向清單，每列高 44px。
- 元件介面：`{ skills: SkillInfo[]; selectedIds: string[]; max: number; onChange(ids: string[]): void; disabled?: boolean }`；`toggle` 的順序邏輯沿用 `ChatPage` 的 `toggleSkillSelection`（新增在尾端、移除保留其他順序）。

替代方案：改為單選 radio group（任務描述的預設）。會刪除「多策略彙整」（`agent-strategy-chat` 的「多策略彙整」需求）的入口，不採用；若使用者確實想要單選，是產品決策，需另開 change 修改 `agent-strategy-chat` 規格。

### 輸入框在 390／360 不截斷

截斷的原因是 placeholder 太長（含 Enter 提示）且 `text-sm`。改為：<768px placeholder「輸入代碼或問題」、字級 16px（避免 iOS 聚焦縮放，change 2 已在 `index.css` 加 <768px 文字欄位 16px 規則，確認 textarea 也套用）、最小高 44px；≥768px placeholder「例如：分析 600519，或問「台積電現在適合買進嗎？」」，Enter 提示改為輸入框下方 12px 說明（`aria-describedby`）。送出鈕用 `Button variant="primary"`（反白中性），拿掉多餘的 `btn-primary` class；<768px 高 44px。「上下文壓縮」列改用同一個中性勾選框，拿掉 `border-white/6 bg-surface/25` 框。驗收以 canvas `measureText` 量 placeholder 寬度。

### 訊息與進度改為中性

- 訊息泡泡：`var(--radius)`、1px `--border`、無陰影；使用者訊息 `--hover` 底、助理訊息 `--card` 底；沿用 `--chat-bubble-*` token 名稱但改指向中性值（token 刪除留給 change 5）。頭像圓圈（`shadow-sm`、「U」「AI」）移除，改為每則訊息上方 12px `--muted-text` 角色行（「你」「AI」），助理訊息角色行後接「・策略：{名稱}」與後端標記（沿用 Badge default 中性變體）。
- 思考步驟：`.chat-progress-item-*` 拿掉填底與彩色邊框，只留 6px 狀態點（執行中 `--secondary-text`、完成 `--success`、失敗 `--destructive`、略過 `--muted-text`）；工具耗時抽成靠右的等寬數字（`{duration}s`，`data-figure`），文字用文字 token。
- 等待回覆：轉圈換成三個 4px `--muted-text` 點，依序以 1.2s 週期改變不透明度（0.3→1），`prefers-reduced-motion: reduce` 時靜止；旁邊是目前階段文字。
- 「有新消息」：`--card` 底、1px `--border`、無陰影。
- 空對話：`EmptyState variant="desk"` 放在訊息區左上，標題「開始問股」、描述沿用 `chat.emptyDescriptionDefault`，快捷問題改為直向文字按鈕清單（每列 36px，<768px 44px），取代置中的膠囊。

### 決策訊號：卡片格改為表格列

新增 `components/decision-signals/DecisionSignalRows.tsx`，同時供「最新訊號」與主清單使用：

- ≥1180px：`<table>`，欄位 標的（名稱＋次行代碼）、動作、狀態、分數、信心、進場區間、停損、目標、建立時間。數字欄靠右、等寬、`data-figure`；表頭 12px `--muted-text`、無色帶；列高約 48px（兩行標的）、1px `--border` 分隔、無斑馬紋。動作與狀態沿用 `Badge`（中性與狀態變體，20px）。
- 768–1179px：保留 標的、動作（狀態 Badge 並排在動作旁）、分數、信心、建立時間 五欄；進場區間／停損／目標移到標的次行（12px 等寬）。
- <768px：`<ul>` 兩行列：第一行名稱（左）與動作（右）；第二行 13px `--muted-text`「代碼・狀態・分數・建立時間」。
- 整列是一個按鈕語意（`<tr>` 內第一格放 `<button>` 覆蓋整列，或 `<li><button>`），可及名稱沿用 `decisionSignals.viewDetailsFor`；開啟中的列 `aria-selected="true"`、`--hover` 底、左緣 1px `--primary`（`box-shadow: inset 1px 0 0 hsl(var(--primary))`，與稿中 `.lv tr.now td` 相同）。
- 理由、催化劑、觀察條件、風險、失效條件等長文只在詳細抽屜（`DecisionSignalDetails`，已全部顯示）；卡片上的這些文字區塊不搬到列上。

`DecisionSignalCard` 在收斂階段刪除（只有本頁與它的測試使用）。

替代方案：保留卡片、只換顏色與圓角。每張卡 300–400px 高，1440 寬一屏只看得到 4 張，掃不到分數與信心；路線圖指定本頁改表格。不採用。

### 決策訊號頁的其他區塊

- 股票脈絡、篩選、統計、最新訊號、時間軸、清單改為 `DeskPanel`；拿掉 `Card` 的 `label-uppercase` subtitle，說明句（若有用）放在面板標題下一行 13px `--secondary-text`。
- 統計：五個數字改為一個以 1px 分隔的條（`grid` 等寬欄），數值 20px 等寬；<768px 兩欄、奇數時最後一格滿寬。
- 篩選：≥1180px 一列；768–1179px 自動換行；<768px 收進「篩選」收合按鈕（44px，顯示已套用數量），清單第一列保持在首屏上 60% 內。
- 風格校準膠囊：選取態改為 `--foreground` 字＋底緣 1px `--primary`（`::after`），未選 `--secondary-text`，無填底、無彩色邊框。
- 股票脈絡的最近代碼膠囊 hover 由 `hover:border-primary/60 hover:text-primary` 改為 `hover:border-input hover:text-foreground`。
- 清單總數「共 {total} 筆」的數字帶 `data-figure`。

### 時間軸：中性動作用 `--foreground`，圖例與點同形

`getPointColor` 的中性分支改回 `hsl(var(--foreground))`（夜盤日盤都是最高對比的中性色，與漲綠跌紅可分）。圖例三項改由與點相同的 `TimelinePointShape` 縮小繪製（10px SVG：圓形看多、菱形防守、圓形中性，與 `getTimelinePointStyle` 的 `shape` 一致），不再用 `rounded-full` 色點。提示框 `var(--radius)`、1px `--border`、`--card` 底、無陰影，數字等寬。格線維持只畫橫線（現狀 `vertical={false}`）。

替代方案：中性用 `--muted-text`。會與「已結束」狀態（`--muted-text`）撞色，不採用。

### 持股：總覽分隔條、持股表等寬、手機兩行列表

- 帳戶工具列：一列 `DeskPanel`（無標題），三個 select 與既有按鈕；<768px 直向堆疊、每個 44px。
- 總覽：一個面板四格以 1px 分隔；總權益 30px／500 等寬為主數字，其他 20px；匯率狀態格保留 Badge 與「重新整理匯率」按鈕。<768px 兩欄。
- 風險旗標：`PortfolioRiskFlagCard` 改為面板內的列（狀態點＋名稱、右側數值等寬、次行說明），不再一張一框。
- 持股表：所有數字欄等寬、靠右、`data-figure`；表頭靠右對齊數字欄；未實現損益加正負號（負號 U+2212，與 change 2 一致）；零與缺值 `--muted-text`（缺值 —）。移除 `min-w-[860px]` 的橫向捲動：≥768px 為表格（768–1179px 把「帳戶」移到代碼次行），<768px 為兩行列表（第一行代碼與市值、第二行 13px「數量・現價・損益・報酬率」，列尾保留原有動作）。

### 集中度改為排序橫條，曝險改為細條

新增純函式 `utils/allocation.ts` 的 `buildAllocationRows(items: {name: string; value: number}[], maxRows = 6, otherLabel = 'Other'): AllocationRow[]`（`AllocationRow = { name: string; weightPct: number; isOther: boolean }`）：依權重遞減排序；超過 `maxRows` 時取前 `maxRows`，其餘加總成名稱為 `otherLabel` 的一列（`isOther: true`，放最後）；權重非有限數視為 0；不重新正規化（輸入已是百分比）。新增 `components/common/AllocationBarList.tsx`：`{ rows: AllocationRow[]; emphasis?: 'largest' | 'none'; barHeight?: 4 | 6; ariaLabel: string }`；每列名稱靠左、百分比（一位小數）靠右等寬，名稱下方 `--hover` 軌道上的條寬＝權重％（夾在 0–100），`emphasis="largest"` 時第一列（非「其他」）用 `--primary`、其餘 `--muted-text`；權重 0 不畫條；整體是 `role="list"`。集中度用 6px＋`largest`；曝險清單用 4px＋`none`。拿掉 recharts `PieChart`、`Pie`、`Cell`、`Legend` 與 `PIE_COLORS`；範圍、告警、Top1 權重三行說明保留在列表下方。

替代方案：保留圓餅只換色。dataviz `choosing-a-form.md`「Part-to-whole – which bar」：要比較或排序各部分、或超過 6 部分時用排序橫條；圓餅用於比較相近數值列為反模式（`anti-patterns.md`）。產業權重常彼此接近且超過 6 類，不採用。

### 歷史趨勢視圖套用首頁規則並移除治理例外

`StockHistoryTrendDrawer`：標題去掉 `bg-primary/12` 圖示方塊；四個 `MetricCard` 改為一個分隔條面板（數字等寬）；範圍按鈕改為與 K 線範圍切換同樣的底線控制（`::after` 1px `--primary`）；表格表頭去色帶、數字欄靠右等寬、漲跌幅帶號著色；選取列 `aria-selected`＋`--hover`＋左緣 1px 線（取代 `bg-primary/10 ring-primary/35`）；「開啟」改為 `Button variant="secondary" size="xsm"`。刪除 `HOME_GUARD_EXEMPT` 中這一項（集合留空後一併刪除常數）。

### 大盤復盤摘要與首頁開始面板

- 復盤摘要：四張 `insightCards` 卡改為一個 `DeskPanel`「復盤摘要」，內為 `<dl>` 四列（標籤 12px `--muted-text`、值 14px 四行截斷）；市場情緒改用 `ScoreSegmentBar` 與 `58 /100` 等寬數字；缺值顯示 —（拿掉 `noReviewSummary`／`noRotationView` 等缺值句的使用，鍵保留給 change 5 清理）。廣度四格改為一個分隔條，數值等寬。各 markdown 區塊與「結構化市場資料」的標題前移除圖示方塊；`label-uppercase` 不再出現在本檔。
- 開始面板：`EmptyState variant="desk"`，標題沿用 `home.startAnalysisTitle`（開始分析），描述改為新鍵 `home.startAnalysisHint`「在上方輸入股票代碼或名稱，按「分析」產生報告。」，動作「輸入代碼」呼叫 `HomeAnalysisBar` 公開的 focus（以 `ref` 或 `ShellSlotContext` 旁的 `focusStockSearch` 回呼；實作取最小改動者，介面見 Implementation Contract）；有歷史時列出最近 5 筆（沿用 `CompactHistoryList` 的資料來源與點擊行為，數量參數化）。不再垂直置中、不用虛線。

### EmptyState 以新變體擴充

`EmptyState` 新增 `variant?: 'default' | 'desk'`，預設 `default` 的 class 完全不變；`desk` 為 `rounded-[var(--radius)] border border-border bg-card px-4 py-4 text-left`、標題 14px／600、描述 13px `--secondary-text`、動作列靠左，忽略 `icon`，根元素帶 `data-variant`。本 change 遷移三頁與首頁的空狀態；change 4 遷移其餘頁面；change 5 決定是否改為預設並刪除舊樣式。

### 治理測試的擴充方式

`tests/ui_governance.test.ts`：把 `findHomeAccentFillViolations` 一般化為 `findAccentFillViolations(files, { guardedPaths, pattern, exempt })`，首頁沿用原規則（原匯出函式保留為包裝，既有測試不變）；新增研究頁規則：路徑 `pages/ChatPage.tsx`、`pages/DecisionSignalsPage.tsx`、`pages/PortfolioPage.tsx`、`components/chat/`、`components/decision-signals/`，樣式 `(?<!after:)(?<!before:)\bbg-primary\b|\baccent-primary\b|\bring-primary\b|\bborder-primary\/\d+|\brounded-(xl|2xl|3xl)\b|\brounded-\[(?!var\(--radius\))|\bglass-(card|panel)|\bshadow-(sm|md|lg|xl|2xl|card|soft-card)\b`。每個遷移任務在該頁乾淨後把路徑加入清單（擴充階段先加入空清單與輔助函式的單元測試）。新增 `tests/research-pages-styles.test.ts`：解析 `index.css` 中選擇器以 `.chat-`、`.session-item`、`.quick-question`、`.skill-desc` 開頭的規則，斷言沒有 `--primary-subtle` 也沒有 `hsl(var(--primary) /`。

### 擴充、遷移、收斂三階段

- **擴充**：共用元件（`EmptyState` desk、`AllocationBarList`＋`buildAllocationRows`）、`ChatStrategyPicker`、`DecisionSignalRows`、治理輔助函式、uiText 鍵與導覽改名。舊頁面不動。
- **遷移**：問股（外框與清單 → 輸入與策略 → 訊息與進度）、決策訊號（清單列 → 其他區塊與時間軸）、持股（外框與表格 → 圖表）、首頁（歷史趨勢 → 復盤摘要與開始面板）；每批結束把該頁加入治理清單。
- **收斂**：刪 `DecisionSignalCard`、`PIE_COLORS`／`Pie`、被取代的問股 CSS、`HOME_GUARD_EXEMPT`；`docs/CHANGELOG.md` 一行；全寬度驗收。

每一步結束時 `npm run lint`、`npm run build`、`npm test` 都通過。

## 設計依據

| 決策 | 引用的 skill 規則 | 證據 |
|------|-------------------|------|
| 頁名只在頂欄、頁內 sr-only h1 | design-taste-frontend `references/app-screens.md` §4.3「Every screen has one h1」「a breadcrumb or the top bar names the page」；§3.3「A top bar must hold something real」 | 頂欄已顯示「問股」，頁內又一個 24px h1 |
| 頁面動作進頂欄，持股篩選留頁內 | app-screens §4.3「Right of the title: actions only when they are real」；§4.4「Order: scope on the left…utility and refresh on the right」 | 匯出、新對話、重新整理是動作；帳戶／成本法／幣別是範圍 |
| 已選對話與訊號列只用左緣線 | app-screens §13 禁止「The accent on chrome: a tinted nav row with a left bar」；§7.8「Hover and selected: a 1px outline…」；impeccable `reference/operate.md`「Accent color used for primary actions, current selection, and state indicators only」 | `.session-item.active` 的 `--primary-subtle` 底、`DecisionSignalCard` 的 `bg-primary-subtle` |
| 策略選擇用 fieldset＋真勾選框＋計數 | impeccable `reference/operate.md`「Reinventing standard affordances for flavor (…weird form controls…)」為禁止項、「Every interactive component has: default, hover, focus, active, disabled…」；design-taste-frontend `SKILL.md` Components「A control explains how to use it by its form…A limit that remains…stays visible beside the field and is tied to it with aria-describedby」 | 勾選態無打勾、「通用分析」是會清空他項的勾選框 |
| 手機輸入 16px、44px、短 placeholder、Enter 提示另列 | impeccable `reference/clarify.md`「placeholders are examples, not labels」「Helper text answers an implicit question」；`reference/adapt.md`「Touch targets 44x44px minimum」；app-screens §12「touch targets at least 44px tall」 | 390px placeholder 被截斷 |
| 思考步驟去填底、狀態點只表狀態 | app-screens §9.3「Accent on data only, or on one selected state」；§7.6「Neutral states are monochrome」；impeccable `operate.md`「Heavy color or full-saturation accents on inactive states」為禁止項 | `.chat-progress-item-thinking` 的 `--primary-subtle` 底 |
| 等待用三點而非轉圈；減少動態時靜止 | impeccable `operate.md`「Motion conveys state, not decoration」「150–250 ms on most transitions」；`clarify.md`「Loading text names the real operation…never invent progress」 | 目前 `border-primary` 轉圈 |
| 空狀態靠左、說明下一步、不用虛線置中卡 | impeccable `operate.md`「Empty states that teach the interface, not "nothing here."」；`onboard.md` Empty State Design「What will be here / How to get started」；app-screens §11「An empty section keeps its frame and its header and adds one sentence」「First run: keep the frame and the title, and put the first action where the data will appear」 | 首頁與問股置中虛線卡 |
| 訊號改表格、數字等寬靠右、無色帶表頭 | app-screens §7.2「No fill band」「Numeric headers are right-aligned」；§7.3「No zebra striping」；§7.4「Numbers right-aligned, in tabular figures」；§13「Left-aligned numbers, proportional figures in columns」為禁止項 | 卡片格每屏約 4 張，分數夾在卡片中 |
| 平板保留 5 欄、次要欄位成次行；手機兩行列 | app-screens §12「Tables become lists of two-line rows below about 640px…Fields move to line 2; they are never dropped」「The tablet (641-1100px) is its own band…tables keep four or five columns with secondary fields as sublines」 | 持股表 860px 最小寬橫向捲動 |
| 統計與總覽改為一個分隔條、總權益為主數字 | app-screens §5「The default is one container split by 1px dividers」「The answer figure leads…30-36px and at least 1.3 times its sibling figures」「No icon in a coloured circle」；§12 KPIs「a 2-column grid…let the last cell take the full width」 | 四張獨立卡、五張統計卡 |
| 損益帶號、零與缺值灰色 | app-screens §7.4「A sign on every change」；§7.5「A missing value is a grey dash; a real zero is printed」；§5 Deltas「Zero or undefined change is grey」 | 現況 0 已灰，但缺值與符號不一致 |
| 集中度圓餅改排序橫條、最多 6 列＋其他 | dataviz `references/choosing-a-form.md`「Part-to-whole – which bar: Ranked horizontal bars…largest first…one hue」與「fold a tail…into Other」；`references/anti-patterns.md`「A donut/pie for comparing close values」；dataviz 不可違反條「A 9th series…folds into Other」；app-screens §6.1「Who ranks? A sorted horizontal bar list」 | 6 色圓餅＋recharts 預設圖例 |
| 只有最大一列用選取色、其餘灰 | dataviz `choosing-a-form.md`「One series is the point, rest are context: emphasis (highlight one, gray the rest)」；app-screens §6.4「the one hue…goes on the screen's main data element」；§7.9「Inline bars in a list are thin and grey…top item in ink」 | 集中度是本頁的主要圖表；曝險清單是次要，故全灰 |
| 曝險細條 4px、無選取色 | app-screens §7.9「Inline bars in a list are thin and grey unless they are the screen's main series: 2-3px at most」（本設計取 4px 以配合 change 2 分段條 6px 的比例，屬刻意偏離 1px，以截圖確認不搶過數字）；dataviz `marks-and-anatomy.md`「Meter… the unfilled track is a lighter step」 | `bg-primary rounded-full` 1.5 高條 |
| 時間軸中性不用選取色、圖例與點同形 | dataviz 不可違反條「Status colors are reserved」與「Text wears text tokens」；app-screens §6.4 Legends「Every swatch is the mark it explains, scaled down」；§13「one subject in two hues」 | 中性點與圖例 `bg-primary`；圖例圓點與菱形點不同形 |
| 提示框純框無陰影 | app-screens §6.4「Tooltips are bare text or a plain box without an arrow」；§13 Shadows 只給浮層——本 change 取更嚴格的無陰影，與 change 2 K 線提示框一致 | 時間軸提示框 `shadow-card` |
| 復盤摘要四卡改一面板、去圖示方塊與大寫標籤、缺值用 — | app-screens §13 禁止「An icon in a coloured circle or tinted square on every KPI or card」「Icons in boxes repeated down a list」；§13 Small labels「At most one tracked uppercase label on a screen」；§11「Missing or not applicable is a grey dash」；design-taste-frontend `SKILL.md` House rules「No icon-topped feature cards, no rows of identical cards」 | 四張「圖示＋LABEL＋暫無…」卡 |
| 歷史趨勢範圍用底線、指標改分隔條 | app-screens §4.4「Underline tabs…always sit on a full-width 1px rule」；§13 禁止「coloured tab pills」；§5 分隔條 | `bg-primary/10` 範圍膠囊、四張 MetricCard |
| 容器 6px、無靜止陰影、無玻璃 | app-screens §9.4「Radius is bimodal…Controls follow the cards」「A border or a shadow, never both」；§13「Glows, glass, backdrop blur」為禁止項 | 三個頁面檔 `rounded-xl` 共 36 處；含 `components/decision-signals/` 與 `StockHistoryTrendDrawer` 另有 19 處 `rounded-xl`、`rounded-2xl` 共 4 處；`ChatPage` 用 `glass-card` 2 處（grep 計數，2026-11-18） |
| 篩選在手機收合、清單首列在首屏上 60% | app-screens §12「Filters collapse into one row of chips or a Filters sheet…The first list row starts in the top 60% of the phone screen」 | 決策訊號 7 欄篩選在 390 會堆成 7 列 |
| 既有功能全部保留（匯出、上下文壓縮、自選、校準、匯率重整等） | impeccable `SKILL.md`「Refinement preserves」 | 稿子沒有畫這三頁 |

## Implementation Contract

**使用者看得到的行為**

- 1440×900 打開 `/chat`：頂欄是「問股」、匯出會話（有訊息時）、新對話、時鐘、語言、主題；左側 264px「歷史對話」面板，目前對話左緣一條藍線；右側對話面板，底部是策略 fieldset（「策略」「已選 1/3」「清除」與勾選框）、上下文壓縮、輸入框與反白「送出」。390：頂欄第二列是「歷史對話」按鈕、匯出、新對話；策略收合成一顆 44px 按鈕；輸入框 placeholder「輸入代碼或問題」完整可見。
- `/decision-signals`：導覽與頂欄都是「決策訊號」；頂欄插槽有「重新整理」；內容是股票脈絡、篩選、統計條、最新訊號列、時間軸、訊號表格；點一列開右側詳細抽屜，該列左緣藍線。390：篩選收成一顆按鈕，訊號是兩行列。
- `/portfolio`：第一列帳戶工具列；總覽分隔條（總權益最大）；風險面板（旗標列＋曝險細條）；持股表（數字等寬靠右、損益帶號）；集中度排序橫條（最大一列藍、其他灰、超過 6 項有「其他」）。390／360：持股是兩行列，無橫向捲動。
- 首頁：歷史趨勢視圖沒有任何藍色色塊；大盤復盤是一個「復盤摘要」面板；沒有報告時中欄左上是「開始分析」面板與最近 5 筆。

**介面與資料形狀**

- `ChatStrategyPicker` props：`{ skills: SkillInfo[]; selectedIds: string[]; max: number; onChange: (ids: string[]) => void; disabled?: boolean }`。
- `DecisionSignalRows` props：`{ items: DecisionSignalItem[]; selectedId?: number | null; onSelect: (item: DecisionSignalItem) => void; 'data-testid'?: string }`。
- `utils/allocation.ts`：`buildAllocationRows(items: Array<{ name: string; value: number }>, maxRows?: number): AllocationRow[]`；`AllocationRow = { name: string; weightPct: number; isOther: boolean }`；「其他」列的名稱由呼叫端傳入 uiText `common.other` 的值（若不存在則新增，zh「其他」／en「Other」）。
- `AllocationBarList` props：`{ rows: AllocationRow[]; emphasis?: 'largest' | 'none'; barHeight?: 4 | 6; ariaLabel: string }`。
- `EmptyState` props 新增 `variant?: 'default' | 'desk'`。
- 首頁搜尋聚焦：`HomeAnalysisBar` 以 `forwardRef` 或 `onRegisterFocus` 暴露 `focusSearch(): void`，`HomePage` 傳給開始面板；行為等同點擊頂欄搜尋框。
- `utils/decisionSignalTimeline.ts`：`getPointColor` 中性分支回傳 `hsl(var(--foreground))`；匯出 `TimelinePointShape` 供圖例重用（或新增 `TimelineLegendSwatch` 以同一 style 物件繪製）。
- `tests/ui_governance.test.ts`：匯出 `findAccentFillViolations(files, rule)` 與 `RESEARCH_GUARDED_PATHS`；`findHomeAccentFillViolations` 保留同簽名。
- 新增 uiText 鍵（zh 簡體原文／en；改完執行 `npm run i18n:zh-tw`）：`layout.nav.decisionSignals`、`layout.route.decisionSignals.title`、`decisionSignals.title` 改為「决策信号」／「Signals」；`chat.historyButton`（历史对话／Chat history）、`chat.exportSession`（导出会话／Export chat）、`chat.newChat`（新对话／New chat）、`chat.sessionMeta`（`{count} 则对话・{date}`／`{count} messages · {date}`）、`chat.strategy.legend`（策略／Strategies）、`chat.strategy.general`（未选策略时使用通用分析／No strategy selected: general analysis）、`chat.strategy.count`（已选 {count}/{max}／{count}/{max} selected）、`chat.strategy.clear`（清除／Clear）、`chat.strategy.limit`（最多选 {max} 个／Up to {max}）、`chat.strategy.label`（策略：{name}／Strategy: {name}）、`chat.inputPlaceholder`（例如：分析 600519，或问「台积电现在适合买进吗？」／e.g. Analyze AAPL, or ask "Is TSMC a buy now?"）、`chat.inputPlaceholderShort`（输入代码或问题／Ticker or question）、`chat.inputHint`（Enter 送出，Shift+Enter 换行／Enter to send, Shift+Enter for a new line）、`chat.send`（送出／Send；zh 原文直接寫「送出」，避免 OpenCC 轉成「發送」）、`chat.roleUser`（你／You）、`chat.roleAssistant`（AI）、`chat.emptyTitle`（开始问股／Start asking）、`decisionSignals.filters`（筛选／Filters）、`decisionSignals.filtersApplied`（已套用 {count} 项／{count} applied）、`marketReview.summaryTitle`（复盘摘要／Review summary）、`home.startAnalysisHint`（在上方输入股票代码或名称，按「分析」产生报告。／Enter a ticker or name above and press Analyze.）、`home.focusSearch`（输入代码／Enter a ticker）、`common.other`（其他／Other，若已存在則沿用）。已存在的同義鍵優先沿用，實作時以 `grep` 確認。

**失敗與退回**

- `/api/v1/agent/skills` 失敗或回傳空：策略 fieldset 不渲染（現狀），送出不帶 `skills`，狀態不變。
- 舊對話的 `selectedSkillIds` 超過 3 個（理論上不會）：沿用 `normalizeSelectedSkillIds` 截為前 3 個。
- 決策訊號欄位缺值：一律 `--muted-text` 的「—」；信心 >1 時視為百分比（沿用 `formatConfidence`）。
- 集中度資料全為 0 或空：顯示 desk 空狀態（沿用 `noConcentrationTitle`／`noConcentrationDescription`），不畫空軌道。
- 持股價格缺失：現價格顯示既有的 `getPositionPriceLabel` 文字（警示色），損益為 —。
- 首頁無歷史：開始面板只有說明與「輸入代碼」，不顯示空清單。

**驗收條件**（Quinn 以 Chrome DevTools 截圖加 `evaluate_script`；寬度 1440×900、1024×768、768×1024、390×844、360×780，夜盤與日盤各一次；狀態涵蓋：問股「無對話」「有對話＋已選 2 策略」「回覆中」；決策訊號「無訊號」「有訊號＋選取一列＋抽屜開啟」；持股「無帳戶」「有持股＋集中度 >6 類」；首頁「無報告」「歷史趨勢開啟」「大盤復盤報告」）：

1. **無橫向捲動**：所有寬度與狀態 `document.documentElement.scrollWidth === innerWidth`。
2. **頁名**：三頁各只有一個 `h1`、皆為 `sr-only`、文字等於頂欄頁名；頁面上沒有其他可見元素文字等於頁名（頂欄除外）；`/decision-signals` 頂欄與圖示軌皆為「決策訊號」，全頁沒有「AI 建議」。
3. **頂欄插槽**：`/chat` 有訊息時插槽內有「匯出會話」「新對話」；390 時另有「歷史對話」且三者高 ≥44px；`/decision-signals` 插槽內有「重新整理」；`/portfolio` 插槽為空；離開頁面後插槽為空。
4. **無強調色填底**：沿用 change 2 的探針（元素背景等於 `--primary`、`--primary-subtle`，或 RGB 與 `--primary` 相同而 alpha <1）；三頁所有狀態計數為 0，持股頁唯一例外是 `[data-allocation-row]:first-child [data-bar]`；首頁三種狀態（含歷史趨勢開啟並選取一列）計數為 0。
5. **選取線**：目前對話列、開啟中的訊號列、歷史趨勢選取列：左緣（border-left 或 inset box-shadow）顏色等於 `--primary`，其他三邊不是，背景等於 `--hover`。
6. **策略**：fieldset 的 legend 為「策略」；勾選 3 個後顯示「已選 3/3」、其餘 checkbox `disabled` 且 `aria-describedby` 指向「最多選 3 個」；按「清除」後顯示「未選策略時使用通用分析」；勾選框 `getComputedStyle` 背景等於 `--foreground` 且旁有 `svg`；送出請求的 `skills` 順序與勾選順序相同（Network 面板確認）。
7. **輸入框**：360 與 390 時 textarea `fontSize === '16px'`、高 ≥44px；以 canvas `measureText` 量 placeholder 寬度 ≤ `clientWidth − paddingLeft − paddingRight`；768 以上有 `aria-describedby` 指向的 Enter 提示。
8. **進度**：回覆中的三點存在；DevTools 開啟 `prefers-reduced-motion: reduce` 後三點 `animationName === 'none'`；思考步驟列背景皆為透明。
9. **等寬數字**：三頁所有 `[data-figure]` 的 `fontFamily` 以 `"IBM Plex Mono"` 開頭、`fontVariantNumeric` 含 `tabular-nums`；目視確認對話數與日期、耗時、分數、信心、價格、時間、持股數字、總覽、集中度百分比都帶 `data-figure`；三頁沒有文字元素字級 <11px。
10. **數字靠右**：訊號表與持股表的每個數字欄，表頭與該欄儲存格的右緣差 ≤1px。
11. **損益**：持股表正值文字色等於 `--market-up` 且以「+」開頭、負值等於 `--market-down` 且以「−」開頭、零等於 `--muted-text`。
12. **集中度**：8 類資料時 `[data-allocation-row]` 為 7 列、最後一列為「其他」且百分比等於後兩類之和；只有第一列條背景等於 `--primary`；頁面上沒有 `.recharts-pie` 元素。
13. **時間軸**：沒有點或圖例色塊的 fill／stroke 等於 `--primary`；中性圖例色塊 fill 等於中性點 fill；提示框 `boxShadow === 'none'`。
14. **圓角與陰影**：三頁與歷史趨勢視圖內所有元素 `borderTopLeftRadius` 為 0、≤6px，或 ≥ 元素高度一半（膠囊、按鈕）；靜止狀態下除 Drawer、popover、tooltip 外 `boxShadow === 'none'`。
15. **空狀態**：三頁的空狀態與首頁開始面板 `data-variant="desk"`、`textAlign` 為 `left`／`start`、`borderStyle` 為 `solid`；首頁開始面板的 top 與中欄 top 差 ≤ 16px（未垂直置中）；按「輸入代碼」後 `document.activeElement` 是頂欄「股票代碼」輸入。
16. **鍵盤**：問股抽屜可 Tab 循環、Esc 關閉並把焦點還給「歷史對話」；訊號列可用 Tab 到達並以 Enter 開抽屜；策略說明在 Tab 聚焦時出現。
17. **截圖**：存到 `.claude/reviews/ui-audit/<日期>/`（不入庫），三頁各 5 寬度 × 2 主題，與 `c-night-desk-1440.png`／`c-night-desk-1440-light.png` 的面板、列、選取線樣式對照。

自動化測試（vitest）：`EmptyState.test.tsx`（預設 class 不變、desk 變體）、`allocation.test.ts`（規格範例表）、`AllocationBarList.test.tsx`、`ChatStrategyPicker.test.tsx`（規格「Selection states」表、清除、上限 disabled 與 aria-describedby、焦點顯示說明）、`DecisionSignalRows.test.tsx`（欄位、缺值 —、選取 `aria-selected`、Enter 開啟、規格「Figure formatting」表）、`decisionSignalTimeline` 既有測試更新（中性色）、`DecisionSignalTimeline.test.tsx`（圖例同形）、`ChatPage.test.tsx`（插槽、sr-only h1、抽屜、多策略送出順序不變）、`DecisionSignalsPage.test.tsx`、`PortfolioPage.test.tsx`（損益符號與顏色 class、集中度列數、無 Pie）、`StockHistoryTrendDrawer.test.tsx`、`MarketReviewReportView.test.tsx`、`HomePage.test.tsx`（開始面板與聚焦）、`ui_governance.test.ts`、`research-pages-styles.test.ts`；最後 `npm run i18n:zh-tw -- --check`。

**範圍**

- **範圍內**：上述三頁的外框、清單、表格、圖表、空狀態、手機版；`ChatStrategyPicker`、`DecisionSignalRows`、`AllocationBarList`、`buildAllocationRows`、`EmptyState` desk 變體；歷史趨勢視圖、大盤復盤摘要與區塊標題、首頁開始面板；導覽改名；治理測試與樣式測試；相關 uiText 鍵；`docs/CHANGELOG.md` 一行。
- **範圍外**：Non-Goals 所列；問股訊息 markdown 內文排版；`DecisionSignalDetails` 抽屜內部的長文排版（只改 `DetailRow` 的 `rounded-xl` 為 `var(--radius)` 與去掉 `bg-elevated/40` 以外的填色）；持股頁的手工錄入與 CSV 匯入表單的欄位結構（只改容器圓角、邊框與填色）。

## Risks / Trade-offs

- **[風險] 三個頁面檔都超過 1500 行，改版容易動到行為** → 遷移任務只改 JSX 結構與 class，state、API 呼叫、handler 不動；每個遷移任務開始前先跑該頁既有測試當基準，結束後重跑。策略選擇的 `toggleSkillSelection`／`normalizeSelectedSkillIds` 原樣保留、由 `ChatStrategyPicker` 透過 `onChange` 呼叫。
- **[風險] 決策訊號從卡片改表格後，使用者少看到理由與風險摘要** → 這些長文在詳細抽屜完整保留，列本身是可點的按鈕；以 `DecisionSignalsPage.test.tsx` 斷言抽屜內仍有理由、風險、失效條件。
- **[風險] 768–1179px 訊號表 5 欄仍可能放不下長股票名** → 標的欄 `min-w-0` 截斷且 `title` 改用 Tooltip 元件（治理測試禁止原生 title）；以 768 與 1024 截圖確認。
- **[風險] 中性時間軸點改 `--foreground` 後在夜盤很亮** → 點有 0.92 不透明度（現狀），已結束狀態仍是 `--muted-text`；截圖確認三類可分。
- **[取捨] 策略維持複選，與路線圖原描述不同** → 在 proposal 與本文件明列更正理由；若使用者要單選，屬產品決策，另開 change。
- **[取捨] `EmptyState` 兩種樣式並存到 change 5** → 只有 change 4 未遷移的頁面仍是舊樣式；change 5 收斂。
- **[取捨] 寫死的簡體字串仍會出現在 zh-TW 介面**（例如「上下文压缩」「手工录入：交易」） → 已列入 zh cleanup change；本 change 不擴大 diff。

## Migration Plan

1. 實作前以 `spectra list` 確認沒有其他進行中的 change 修改 `web-visual-theme` 或 `web-report-workspace`（`night-desk-pages-tools` 若同時進行，兩者都改 `web-visual-theme` 的同兩條需求，後封存者需合併文字）。
2. 依 tasks.md 順序實作，每個任務結束 `npm run lint`、`npm run build`、`npm test` 通過。
3. 回滾：revert 本 change 的 commits。沒有後端、API、localStorage 鍵變更，不需資料遷移。

## Open Questions

- **策略要不要改單選**：本設計維持複選（理由見決策）。若使用者明確要單選，需先修改 `agent-strategy-chat` 規格「策略選擇」，再改 `ChatStrategyPicker` 的 `max` 為 1 並改用 radio；其他任務不受影響。
- **集中度最大一列是否改為警示色**：當產業集中度告警成立（`risk.sectorConcentration.alert`）時，最大一列可改用 `--color-warning` 表示風險。本 change 不做（需要確認告警門檻與該列的對應），列為後續精修。
- **決策訊號是否要預設排序**：目前清單順序由 API 決定；表格化後可加欄位排序，但需要 API 支援或前端只排本頁，延後。
