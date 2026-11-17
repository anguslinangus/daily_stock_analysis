## Context

DSA Web（`apps/dsa-web`，React 19 + Vite + Tailwind v4 + next-themes）剛完成「中性灰＋鈷藍」配色（change `neutral-palette-single-brand-color`，主規格 `docs/spectra/specs/web-visual-theme/spec.md`）。使用者仍覺得「AI 感好重」，並在三個風格稿中選了 C 夜盤 Night Desk，另要求保留淺色「日盤」，綠漲紅跌不變。

目前狀態（2026-11-17 實際查看原始碼）：

- **token**：`apps/dsa-web/src/index.css` 的 `:root`（淺色）與 `.dark`（深色）兩個區塊，全部是 HSL 三元組；`apps/dsa-web/tests/theme-palette-tokens.test.ts` 會解析並計算對比。
- **主題**：`ThemeProvider` 用 next-themes，`attribute="class"`、`defaultTheme="dark"`；`apps/dsa-web/index.html` 有開機腳本，讀 localStorage 的 `theme` 鍵，在首次繪製前加上 class。
- **外框**：`Shell.tsx` 在 ≥1024px 顯示 136px 寬的玻璃側欄（`bg-card/72 backdrop-blur-sm rounded-[1.5rem]`）；<1024px 改為左上角選單按鈕加左側 `Drawer`。`SidebarNav` 共 10 個導覽項，比使用者口中的 7 頁多出告警、資料中心、用量。`ShellHeader.tsx` 存在，但 `Shell` 沒有用它，只從 `components/common/index.ts` 匯出。
- **半透明模糊**：`backdrop-blur*` 或 `backdrop-filter` 在 `apps/dsa-web/src` 共 26 處、分布於 21 個檔案（以 grep 計數；協調者給的數字是 27，以實測為準）。
- **字型**：`:root` 的 `font-family` 是 Inter 系統字堆疊，沒有任何網路字型。
- **文案**：簡體 zh 與 en 寫在 `apps/dsa-web/src/i18n/uiText.ts`，繁中由 `npm run i18n:zh-tw`（OpenCC s2twp 加覆寫）產生 `uiText.zhTW.generated.ts`。
- **治理測試**：`apps/dsa-web/tests/ui_governance.test.ts` 禁止 cyan／purple、glow、漸層、引號包起來的 hex。

## Design Source

- **來源**：Mira 的風格探索稿 `.claude/reviews/style-explore/20261117/c-night-desk.html`（2026-11-17 製作；使用者 2026-11-17 選定），內含夜盤與日盤兩套 token 與切換按鈕。截圖：`c-night-desk-1440.png`、`c-night-desk-390.png`、`c-night-desk-1440-light.png`、`c-night-desk-390-light.png`，都在同一資料夾。
- **快取**：`.spectra/design-cache/night-desk-foundation/c-night-desk.html`（已被 .gitignore 排除，不入庫）。
- **關鍵數值**（只列本 change 用到的外框與 token；首頁三欄與 K 線在 change 2）：

| 項目 | 數值 |
|------|------|
| 圖示軌寬度 | 84px，右緣 1px `--border` |
| 圖示軌項目 | 圖示 18px（stroke 1.5）＋標籤 11px，垂直內距 9px |
| 選取線 | 1px `--primary`；圖示軌在項目右緣、分頁在底緣、手機底欄在頂緣 |
| 頂欄 | 高 52px，左右內距 20px，底緣 1px `--border` |
| 手機底欄 | 高 64px＋safe-area，5 格，圖示 18px＋標籤 11px |
| 卡片圓角 | 6px（`--radius` 由 1rem 改為 0.375rem） |
| 按鈕 | 主要按鈕反白中性（本 change）；高 34px（手機 44px）、全圓角延到後續頁面 change，本 change 只套到頂欄的主題、語言與更新按鈕 |
| 圖示 | lucide outline：Home、MessageSquareQuote、Search、BriefcaseBusiness、Activity、BarChart3、Bell、Database、Gauge、Settings2、MoreHorizontal |
| 字型 | Public Sans 400/500/600/700；IBM Plex Mono 400/500/600 |
| 字級 | 內文 ≥13px（目前 14px，不在本 change 調整）；標籤 11–12px（本 change 只保證外框）；頁名 20px／700 |

