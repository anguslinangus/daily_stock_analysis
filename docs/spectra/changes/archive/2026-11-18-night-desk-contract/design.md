## Context

路線圖 #5，也是最後一個 change。`night-desk-foundation`、`night-desk-report-workspace`、`night-desk-pages-research`、`night-desk-pages-tools` 皆於 2026-11-18 封存；它們的 Non-Goals 都把「刪除舊 token 與元件、`EmptyState` 預設分支、`SidebarNav` default 變體、全站禁止靜止陰影」留給本 change。`.claude/reviews/style-explore/20261117/roadmap.md` 的四段「Deferred from …」另外指給 change 5 的項目也一併處理（逐項對照見 Implementation Contract 的「遺留項目對照」）。

以下現況皆於 2026-11-18 開原始碼量測（量法寫在每列，之後實作時以同一量法重量）：

| 項目 | 量法 | 結果 |
|---|---|---|
| 零引用自訂屬性 | `index.css` 宣告的 `--x:`，在 `index.css` 找不到 `var(--x` 且 `.ts`/`.tsx`/`tailwind.config.js`/`index.html` 找不到 `--x` | 202 個中 37 個（`--chat-avatar-*` 6、`--settings-primary-*`／`--settings-secondary-*`／`--settings-accent-shadow` 10、`--nav-*` 7、`--home-*` 9、`--border-default`／`--border-hover`／`--border-selected`、`--current-sentiment`、`--shell-sidebar-border`） |
| 零使用 class | `index.css` 的 `.name` 選擇器，在 `.ts`/`.tsx` 找不到該 class 字 | 159 個中 32 個（另 4 個 `chat-progress-dot-*`／`chat-progress-item-muted` 由 `` `chat-progress-dot-${state}` `` 組出，算有使用） |
| 未使用 uiText 鍵 | `uiText.ts` 的 `zh` 表鍵，在其他原始碼找不到 `'key'`／`"key"`，也不符合任何 `` `prefix.${` `` 樣板前綴 | 1105 個中 49 個候選（例如 `layout.route.*.description` 10 個、`layout.collapseSidebar`、`usage.eyebrow`、`settings.pageTitle`）；估計值，task 13 逐一以全文搜尋（含測試與 `zhTwOverrides.ts`）確認後才刪 |
| 全站禁用樣式命中 | 以 `night-desk-pages-research` 的 `researchAccentFillPattern` 掃全部 `src` 非測試 `.ts`/`.tsx` | 36 處、18 檔；最多為 `run-flow/RunFlowGraph.tsx` 7、`i18n/UiLanguageToggle.tsx` 4、`theme/ThemeToggle.tsx` 4；其中 `common/Drawer.tsx` 2 與 `common/ConfirmDialog.tsx` 1 是浮層、`common/AllocationBarList.tsx` 的 `bg-primary` 是主資料系列，屬允許 |
| `'--'` 缺值字串 | `grep "'--'\|\"--\""` 非測試原始碼 | 36 處、6 檔（`PortfolioPage.tsx` 14、`AlertRuleList.tsx` 10、`portfolioFormat.ts` 5、`StockHistoryTrendDrawer.tsx` 5、`ReportOverview.tsx` 1、`AlertsPage.tsx` 1） |
| 原生 `title` | 任何小寫 JSX 元素上的 `title=` | 2 處，皆在 `StockHistoryTrendDrawer.tsx`（`<p>`、`<td>`）；現有守門只看 `button|a|input|textarea|select|div|span` 所以沒抓到 |
| 死元件 | 元件名在自身檔與 `index.ts` 以外的引用 | `PageHeader`、`StatCard`、`Toolbar`、`Collapsible`、`ParticleBackground` 0；`ReportStrategy` 只在 `report/__tests__/reportZhTw.test.tsx` |
| `EmptyState` 呼叫 | `<EmptyState` 非測試 | 33 個，全部 `variant="desk"`，default 分支 0 個呼叫端 |
| Button 別名變體 | `variant="settings-primary"`／`"settings-secondary"`；`action-*`；`home-action-*` | 10／26；0；各 1（`HomeStockWorkspace.tsx`） |
| 徽章對比 | 以 `index.css` token 值計算 WCAG 對比 | 現行 `bg-*/10` 淡底疊在 `--hover` 上：日盤 success 4.22、warning 4.43、danger 4.07，夜盤 danger 4.10（皆 <4.5）；改無底色後最低為夜盤 danger 對 `--hover` 4.60 |
| 導覽地標 | `aria-label` | 圖示軌外層 `<aside aria-label=layout.desktopSidebar>` 內含 `<nav aria-label=layout.mainNav>`；底部導覽 `<nav aria-label=layout.mainNav>`：兩個 nav 同名，外加一個多餘的 complementary 地標 |
| 頁名清單 | `ShellHeader.tsx` 的 `ROUTE_TITLES` 與 `navItems.ts` 的 `NAV_ITEMS` | 兩份清單各 10 筆，路徑相同 |
| 分頁圖示 | `index.html` | `href="/vite.svg"`、`<title>dsa-web</title>`；`apps/dsa-desktop` 與後端沒有引用 `vite.svg` |
| `button{font:inherit}` | `index.css` | 已在 `@layer base` 內（roadmap 的「layering」項目在先前 change 已解決）；本 change 只在治理測試鎖住它留在 base 層 |