稿子與本設計的兩處差異（刻意的）：

- 稿中卡片有 `0 12px 28px rgba(0,0,0,.22)` 陰影；本設計拿掉，見決策「卡片不加陰影，以明度與邊框分層」。
- 稿中控制項邊框 `#3a3a3e` 只有約 1.7:1，達不到 `--input` 3:1 的需求；本設計改為 `240 4% 46%`。

## Goals / Non-Goals

**Goals:**

- 夜盤與日盤兩套 token，沿用現有 token 名稱，全部通過規格的 WCAG 對比門檻。
- Public Sans 與 IBM Plex Mono 自架，不對外請求字型；中文走系統字。
- 新外框：≥768px 用 84px 圖示軌，<768px 用底部 5 格導覽加「更多」面板；頂欄顯示頁名、美東／台北時間、主題與語言切換，並提供頁面插槽。
- 移除全部 26 處 `backdrop-blur`／`backdrop-filter`，治理測試防止它們回來。
- 主要按鈕改為反白中性；`--primary` 只用於 1px 選取線、focus、連結與主資料序列。
- 主題選項文案改為夜盤／日盤／跟隨系統（zh、en、zh-TW）。
- 外框在 360／390／768／1440 寬度下都不造成橫向捲動。

**Non-Goals:**

- 首頁三欄、K 線圖、報告分頁、評分分段條，以及把首頁搜尋與「分析」移進頂欄：留給 change `night-desk-report-workspace`（路線圖 #2）。
- 各頁內容區改版（表格、表單、空狀態）：留給路線圖 #3、#4。
- 頁面內容自己造成的 390px 溢出（例如報告標題卡）：在頁面所屬的 change 處理。本 change 只保證外框不溢出。
- 刪除舊 token 別名與舊外框 CSS：留給 change `night-desk-contract`（路線圖 #5）。本 change 只刪掉被替換掉的外框寫法。
- 市場時鐘的開盤／盤前／休市狀態：沒有假日資料，前端自行推算會出錯，改到 change 2 用報告的 `market_phase_summary` 顯示。

## Decisions

### 夜盤與日盤 token 沿用現有名稱、只換數值

**Supersedes**: neutral-palette-single-brand-color / 中性灰黑底與低彩度灰階

`.dark` 區塊是夜盤，`:root` 區塊是日盤。token 名稱與 Tailwind 對應（`bg-card`、`text-secondary-text` 等）完全不變，所以舊頁面不用改 class 也能套上新色。夜盤卡片比底色暗，這是 data-terminal 的做法；日盤卡片比底色亮。替代方案是另開 `--desk-*` 新 token：要改所有元件，在路線圖 #3、#4 之前做不完，不採用。

**夜盤（`.dark`）**：對比值以 WCAG 2.x 公式從 HSL 計算，實測腳本即 token 測試的同一公式。

| Token | HSL | 約略 hex | 用途 | 對比 |
|-------|-----|----------|------|------|
| `--background` | `240 4% 9%` | #171719 | 頁面底 | — |
| `--card` | `240 8% 7%` | #111114 | 卡片、面板（比底暗） | — |
| `--popover` / `--elevated` | `240 4% 13%` | #212124 | 浮層 | — |
| `--hover` / `--secondary` / `--muted` / `--accent` | `240 4% 13%` | #212124 | 懸停、次要底 | — |
| `--border` | `240 4% 14%` | #232326 | 1px 邊、分隔 | — |
| `--input` | `240 4% 46%` | #717179 | 控制項邊框 | 3.90 / card，3.72 / background |
| `--foreground` | `240 5% 96%` | #f4f4f5 | 主要文字、反白按鈕底 | 17.27 / card，14.86 / hover |
| `--secondary-text` | `225 5% 65%` | #a3a5ab | 次要文字 | 7.56 / card，6.50 / hover |
| `--muted-text` / `--muted-foreground` | `225 4% 56%` | #8a8c92 | 標籤、軸刻度 | 5.67 / card，4.88 / hover |
| `--primary` / `--ring` | `213 63% 56%` | #4a8ad6 | 選取線、focus、連結 | 5.18 / card，4.95 / background |
| `--primary-hover` / `--primary-active` | `213 63% 62%` / `213 63% 54%` | — | 連結懸停／按下 | `--primary-foreground` 對 active 4.62 |
| `--primary-foreground` | `240 4% 9%` | #171719 | 選取色上的字 | 4.95 / primary |
| `--primary-text` | `213 70% 72%` | — | 連結文字 | 8.66 / card，7.08 / subtle |
| `--primary-subtle` | `216 20% 15%` | — | 選取列底 | — |
| `--market-up` / `--color-success` | `153 48% 47%` | #3fb37f | 漲、成功 | 7.06 / card，6.73 / background |
| `--market-down` / `--color-danger` / `--destructive` | `350 73% 62%` | #e5566f | 跌、錯誤 | 5.35 / card，5.10 / background |
| `--color-warning` | `39 67% 55%` | #d9a441 | 注意、資料有限制 | 8.38 / card，7.99 / background |

**日盤（`:root`）**：

| Token | HSL | 約略 hex | 用途 | 對比 |
|-------|-----|----------|------|------|
| `--background` | `240 5% 96%` | #f4f4f5 | 頁面底 | — |
| `--card` / `--popover` / `--elevated` | `0 0% 100%` | #ffffff | 卡片（比底亮）、浮層 | — |
| `--hover` / `--secondary` / `--muted` / `--accent` | `240 6% 93%` | #ececee | 懸停、次要底 | — |
| `--border` | `240 6% 90%` | #e4e4e7 | 1px 邊、分隔 | — |
| `--input` | `240 3% 54%` | #858589 | 控制項邊框 | 3.61 / card，3.29 / background |
| `--foreground` | `240 6% 7%` | #111113 | 主要文字、反白按鈕底 | 18.89 / card，16.03 / hover |
| `--secondary-text` | `225 5% 34%` | #52545a | 次要文字 | 7.51 / card，6.37 / hover |
| `--muted-text` / `--muted-foreground` | `225 4% 41%` | #65676d | 標籤、軸刻度 | 5.70 / card，4.83 / hover |
| `--primary` / `--ring` | `212 59% 45%` | #2f6db5 | 選取線、focus、連結 | 5.20 / card，4.74 / background |
| `--primary-hover` / `--primary-active` | `212 59% 40%` / `212 59% 36%` | — | 懸停／按下 | 白字對 active 7.25 |
| `--primary-foreground` | `0 0% 100%` | #ffffff | 選取色上的字 | 5.20 / primary |
| `--primary-text` | `212 59% 40%` | — | 連結文字 | 6.24 / card，5.64 / subtle |
| `--primary-subtle` | `216 50% 96%` | #f0f4fa | 選取列底 | — |
| `--market-up` / `--color-success` | `152 71% 27%` | #14784a | 漲、成功 | 5.67 / card，5.17 / background |
| `--market-down` / `--color-danger` / `--destructive` | `352 64% 47%` | #c42b3f | 跌、錯誤 | 5.55 / card，5.06 / background |
| `--color-warning` | `39 100% 27%` | #8a5a00 | 注意 | 5.96 / card，5.44 / background |

**日盤的漲跌辨識**：綠 #14784a 與紅 #c42b3f 的相對亮度幾乎相同（0.141 對 0.138），只靠色相區分。所以日盤不能只靠顏色：K 線用「空心漲、實心跌」（change 2），數值帶正負號（現有元件已顯示 `-2.09%`）。

### 選取色取代鈷藍品牌色

**Supersedes**: neutral-palette-single-brand-color / 單一品牌色採用鈷藍（色相 222°）

C 稿的選取線是 #4a8ad6，色相 213°；原本的鈷藍是 220°／222°，兩者相差 7–9°，視覺上同一家族。決定把 `--primary` 直接換成選取色（夜盤 `213 63% 56%`，日盤 `212 59% 45%`），不再另設品牌色。