## Design Source

- 來源：使用者選定的參考稿 `.claude/reviews/style-explore/20261117/c-night-desk.html`（2026-11-17 產出，`?theme=day|night` 切換）。
- 快取：`.spectra/design-cache/night-desk-contract/c-night-desk.html`（gitignored）。
- 本 change 只用到其中「歷史報告」清單的列樣式：

| 項目 | 參考稿值 | 落到本專案 |
|---|---|---|
| 列結構 | `.hist a{display:grid;grid-template-columns:1fr auto;gap:2px 10px}` | 兩欄 grid，`gap-x-2.5 gap-y-0.5` |
| 列內距 | `padding:8px 16px` | `px-4 py-2` |
| 分隔 | `border-top:1px solid var(--rule)` | 1px `--border` 上緣 |
| 選取 | `border-left:1px solid transparent`；`[aria-current]{border-left-color:var(--accent);background:var(--sel-bg)}` | 1px 透明左緣 → `--primary`，底 `--hover` |
| 名稱 | `b{font-weight:600}` | 14px 600 `--foreground` |
| 次行 | `small{color:var(--faint);font-size:12px}`、等寬 | 12px `--muted-text` mono |
| 右欄 | `.s{text-align:right}`：分數＋動作字、漲跌幅（`−2.09%` 用 U+2212、`--down` 色；缺值 `—`） | `data-figure` 靠右，`signedToneClass` |
| 沒有的東西 | 色條、徽章、膠囊、圓點分隔 | 全部刪除 |

## Goals / Non-Goals

**Goals:**

- 刪除所有零引用的 token、class、Tailwind 鍵、uiText 鍵與死元件，並讓治理測試在它們回來時失敗（census 結果 = 0）。
- 把按頁的守門清單換成全站守門：任何 `src` 檔預設受檢，只列允許的例外。
- 收掉 roadmap 指給 change 5 的介面遺留：首頁左欄列、設定配置檢查與匯入區、持股風險明細、U+2212 與 —、徽章對比、導覽地標、頁名來源、分頁圖示。
- 寫 `docs/CHANGELOG.md` 條目與 `docs/web-design-system.md`。

**Non-Goals:**

- 寫死的簡體字串清理（`ChatPage`、`PortfolioPage` 手工錄入表單、`AlertsPage` 規則表單、後端策略名與設定檢查字串等）：另開 zh cleanup change。本 change 只把「本來就要改寫的字串」走 uiText（新地標名、`riskDetailsTitle`），被搬動但未改寫的簡體字串保留原樣。
- 後端或 API 變更；設定檢查、匯入、持股風險的資料與計算都不變。
- 1024px 首頁右欄高度與 `utils/stockName.ts` 截斷：已在 `night-desk-pages-tools` 處理，不重做。
- 新元件庫、新字型、新 token：只刪不加；唯一新增的 uiText 鍵是兩個導覽地標名與 `PORTFOLIO_TEXT.riskDetailsTitle`。
- 問股訊息 markdown 內文、K 線圖畫法、run-flow 拓撲運算。

## Decisions

### 全站治理守門以已知遺留清單擴充

**Supersedes**: night-desk-pages-tools / 治理測試擴充到工具頁與全站字級

在 `apps/dsa-web/tests/ui_governance.test.ts` 新增 `findNightDeskViolations(files)`（規則見 `web-visual-theme` 的 App-wide night desk governance guard）、`findCssContractViolations(css)`、`findUnusedTokensAndClasses(css, sources)`、`findUnusedUiTextKeys(uiTextSource, sources)`。第一個任務時程式還沒改完，所以先把現有違規寫成 `KNOWN_LEGACY`：以「檔案 → 命中字 → 次數」記錄（不記行號，避免行號漂移），測試要求「實際命中 = 清單」，**多一筆或少一筆都失敗**。因此每個遷移任務必須同時刪掉自己修好的清單項目，清單只會變短；task 14 清單歸零後刪除 `KNOWN_LEGACY` 本身與 `HOME_GUARDED_PATHS`、`RESEARCH_GUARDED_PATHS`、`TOOLS_GUARDED_PATHS`。