- 規格中「品牌色色相不得落在 175–200°、250–300°」的禁區不變，新色相 213° 在範圍外。
- 改用 205–220° 的允許區間寫進規格，防止日後漂移。
- 日盤若照搬 #4a8ad6，對白底只有 3.56:1，作為 focus 外框夠（≥3:1），但作為連結文字不夠；所以日盤加深為 #2f6db5（5.20:1）。

### 主要按鈕改為反白中性、強調色只畫線

**Supersedes**: neutral-palette-single-brand-color / 品牌色只用在主要動作、目前選取、焦點與主資料

`Button` 的 primary variant 改為 `bg-foreground text-background`（夜盤是白底黑字，日盤是黑底白字），hover 時降低底色亮度一階。secondary／outline 用中性 token 加 `--input` 邊框；ghost 靜止時不畫邊框（避免表格與圖示按鈕全部加框），hover 時才顯示 `--input` 邊框。導覽、分頁、範圍選擇的「目前」狀態一律是 1px `--primary` 線加 `--foreground` 文字，不用填色膠囊。

規格據此 REMOVED「Brand color limited to actions…」，ADDED「Selection hue limited to selection lines, focus, links, and the main data series」，驗收時 `--primary` 底色元素數為 0。

替代方案是主按鈕維持藍底：違反 data-terminal 的「強調色只是一條線」，也是生成式介面的典型樣式，不採用。

### 卡片不加陰影，以明度與邊框分層

C 稿的夜盤卡片有深陰影；現行規格（No glow or decorative gradients）與 taste skill 的 app-screens §9.4 都規定靜止卡片不加陰影。夜盤卡片比底暗 2%，加上 1px `--border`，在 #171719 底上的分層效果與原稿相近（截圖比對）。陰影只留給浮層，例如底欄的「更多」面板。

### 自架拉丁字型、中文用系統字

用 `@fontsource/public-sans`（400/500/600/700）與 `@fontsource/ibm-plex-mono`（400/500/600），只匯入 latin 子集，在 `apps/dsa-web/src/styles/fonts.ts` 匯入、由 `main.tsx` 載入，Vite 打包成本地 woff2。兩者都是 SIL OFL 1.1。

- **為什麼不用 Google Fonts**：桌面端（`apps/dsa-desktop/main.js` 以 `loadURL` 載入本機服務）在離線或公司網路下會退回系統字，畫面不一致；也避免每次啟動對外連線。
- **為什麼不打包中文字型**：Noto Sans TC 的字重檔每個都是 MB 級（估計值，以 fontsource 套件中 woff2 的檔案大小確認），而 macOS 的 PingFang TC 與 Windows 的 Microsoft JhengHei 品質足夠。
- **字型堆疊**：
  - 內文：`"Public Sans", "PingFang TC", "Microsoft JhengHei", "Noto Sans TC", system-ui, sans-serif`
  - 數字：`"IBM Plex Mono", "PingFang TC", "Microsoft JhengHei", ui-monospace, monospace`
- 在 Tailwind 加 `font-mono` 對應等寬堆疊與 `tabular-nums` 工具類。本 change 只套到外框（時鐘）與既有顯示價格、漲跌的元件；全面改用等寬數字在 change 2、3、4。

### 外框改為圖示軌與手機底部導覽

- **≥768px**：84px 圖示軌，10 個導覽項加登出。項目高約 52px，10 項加間隔約 600px，900px 高的視窗放得下；768px 高以下時，圖示軌本身捲動，不擠壓內容。
- **<768px**：用新元件 `MobileTabBar`，5 格固定在底部，「更多」打開底部面板（沿用 `Drawer`，新增 `side="bottom"`）。
- **斷點選 768 而不是現在的 1024**：84px 圖示軌在 768–1023 的平板寬度仍留 684px 以上的內容寬，抽屜可以完全移除。
- 手機只放 4 個主要目的地，是依使用頻率（`.claude/agents/ui-ux-designer.md` 的核心任務排序：看報告、問股、選股，加上每天看的持股）。

### 頂欄提供頁面插槽，首頁搜尋留到下一個 change

`HomePage.tsx`（1898 行）的分析表單與技能選擇、大盤復盤狀態綁在一起。在本 change 搬動，會讓 foundation 碰到分析流程，風險太高。

頂欄由 `ShellHeader` 重寫：頁名來自既有的 `layout.route.*` 文案，新增 `MarketClock` 顯示美東與台北的 `HH:mm`（`Intl.DateTimeFormat`，時區 `America/New_York`、`Asia/Taipei`，每 30 秒更新），右側放主題與語言切換。另提供 `ShellSlotContext`，讓頁面用 portal 放入自己的控制項。change 2 會把首頁搜尋與「分析」放進這個插槽。

### 移除所有 backdrop-blur

26 處全部改成不透明：

- 外框與卡片用 `bg-background`／`bg-card`。
- 浮層遮罩用 `bg-background/80`，不模糊。
- Tooltip、Badge、設定頁卡片改用不透明的 `bg-popover`／`bg-card`。

治理測試新增 `backdrop-blur` 與 `backdrop-filter` 的禁用規則，報出檔名與行號。

### 主題 class 名稱不變，只改文案

`dark`／`light` class、`theme` 儲存鍵、`index.html` 的開機腳本都不動，預設仍是 `dark`（夜盤）。只改 `theme.dark`／`theme.light`／`theme.system` 等文案：zh 為「夜盘／日盘／跟随系统」，en 為「Night／Day／System」，zh-TW 由腳本產生。

### 擴充、遷移、收斂三階段分批

- **擴充**：先加入字型與 `MobileTabBar`、`MarketClock` 等新元件，舊外框暫時並存。
- **遷移**：換 token 數值、換外框、分兩批移除模糊、改按鈕與文案。
- **收斂**：刪掉被取代的抽屜導覽與選單按鈕，治理測試加上禁用規則。

每一步結束都要 `npm run lint`、`npm run build`、`npm test` 全過。

## 設計依據

| 決策 | 引用的 skill 段落 | 證據 |
|------|------------------|------|
| 夜盤卡片比底暗、強調色只畫 1px 線 | design-taste-frontend `references/app-screens.md` §2.3 風格表 data-terminal：「Every selection … is a 1px accent line」 | `draw.mjs --app --kind markets --style data-terminal` 發出的風格表（seed 1591907797） |
| 數字一律 IBM Plex Mono＋tabular | data-terminal 風格表「Its face」第一項；app-screens §9.1「Figures: tabular on every number」 | `c-night-desk-1440.png` 中價格與價位表的數字欄對齊 |
| 主要按鈕反白中性，不用強調色填色 | app-screens §9.3「Emphasis without colour: an inverted white pill」；§13「The accent on chrome」為禁止項 | 現行首頁「分析」按鈕是鈷藍填色（`neutral-palette-single-brand-color` 的規格） |
| 卡片不加陰影 | app-screens §9.4「A border or a shadow, never both」與 §13 Shadows 列；impeccable `audit` 與 `inspect.mjs` 的 `heavy-shadow` 規則 | 方向 A 稿在 inspect 被判 heavy-shadow FAIL（2026-11-17） |
| 移除玻璃與模糊 | ai-design-tells「Glassmorphism on anything that is not a genuine overlay」；app-screens §13「Glows, glass, backdrop blur」為禁止項 | `apps/dsa-web/src` 有 26 處 `backdrop-blur`／`backdrop-filter`（grep 實測） |
| 日盤文字全達 4.5:1，控制邊框達 3:1 | app-screens §9.2「every tier that carries words reaches 4.5:1」；impeccable `detect` 的 low-contrast 規則 | 上方 token 表的對比值；C 稿原控制邊框 #3a3a3e 只有約 1.7:1 |
| 日盤漲跌另加形狀與正負號 | app-screens §5 Deltas「Colour says good or bad」與 §6.4；impeccable 無障礙原則（不只靠顏色） | 日盤綠紅的相對亮度 0.141 對 0.138，幾乎相同 |
| 手機底部 5 格＋更多面板，取代抽屜 | app-screens §12「a bottom bar of four or five destinations with short labels」 | 現行 <1024px 用左上選單加抽屜（`Shell.tsx`） |
| 不用 Inter，改用 Public Sans | ai-design-tells Legacy tells「Inter, Roboto, Arial」；data-terminal 風格表 §3 Type: Public Sans | `index.css` 的 `:root` `font-family` 以 Inter 開頭 |
| 圓角 6px | data-terminal 風格表 tokens `--radius-card: 6px`；app-screens §9.4「Radius is bimodal」 | 現行 `--radius: 1rem`，側欄 `rounded-[1.5rem]` |
| 介面一律台灣繁中、文案走 uiText | `.claude/agents/ui-ux-designer.md`「語言規範」；impeccable `clarify` | 現有 `npm run i18n:zh-tw` 流程 |