- 替代方案：只寫報告不擋（測試永遠綠）→ 無法證明清單有在縮短，不採用。記行號 → 每次編輯其他行就要改清單，不採用。

### 浮層與主資料系列是唯一的例外

例外以檔案列出、寫死在守門裡：陰影只允許 `Drawer`、`ConfirmDialog`、`Tooltip`、`SuggestionsList`、`MobileTabBar`、`ThemeToggle`、`UiLanguageToggle`（皆為浮層或含浮層選單）；`bg-primary` 只允許 `after:`／`before:` 前綴與 `AllocationBarList`（最大一列是主資料系列）。圓角只允許 `rounded-[var(--radius)]`、`rounded-[2px]`（K 線價格標籤、配置條、徽章）、`rounded-full`（狀態點、配置條端點、開關）與 Tailwind 的 `rounded`／`-sm`／`-md`／`-lg`（皆對應 `--radius`）。新增浮層元件時要改守門的例外清單，這是刻意的摩擦。

### 徽章不填底色、改用邊框

`Badge` 的所有變體去掉 `bg-*`：狀態變體用狀態色文字＋40% 狀態色 1px 邊框，中性變體用 `--secondary-text` 文字＋`--input` 邊框；圓角 2px（標籤，不是膠囊）。理由是量測：淡底疊在 `--hover` 列上時日盤三種狀態都低於 4.5:1；去掉底色後文字直接落在列底，最低 4.60:1。`theme-palette-tokens.test.ts` 加一個表驅動測試，計算兩個主題下六個變體文字色對 `--card` 與 `--hover` 的對比皆 ≥4.5。

- 替代方案：把淡底降到 5% → 日盤 danger 仍約 4.4，且 token 改值會影響其他頁，不採用。

### 導覽地標分開命名，圖示軌外層不再是地標

圖示軌 `<nav>` 用新鍵 `layout.railNav`（zh 主导航／zh-TW 主導覽／en Main navigation），底部導覽 `<nav>` 用新鍵 `layout.tabBarNav`（zh 底部导航／zh-TW 底部導覽／en Bottom navigation）；`Shell` 的 `<aside aria-label>` 改為無語意的 `<div>`，刪除 `layout.desktopSidebar` 與 `layout.mainNav`（改名後零引用）。zh-TW 若 OpenCC 轉出「導航」，在 `zhTwOverrides.ts` 加覆寫為「導覽」。

### 頁名由 NAV_ITEMS 推導

`NavItem` 加 `titleKey: UiTextKey`；`ShellHeader` 改為 `NAV_ITEMS.find(({ to, exact }) => matchPath({ path: to, end: Boolean(exact) }, pathname))`，刪除 `ROUTE_TITLES`。`exact` 現在只有首頁為 true，與 `ROUTE_TITLES` 的 `end` 完全一致，行為不變。

### DSA 分頁圖示用夜盤 token 的實際色值

`public/favicon.svg`：32×32、`rx="6"` 的 `#161618` 底，一根 `#f4f4f5` K 棒（影線 2px、實體 8×12），下方一條 2px `#4888d5` 線（夜盤 `--primary`，即選取線的語彙）。不放字（16px 分頁下「DSA」三字不可讀）、不用漸層與透明度。深色底讓它在淺色與深色瀏覽器分頁列都看得到。`index.html` 改 `href="/favicon.svg"`、`<title>DSA</title>`，刪 `public/vite.svg`。

### SidebarNav 只剩圖示軌

刪掉 `variant`、`collapsed` 參數與 drawer 分支（含其中的主題／語言切換）；`ThemeToggle`、`UiLanguageToggle` 刪 `rail` 變體與 `collapsed`（刪 drawer 後零呼叫端），選單選取項從 `bg-primary-subtle rounded-xl` 改為中性底＋勾選圖示＋`rounded-[var(--radius)]`。刪除後零引用的 `--nav-*` token 一併刪。

### 首頁左欄改為參考稿的純列表

`StockBarItem`、`HistoryListItem`、`HomeStockWorkspace` 的列依 Design Source 表改寫：刪彩色左條（`w-1 h-8 rounded-full` 以情緒色或 `bg-warning` 填色）、`Badge`、`bg-subtle-hover` 圓點分隔與 `home-subpanel` 卡框；次要資訊以「・」串在 12px 次行。外框 `glass-card` 改為 `rounded-[var(--radius)] border border-border bg-card`；`home-stock-scroll-shell` 的捲動規則保留（它管手機捲動鏈，與外觀無關）。自選列的「分析／報告」兩顆按鈕從 `home-action-ai`／`home-action-report` 改為 `secondary`。`StockHistoryTrendDrawer` 的兩個原生 `title` 改為既有 `Tooltip`＋`useTextOverflow`（只有截斷時才出現）。

### 報告與 run-flow 元件去掉 home-accent 與卡片位移

`home-accent-chip` 改為 utilities `rounded-[2px] border border-border bg-hover text-secondary-text`（符合現行 Home selection marks 規格的「`--hover` 底、`--border` 邊、`--secondary-text` 字」）；`home-accent-link`／`home-accent-pill-link` 改為文字連結 `text-primary hover:underline`（文字連結是選取色的允許用途）。`Card` 刪掉兩個內容相同的 `variant` 值與 `terminal-card-hover` 的 `translateY`／陰影，`hoverable` 只改邊框為 `--input`。run-flow 的 `bg-primary` 節點與 `shadow-soft-card`／`shadow-lg` 改為 1px 線與邊框，`rounded-xl` 改 `var(--radius)`。

### 設定頁去掉 --settings-* 別名並把配置檢查改為清單

`--settings-*` 每個別名在 `:root`／`.dark` 都指向某個基礎 token（例如 `--settings-surface` → `--card`）；每個使用處直接換成該基礎 token 的 Tailwind class，然後刪別名與 `.settings-*` 輔助 class。`Button` 的 `settings-primary`／`settings-secondary` 全站 36 處換成 `primary`／`secondary`，再從 variant 型別刪掉這兩個與零呼叫的 `action-*`、`home-action-*`（型別收窄讓舊寫法編譯失敗）。配置檢查與智慧匯入依 `web-tool-pages` 的 Settings setup checks and import area are plain rows 改寫：拖曳中用 1px 實線 `--ring` 邊框（拖曳是暫時狀態，需要被看見；靜止時不畫框）。

### 持股風險明細合成一個面板

四張一樣的 `DeskPanel` 合成一個 `風險明細` 面板，內部是四組 `<dl>`；欄數用 `useMediaQuery('(min-width: 1180px)')` 與 `useMediaQuery('(min-width: 768px)')` 選 class（沿用 change 4 的做法：Tailwind 產出的 CSS 把 `min-[1180px]:` 排在 `md:` 之前，混用時 `md:` 勝出）。`docs/portfolio-risk-exposure-dashboard.md` 中「回撤、止损、AI 风险小卡继续保留」改寫為合併後的面板。

### 缺值一律顯示為 em dash，負數用 U+2212

`portfolioFormat.ts` 的 `formatMoney`、`formatPct`、`formatSignedPct`、`formatPositionPrice` 缺值回傳 `'—'`，`formatSignedPct` 改用 `formatSignedNumber`（U+2212）；`MarketReviewReportView` 的 `formatMarketNumber`／`formatMarketCount`／`formatMarketPercent`／`formatRankingChange` 缺值 `'-'` 改 `'—'`、負號改 U+2212；其餘 4 檔的 `'--'` 改 `'—'`。改動會讓現有測試裡斷言 `'--'` 的地方失敗，同任務一起改測試。

### EmptyState 只剩一種樣式

**Supersedes**: night-desk-pages-research / EmptyState 以新變體擴充

刪 default 分支、`variant` 與 `icon` 參數；根元素保留 `data-variant="desk"`（現有測試與巡檢腳本都用它找空狀態）。33 個呼叫端拿掉 `variant="desk"`。

### 零引用 token 清到不動點

刪掉一個 class 可能讓它用到的 token 變成零引用，所以 task 12 反覆跑 census 直到結果為空。Tailwind 端刪 `boxShadow`（`soft-card`、`soft-card-strong`）、`surface-1..3`、`overlay-*`、`dim`、`subtle*`、`borderRadius` 的 `xl`／`2xl`／`3xl` 覆寫、零使用的動畫（`float-in`、`spin-slow`）；`tailwind.config.js` 中剩下的每個自訂鍵都要在 `src` 有使用（census 同時檢查）。規則：**遷移任務讓某個 token／class 變成零引用時，同任務就刪掉它**（否則 census 會多出清單外的一筆而失敗）；task 12 只負責第一天就已是零引用的那批。