## Implementation Contract

**使用者看得到的行為**

- 預設開啟是夜盤；主題選單有夜盤／日盤／跟隨系統，切換後重新整理仍保留。
- ≥768px：左側 84px 圖示軌，10 個導覽項，目前頁以右緣 1px 藍線與白（日盤為黑）字標示，設定在最下方。
- <768px：沒有左上選單按鈕與抽屜；底部固定 5 格（首頁、問股、選股、持股、更多），「更多」打開底部面板，裡面有其他 6 頁、主題與語言切換，以及（啟用認證時）登出；登出沿用圖示軌的同一個確認對話框。
- 頂欄顯示頁名，≥768px 再顯示「美東 HH:mm　台北 HH:mm」。
- 所有面板不透明、無模糊、靜止時無陰影，圓角 6px。
- 主要按鈕是反白中性色。
- 拉丁文字是 Public Sans，數字是 IBM Plex Mono，中文是系統黑體。

**介面與資料形狀**

- `MobileTabBar`：props `{ items: NavItem[]; moreItems: NavItem[] }`，沿用 `SidebarNav` 的 `NavItem` 型別（`key`、`labelKey`、`to`、`icon`、`exact`、`badge`），抽出成共用模組。
- `MarketClock`：props `{ now?: () => Date }`，方便測試注入時間；輸出兩個 `<time>` 元素，`dateTime` 屬性是 ISO 字串。
- `ShellSlotContext`：提供 `setSlot(node: React.ReactNode | null)`；頂欄渲染該 node，為 null 時插槽寬度為 0。
- `Drawer`：`side` 型別擴充為 `'left' | 'right' | 'bottom'`。
- 新增 uiText 鍵（zh／en 都要）：`layout.nav.more`、`layout.moreSheetTitle`、`layout.marketClock.newYork`、`layout.marketClock.taipei`、`layout.marketClock.label`；修改 `theme.dark`、`theme.light`、`theme.system`、`theme.menu`（`theme.menu` 定為 zh「盘面主题」／en「Desk theme」，zh-TW 由腳本產生「盤面主題」）。

**失敗與退回**

- 本地字型載入失敗時，退回字型堆疊中的系統字，不顯示錯誤。
- `Intl` 不支援時區時（理論上不會發生），時鐘不渲染，頂欄其他部分照常。
- localStorage 讀寫丟出例外時，沿用 next-themes 的既有處理。

**驗收條件**（Quinn 用截圖加 `evaluate_script` 驗證）

在 1440×900、768×1024、390×844、360×780 四種寬度，夜盤（選單選夜盤）與日盤（選單選日盤）各一次，路由至少走 `/`、`/chat`、`/settings`、`/backtest`：

1. **無橫向捲動**：`document.documentElement.scrollWidth === innerWidth`。
2. **無模糊**：`[...document.querySelectorAll('*')].filter(e => getComputedStyle(e).backdropFilter !== 'none').length === 0`。
3. **無強調色填色**：先建立探針 `const p=document.createElement('i');p.style.color='hsl(var(--primary))';document.body.append(p);const c=getComputedStyle(p).color;p.remove();`，再計算 `[...document.querySelectorAll('*')].filter(e=>getComputedStyle(e).backgroundColor===c).length`，結果為 0。
4. **靜止卡片無陰影**：所有帶 `data-surface="card"` 的元素（`Card` 元件與外框面板在本 change 加上此屬性）的 `getComputedStyle(e).boxShadow === 'none'`；帶 `role="dialog"` 或 `role="tooltip"` 的浮層除外。
5. **字型**：`getComputedStyle(document.body).fontFamily` 以 `"Public Sans"` 開頭；時鐘 `<time>` 的 fontFamily 以 `"IBM Plex Mono"` 開頭；Network 面板沒有 `fonts.googleapis.com`、`fonts.gstatic.com` 請求。
6. **導覽**：
   - ≥768px：`aside nav[aria-label]` 內 10 個連結，量 `aside` 的寬度為 84px（nav 本身不含右緣邊框），沒有可見的 `[data-testid="mobile-tab-bar"]`。
   - <768px：底欄 5 個目標，每個 `getBoundingClientRect().height >= 44`，頁面上沒有「開啟導覽選單」按鈕。
7. **「更多」面板**：打開、選設定、面板關閉、設定頁出現、「更多」有 `aria-current="page"`；按 Esc 也能關閉，focus 回到「更多」。
8. **Focus**：用 Tab 移到第一個導覽項，`outlineStyle === 'solid'`、`outlineWidth >= 2px`、outlineColor 等於 `--ring`。
9. **主題持久化**：選日盤後重新整理，`<html>` 有 `light` class，`localStorage.theme === 'light'`。
10. **截圖**：存到 `.claude/reviews/ui-audit/<日期>/`，與 `.claude/reviews/style-explore/20261117/c-night-desk-*.png` 對照，外框結構一致。

自動化測試：

- `theme-palette-tokens.test.ts`：新數值與門檻、卡片深淺方向、選取色 205–220°。
- `ui_governance.test.ts`：禁止 backdrop。
- `Shell.test.tsx`、`SidebarNav.test.tsx`、`MobileTabBar.test.tsx`、`MarketClock.test.tsx`、`ThemeToggle.test.tsx`。
- 最後執行 `npm run i18n:zh-tw -- --check` 確認沒有殘留。

**範圍**

- **範圍內**：上列 token、字型、外框、模糊移除、按鈕 variant、主題文案、相關測試、`docs/CHANGELOG.md` 一行。
- **範圍外**：首頁版面與 K 線、各頁內容樣式、頁面自身的溢出、刪除舊 token 別名、市場開收盤狀態判斷、後端任何改動。

## Risks / Trade-offs

- **[風險] 夜盤 `--muted-text` 對 `--hover` 只有 4.88:1，餘裕很小** → 以 token 測試鎖住；日後若調亮 hover，測試會先失敗。
- **[風險] 舊頁面在新 token 下的對比與觀感，可能有個別元件寫死透明度**（例如 `bg-card/72`） → 遷移時以 grep 找出 `/[0-9]+` 透明度寫法，外框與浮層一併改成不透明；頁面內容的透明度留到路線圖 #3、#4。
- **[風險] 新增兩個 npm 依賴（@fontsource）** → 都是純字型檔、OFL 授權、無執行期程式碼；Docker 與桌面打包都會帶入。依 AGENTS.md「優先複用、不新增平行實作」，在 proposal 列明理由。
- **[風險] 底欄只放 4 個目的地，回測、決策訊號在手機多一步** → 以使用頻率排序。若使用者常用回測，可在 change 2 之後調整 `MobileTabBar` 的 items 設定，不必改結構。
- **[取捨] 頂欄暫時沒有搜尋**，首頁搜尋仍在頁面內容裡，直到 change 2 → 這是為了不在 foundation 碰分析流程。

## Migration Plan

1. 照 tasks.md 的順序實作。每個任務完成時，`npm run lint`、`npm run build`、`npm test` 都通過。
2. 上線後若外框或主題有問題，回滾方式是 revert 本 change 的 commits：token 名稱不變、後端與 API 不變、localStorage 鍵不變，回滾不需要資料遷移。
3. 桌面端（`apps/dsa-desktop`）在 Web 建置後重新打包，確認字型檔包含在產物中（檢查 `dist/assets/*.woff2`）。

## Open Questions

- 手機底欄的 4 個主要目的地是否改成「首頁、問股、持股、決策訊號」（以選股換決策訊號）？目前依核心任務排序選了選股，待使用者確認。實作只改設定陣列，不影響其他任務。