### 擴充、遷移、收斂三階段

擴充：task 1–4（守門與清單、徽章、地標與頁名、圖示），彼此獨立。遷移：task 5–10，各刪自己在 `KNOWN_LEGACY` 的項目。收斂：task 11–14（死元件、token、uiText 鍵、清空清單），最後 task 15 文件與巡檢。所有任務都改 `ui_governance.test.ts` 的清單，所以 5–15 依序執行。

## 設計依據

| 決策 | 引用的 skill 規則 | 證據 |
|---|---|---|
| 刪死元件、死 token、死 class | impeccable `reference/extract.md` Step 5「Delete dead code: Remove the old implementations」；`reference/polish.md`「Remove debug output, dead code, unused imports, obsolete styles」；`extract.md` Avoid「Create tokens for every single value (tokens should have semantic meaning)」 | 37 個零引用屬性、32 個零使用 class、6 個死元件 |
| 全站守門、只列例外 | impeccable `reference/operate.md`「Consistent affordances across the surface. Same button shape. Same form-control vocabulary」與「If the "save" button looks different in two places, one is wrong」 | 未受守門的 18 檔有 36 處禁用樣式 |
| 選取色只做線、不填底 | impeccable `reference/operate.md`「Accent color used for primary actions, current selection, and state indicators only, not decoration」；design-taste-frontend `references/app-screens.md` §2.3 `data-terminal`「Every selection is the same 1px accent line」；§13 禁止「The accent on chrome: a tinted nav row with a left bar, coloured tab pills」 | 主題選單 `bg-primary-subtle`、run-flow `bg-primary` 節點 |
| 靜止無陰影、刪陰影 token、hover 不位移 | app-screens §14「Cards with a 16-24px radius, a 1px border and a large soft shadow → A border or a tone step, no shadow; a tight or a soft radius, chosen once」；§13「A border or a shadow, never both」；impeccable `operate.md`「Motion conveys state, not decoration」 | `shadow-soft-card`、`terminal-card-hover` 的 `translateY(-1px)` |
| 圓角只留 radius／2px／full | app-screens §14 同上「a tight or a soft radius, chosen once」 | `rounded-xl`／`2xl`／`[1.35rem]` 留在 theme、i18n、run-flow |
| 首頁左欄純列、刪色條與膠囊 | impeccable `reference/craft-floor.md` Refuse「A colored border-left or border-right above 1px on cards, list items, callouts, or alerts」；app-screens §7.6「One status mark per row」；§13 Pills「Inside rows and beside a value only」 | 4px 情緒色條＋徽章＋圓點；參考稿為純列 |
| 配置檢查、四張風險卡改清單／單一面板 | craft-floor Refuse「Same-size cards of icon plus heading plus text as the page structure. Cards are the lazy container」；app-screens §13「Rows of identical cards: Peer metrics or peer objects only… Prefer one divided card」 | 配置檢查是圖示卡格；持股四張同構小卡 |
| 匯入區靜止無虛線 | app-screens §13「Dashed lines: In chart grids and empty slots only」 | 靜止時虛線框，配上兩顆按鈕與輸入框，已不是空槽 |
| 缺值 —、負號 U+2212、漲跌上色 | app-screens §11「Missing or not applicable is a grey dash… Never a dash at full value size: "--" at 24px reads as loading」；§7.4「A sign on every change」；§7.5「A missing value is a grey dash; a real zero is printed」 | 36 處 `'--'`；回撤與大盤復盤 ASCII 減號 |
| 徽章無底色 | impeccable `craft-floor.md` Verify「Contrast: body and placeholder text ≥4.5:1」；app-screens §7.6 建議「A pale tint with dark text of the same hue」，但量到淡底疊 `--hover` 列時 4.07–4.43，依 agent 規則「可用性與資料可信度 > skill 美學偏好」取對比 | 見 Context 徽章列 |
| 地標分開命名 | impeccable `reference/audit.md`「Semantic HTML: Improper heading hierarchy, missing landmarks」 | 兩個同名 nav＋多餘 complementary |
| 不用原生 title | impeccable `reference/operate.md`「Consistent affordances across the surface」；專案既有 `Tooltip` 與 `useTextOverflow`（`night-desk-pages-tools`） | 原生 title 無鍵盤觸發、樣式不可控 |
| 分頁圖示 | impeccable `craft-floor.md` Verify「Browser surfaces: the parts you did not draw still carry the design」 | `vite.svg` |
| EmptyState 單一樣式 | impeccable `operate.md`「Empty states that teach the interface, not "nothing here."」；app-screens §11「An empty section keeps its frame and its header and adds one sentence」 | 33 個呼叫全是 desk，default 分支 0 使用 |
| 設計系統文件 | impeccable `extract.md` Step 6「Document token usage and values; Add examples and guidelines」 | `docs/` 沒有前端設計文件 |

## Implementation Contract

**使用者看得到的行為**

- 首頁左欄（歷史、自選、今日）每筆是一列：名稱＋分數動作字／代碼時間＋漲跌幅，沒有色條與膠囊；選取列左緣 1px 選取線。
- 設定頁配置檢查是一張清單（狀態點＋標題＋狀態字＋說明）；智慧匯入區靜止無框，拖曳時出現實線框。
- 持股頁「風險明細」一個面板四組；回撤 `−0.40%` 紅字；缺值一律 `—`。
- 大盤復盤的負數與缺值同上。
- 主題／語言選單的選取項是勾選＋中性底；任何頁都沒有選取色填底（配置條最長一列除外）。
- 狀態徽章在 hover 列上也看得清楚（無底色、細邊框、2px 圓角）。
- 報告卡 hover 不再上浮。
- 分頁圖示為 DSA K 棒圖示、預設標題 `DSA`。
- 螢幕閱讀器：桌面只有「主導覽」，手機只有「底部導覽」。

**介面／資料形狀**

- `NavItem`：新增 `titleKey: UiTextKey`。
- `SidebarNav`：`{ onNavigate?: () => void }`（刪 `variant`、`collapsed`）。
- `ThemeToggle`／`UiLanguageToggle`：`variant?: 'default' | 'nav'`（刪 `rail`、`collapsed`）。
- `Button`：`variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'danger-subtle'`。
- `Card`：刪 `variant`；`hoverable` 只改邊框。
- `EmptyState`：`{ title; description?; action?; className?; titleAs?; children?; 'data-testid'? }`（刪 `variant`、`icon`）。
- `Badge`：參數不變，只改樣式。
- 新 uiText 鍵：`layout.railNav`、`layout.tabBarNav`；新 `PORTFOLIO_TEXT.riskDetailsTitle`（zh 风险明细／en Risk details，zh-TW 由產生器得到「風險明細」）。
- 守門匯出：`findNightDeskViolations(files): string[]`（`file:line match`）、`findCssContractViolations(css): string[]`（`index.css:line selector match`）、`findUnusedTokensAndClasses(css, sources): string[]`（名稱）、`findUnusedUiTextKeys(uiTextSource, sources): string[]`（鍵名）。

**失敗模式**

- 守門失敗訊息一律含檔案與行號（census 類回傳名稱），讓人能直接定位。
- `KNOWN_LEGACY` 與實際不符時，訊息列出「多出」與「已修好但未從清單刪除」兩組。
- 型別收窄（Button、SidebarNav、EmptyState、ThemeToggle）讓舊寫法在 `npm run build` 失敗，而不是靜默退回某個樣式。

**驗收條件**

- 量測歸零：census（零引用屬性、零使用 class、未使用 uiText 鍵、未使用 Tailwind 自訂鍵）結果皆為 0；全站禁用樣式命中 0（例外檔除外）；`'--'` 0；原生 `title` 0；`PageHeader|StatCard|Toolbar|Collapsible|ParticleBackground|ReportStrategy` 在 `src` 0；`variant="desk"`、`settings-primary`、`settings-secondary`、`glass-card`、`glass-panel`、`shadow-soft-card`、`home-accent-`、`--settings-`、`--chat-avatar-`、`--shell-sidebar-border` 在 `src` 0；`vite.svg` 在 `apps/dsa-web`（不含 `node_modules`、`dist`）0。
- `KNOWN_LEGACY`、`HOME_GUARDED_PATHS`、`RESEARCH_GUARDED_PATHS`、`TOOLS_GUARDED_PATHS` 不存在。
- `cd apps/dsa-web && npm run lint && npm run build && npm test` 全過（每個任務結束時都要過）。
- 全站巡檢：路由 `/`（無報告、有報告、歷史趨勢）、`/chat`、`/screening`、`/portfolio`、`/decision-signals`、`/backtest`、`/alerts`、`/data`、`/usage`、`/settings`（含主題選單打開）、`/login`、不存在路徑，在 1440×900、1024×768、768×1024、390×844、360×780，夜盤與日盤各一次（共 14×5×2 = 140 張），截圖存 `.claude/reviews/night-desk-contract/<YYYYMMDD>/`（不入庫）。每張以同一段 `evaluate_script` 探針量：選取色填底元素數 = 0（配置條最長一列除外）、靜止 `box-shadow` 非 none 的非浮層元素數 = 0、`backdrop-filter` 非 none = 0、可見文字字級 <11px = 0、帶 `title` 屬性的元素 = 0（`<svg><title>` 除外）、`document.documentElement.scrollWidth` 等於視窗寬。與 `night-desk-pages-tools` 驗收截圖相比，除本 change 刻意改動的區塊外無版面回歸；有差異逐一列在巡檢記錄。
- 只做瀏覽與截圖：不按「分析」「大盤復盤」、不儲存設定、不刪除歷史；不啟動或關閉後端。

**遺留項目對照（roadmap Deferred → 任務）**

| Roadmap 項目 | 任務 |
|---|---|
| delete SidebarNav default variant | 5 |
| `button{font:inherit}` layering | 1（鎖在 base 層；已解決） |
| favicon vite.svg | 4 |
| nav landmark names (rail vs tab bar) | 3 |
| ShellHeader ROUTE_TITLES derive from NAV_ITEMS | 3 |
| 舊外框 CSS 與未用 token、`shadow-soft-card`、Drawer 導覽用法 | 5、12 |
| 治理測試禁止靜止卡片陰影 | 1、14 |
| settings 首次啟動配置檢查 icon-check cards | 9 |
| smart import dashed box | 9 |
| home left items card + coloured stripe + pills | 6 |
| portfolio four identical risk cards | 10 |
| portfolio drawdown / market review ASCII minus + uncoloured | 10 |
| portfolio Top1 權重 "--" → — | 10 |
| Badge contrast on --hover rows | 2 |
| `docs/CHANGELOG.md` 與相關文件 | 10（持股文件）、15 |
| 1024 右欄高度、`stockName.ts` 截斷、首頁左欄空狀態、無報告 h1、10px 膠囊 | 已於 `night-desk-pages-tools` 完成，不重做 |

**範圍**

- 範圍內：上列行為、介面、量測與 `apps/dsa-web/src`、`apps/dsa-web/tests`、`apps/dsa-web/public`、`apps/dsa-web/index.html`、`apps/dsa-web/tailwind.config.js`、`docs/CHANGELOG.md`、`docs/web-design-system.md`、`docs/INDEX.md`、`docs/INDEX_EN.md`、`docs/portfolio-risk-exposure-dashboard.md`。
- 範圍外：Non-Goals 所列；`apps/dsa-desktop`；後端；`chat-prose` 與 `home-markdown-prose` 的內文排版（只刪零引用部分，不改仍在用的規則）。

## Risks / Trade-offs

- [census 誤判動態組出的 class 或鍵為零引用] → census 把 `` `prefix-${` `` 樣板前綴視為使用；刪除前對每個名稱全文搜尋 `src` 與 `tests`（含字串拼接 `'prefix-' +`）；刪後跑完整測試與巡檢。
- [刪 uiText 鍵影響桌面端或後端] → 桌面端 `apps/dsa-desktop/renderer` 不讀 `uiText.ts`；task 13 再以全 repo 搜尋鍵名確認。
- [`'—'` 取代 `'--'` 讓現有測試斷言失敗] → 同任務改測試；巡檢比對持股與警示頁文字。
- [徽章去底色後辨識度下降] → 狀態色文字＋同色邊框；巡檢在 hover 列與一般列各看一次。
- [`KNOWN_LEGACY` 讓中途任務的 diff 變大] → 每個任務只刪自己修好的項目，review 時看清單 diff 就知道修了什麼。
- [刪 Tailwind `borderRadius.xl` 等覆寫後，若漏網的 `rounded-xl` 會改用 Tailwind 預設 12px] → 守門已禁止 `rounded-xl`，命中即失敗。

## Migration Plan

純前端、無資料遷移。依任務順序合入；每個任務後 lint、build、test 全過，可在任一任務後停止而 app 仍正常。回滾：還原本 change 的 commit；`favicon.svg` 與 `vite.svg` 隨 commit 還原。

## Open Questions

無。所有預設值已在 Decisions 寫明（地標名、圖示畫法、徽章樣式、例外清單、風險明細欄數）。

## 實作記錄（2026-11-18，實作時發現的前提偏差）

- **浮層檔案清單**：規格列 7 個允許陰影的浮層檔案，實作時另有 4 個浮層元件帶陰影：`components/layout/DesktopUpdateIndicator.tsx`（更新彈出框）、`components/market-review/MarketReviewRegionSelector.tsx`（區域選單）、`components/settings/SettingsAlert.tsx`（toast）、`components/settings/SettingsHelpButton.tsx`（說明抽屜）。四者皆為浮層，已加入 `FLOATING_SHADOW_FILES`，共 11 個。
- **`::selection`**：`index.css` 的 `::selection { background-color: hsl(var(--primary-subtle)) }` 是文字選取高亮，不是元素底色（巡檢探針量不到），守門將 `::selection` 與 token 區塊一併排除。
- **`.home-markdown-prose :where(code)`**：行內程式碼原為選取色字＋10% 選取色底，違反「選取色不填底」；範圍外條款「不改仍在用的 prose 規則」與此衝突，以選取色規則優先，改為 `--foreground` 字＋`--hover` 底（只改這一條）。
- **`SetupReminderBar.tsx`** 有一處原生 `title`（原量法只看 `StockHistoryTrendDrawer`），在 2.2 一併改為 `Tooltip`＋`useTextOverflow`。
- **計數**：`'--'` 實為 42 處（`AlertRuleList.tsx` 16，非 10）；`<EmptyState` 呼叫 32 個（33 含元件定義本身）；`settings-primary`／`settings-secondary` 呼叫端 38 處（另有 `Button.tsx` 內 4 處）；`MarketReviewReportView` 的缺值原為 `'-'`，且無 `home-accent-link`。uiText 未使用鍵確為 49 個。
- **`StockBarItem` 無 `changePct`**：`/stock-bar` API 不回傳漲跌幅（後端不在範圍），股票列與自選列第二行右欄顯示 `—`。
- **建置輸出**：`vite.config.ts` 的 `outDir` 是 repo 根目錄 `static/`，所以 1.4 的「`dist/favicon.svg`」實為 `static/favicon.svg`。
- **`tests/tools-pages-styles.test.ts`**：其 CSS 規則全部由 `findCssContractViolations` 對所有選擇器涵蓋、`findTranslucentNightSettingsSurfaces` 已無對象，整個檔案刪除；`research-pages-styles.test.ts` 只保留 reduced-motion 測試，`parseCssRules` 移到守門檔。
- **3.2 量測**：`index.css` 於 HEAD 為 2157 行、202 個自訂屬性；3.2 開始前 1855 行、153 個；3.2 結束 1592 行、107 個（census 三輪到不動點）。Tailwind 刪除 `boxShadow`、`surface-*`、`overlay-*`、`dim`、`subtle-soft`／`subtle-active`、未用的 `*-foreground`／`primary-hover`／`primary-active`／`*-dim`、`accent`、`borderRadius` 的 `sm`／`xl`／`2xl`／`3xl`、`spacing` 18／22、`spin-slow`／`float-in` 動畫與 `floatIn`；連帶零引用的 `--primary-foreground`、`--primary-hover`、`--primary-active`、`--danger` 等 token 一併刪除，`theme-palette-tokens.test.ts` 的必備 token 清單同步移除這些名稱。
- **3.3 量測**：census 列出 49 個未使用 zh 鍵，其中 4 個（`layout.collapseSidebar` 等）於 2.1 刪除，3.3 刪除其餘 45 個（zh＋en 共 90 筆，`zhTwOverrides.ts` 無對應）；全 repo 搜尋（含 `tests`、`apps/dsa-desktop`）僅有子字串誤配（如 `settings.pageTitle` ⊂ `settings.pageTitleDocument`），無誤判，估計 49 確認。
- **3.4 手動驗證**：暫時在 `components/run-flow/RunFlowGraph.tsx` 第 632 行加 `shadow-soft-card`，守門失敗並印出 `components/run-flow/RunFlowGraph.tsx:632 shadow-soft-card`，已還原。守門另修一個誤報：`<EmptyState action={<Button variant=…>}>` 內層元素的 `variant` 不算 EmptyState 屬性。
- **3.5 巡檢**：14 畫面 × 1440／1024／768／390／360 × 夜盤／日盤 = 140 組探針（iframe 內攔截非 GET 請求，記錄 0 筆被擋），六項皆為 0：選取色填底 0、靜止陰影 0、`backdrop-filter` 0、<11px 文字 0、`title` 屬性 0、水平溢出 0；桌面只有「主導覽」、手機只有「底部導覽」，無 complementary 地標。截圖只留代表性畫面（瀏覽器分頁無法調整視窗大小，140 張截圖未逐一產出），探針結果在 `.claude/reviews/night-desk-contract/20261118/s-*.json`（不入庫）。
