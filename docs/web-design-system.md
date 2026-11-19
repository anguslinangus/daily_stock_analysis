# Web 設計系統（夜盤 Night Desk）

本文件說明 `apps/dsa-web` 的視覺規則、token 與「新增頁面時要遵守什麼、要跑哪些測試」。規則由 `apps/dsa-web/tests/ui_governance.test.ts` 全站守門測試強制執行：任何 `src` 下的 `.ts`／`.tsx` 檔案預設受檢，只有下文「允許的例外」列出的檔案可以例外。

## 1. 主題

- 兩個主題：夜盤（`.dark`，預設）與日盤（`:root`）。主題由 `next-themes` 在 `<html>` 上切換 `dark`／`light` class，`index.html` 內的啟動腳本會在首次繪製前套用已儲存的主題。
- 所有顏色都寫成 `apps/dsa-web/src/index.css` 中 `:root` 與 `.dark` 兩個區塊的 HSL 三元組（例如 `--card: 240 8% 7%;`），元件透過 Tailwind class（`bg-card`、`text-secondary-text`）或 `hsl(var(--card))` 使用。不要在元件裡寫死顏色或引入十六進位色碼字串（守門會擋）。
- 兩個主題的對比由 `tests/theme-palette-tokens.test.ts` 驗證：文字對 `--background`／`--card`／`--hover` ≥ 4.5:1，`--foreground` 與 `--secondary-text` 對 `--pressed` ≥ 4.5:1，狀態色與漲跌色對 `--card`／`--background`／`--hover` ≥ 4.5:1（選取列上的徽章與帶號數字仍可讀），`--ring` 對 `--hover` ≥ 3:1；`--hover` 與 `--pressed` 的明度階差見第 9 節。

## 2. Token 一覽

| Token | Tailwind | 用途 |
| --- | --- | --- |
| `--background` | `bg-background`／`bg-base` | 頁面底色、頂欄、圖示軌 |
| `--card` | `bg-card` | 面板、清單列靜止時的底色 |
| `--elevated` | `bg-elevated` | 比卡片高一階的表面（K 線節點、浮層內容） |
| `--popover` | `bg-popover` | 選單、彈出框、toast（夜盤 10%，比 `--hover` 暗一階） |
| `--hover` | `bg-hover` | 按鈕滑過、選取項的中性底色、選單／搜尋候選的高亮；中性膠囊／標籤底色 |
| `--pressed` | `bg-pressed` | 按下（`:active`）時的底色，比 `--hover` 深一階 |
| `--secondary` | `bg-secondary` | 次要按鈕、骨架 |
| `--border` | `border-border` | 所有 1px 分隔與面板邊框 |
| `--input` | `border-input` | 輸入框、次要／外框按鈕邊框；可點卡片滑過時的邊框 |
| `--foreground` | `text-foreground` | 主要文字；主要按鈕底色（反白中性） |
| `--secondary-text` | `text-secondary-text` | 次要文字、群組標題、說明 |
| `--muted-text` | `text-muted-text` | 輔助文字、缺值 `—`、零值 |
| `--primary` | `text-primary`、`after:bg-primary`、`border-primary` | 選取色（見第 3 節） |
| `--ring` | `border-ring`、`:focus-visible` outline | 焦點框、拖曳中的匯入區 |
| `--success`／`--warning`／`--destructive` | `text-success`／`text-warning`／`text-danger` | 狀態文字與狀態點 |
| `--market-up`／`--market-down` | `text-market-up`／`text-market-down` | 漲跌（綠漲紅跌），與狀態色分開 |
| `--radius` | `rounded-[var(--radius)]` 或 `rounded-lg` | 唯一的面板與控制項圓角（6px） |

`index.css` 中每個自訂屬性與 class 都必須有人使用，原始碼用到的 `bg-`／`text-`／`border-` 顏色 class 也必須有定義（`findUndefinedColorClasses`）；守門的 census（`findUnusedTokensAndClasses`、`findUnusedTailwindKeys`、`findUnusedUiTextKeys`）會逐一列出零引用的名稱。刪掉最後一個使用處時，同一個改動就要刪掉該 token／class／文案鍵。

## 3. 選取色只畫線

`--primary` 只能用在：

- 目前導覽項、分頁、區間或選取列的 1px 線（`border-l border-primary`，或 `after:`／`before:` 偽元素加 `after:bg-primary`）；
- 焦點框（`--ring`）；
- 文字連結（`text-primary hover:underline`）；
- 圖表的主資料系列（例如持股配置條最長的一列，`components/common/AllocationBarList.tsx`）。

任何元素都不能以 `--primary`、`--primary-subtle`、半透明的 `--primary` 或 `bg-[…--primary…]` 填底；主題與語言選單的已選項是「`text-foreground` + 勾選圖示」，不填底；滑過或鍵盤高亮的項目用 `--hover` 底（夜盤 `--popover` 已與 `--hover` 拆開，對比 ≥ 1.2）。主要按鈕是反白中性（底 `--foreground`、字 `--background`）。`Button` 只有 `primary`、`secondary`、`outline`、`ghost`、`danger`、`danger-subtle` 六個變體。

## 4. 陰影、圓角、玻璃

- 卡片、面板、清單列與控制項在靜止與滑過時都不投影、不位移（`index.css` 的 `:hover` 規則不得有 `transform`，也不得把邊框換成選取色）；用一階明度差與 1px `--border` 區分。可點的 `Card hoverable`（class `card-hover-border`）滑過時只把邊框換成 `--input`。陰影 utility 一律禁止，包括裸 `shadow`、`[box-shadow:…]` 與行內 `boxShadow`；只有全部為 `inset` 的 arbitrary 陰影（畫線用）例外。
- 只有浮層可以有陰影，且用低透明度黑色。允許的浮層檔案：`components/common/Drawer.tsx`、`ConfirmDialog.tsx`、`Tooltip.tsx`、`components/StockAutocomplete/SuggestionsList.tsx`、`components/layout/MobileTabBar.tsx`、`components/theme/ThemeToggle.tsx`、`components/i18n/UiLanguageToggle.tsx`、`components/layout/DesktopUpdateIndicator.tsx`、`components/market-review/MarketReviewRegionSelector.tsx`、`components/settings/SettingsAlert.tsx`、`components/settings/SettingsHelpButton.tsx`、`components/common/ToastViewport.tsx`。`index.css` 中選擇器名稱含 tooltip／popover／menu／dropdown／dialog／drawer／suggestion／toast 的規則視為浮層。
- 圓角只用 `rounded-[var(--radius)]`（6px）、`rounded-[2px]`（徽章、K 線價格標籤、配置條）與 `rounded-full`（狀態點、開關、配置條端點、頂欄圖示按鈕）。禁止 `rounded-xl`／`2xl`／`3xl` 與其他任意值；行內 `style` 的 `borderRadius` 只接受 `var(--radius)`、`2px`、`9999px`、`50%` 或 `0`。
- Tailwind 圓角鍵的實際值：`rounded-sm` = 2px（Tailwind 預設）、`rounded` = 4px（Tailwind 預設）、`rounded-md` = `calc(var(--radius) - 2px)` = 4px、`rounded-lg` = `var(--radius)` = 6px。舊程式仍有 `rounded`／`rounded-md` 的小元件（勾選框、小標籤）；新程式請直接寫 `rounded-[var(--radius)]` 或 `rounded-[2px]`。
- 不用半透明模糊（`backdrop-blur`、`backdrop-filter`）、不用 `glass-*`、不用光暈與裝飾漸層。

## 5. 字級與數字

- 內文 14px，最小可見文字 11px（`text-label`）；守門禁止 `text-xxs`、`text-[Npx]`（N < 11）與 `index.css` 中小於 11px 的 `font-size`。
- 拉丁字型 Public Sans，數字 IBM Plex Mono（`font-mono` 自帶 `tabular-nums`），數字元素加 `data-figure`。中文字回退系統字型（PingFang TC → Microsoft JhengHei → Noto Sans TC）。
- 帶號數字一律用 `apps/dsa-web/src/utils/signedNumber.ts`：`formatSignedNumber`／`formatSignedFigure`（負號為 U+2212 `−`、正數帶 `+`、四捨五入為零時不帶號），顏色用 `signedToneClass`（上漲 `text-market-up`、下跌 `text-market-down`、零或缺值 `text-muted-text`）。
- 缺值一律顯示單一 em dash `—`（`MISSING_FIGURE`），不用 `--` 或 `-`；守門禁止 `'--'`、`'-'` 字串（`replace(x, '-')`、`split('-')` 這類字串運算參數除外）。
- 持股回撤：API 回傳的回撤是非負的虧損幅度，畫面取負號顯示為 `−x.xx%`（`--market-down`），0 為中性。

## 6. 徽章、清單列、空狀態

- `Badge` 沒有底色：狀態變體為狀態色文字＋同色 40% 1px 邊框，中性變體為 `--secondary-text` 文字＋`--input` 邊框，圓角 2px。放在滑過或選取的列上也維持 ≥ 4.5:1。
- 清單列（首頁左欄的歷史、自選、今日）是純列：兩欄 grid、1px `--border` 上緣分隔、1px 透明左緣；互動列加 `selectable-row`，滑過只畫 1px `--input` 外框、選取（`selectable-row-selected`）時左緣變 `--primary`、底 `--hover`（見第 9 節）；列內不放色條、徽章、膠囊或圓點分隔，其他資訊以「・」串在 12px 次行。
- 空、無結果、未設定、失敗狀態一律用 `EmptyState`（只有一種樣式：靠左、1px 實線 `--border` 框、`--card` 底、無圖示），說明這裡會出現什麼，並在有下一步時給動作按鈕。`EmptyState` 不接受 `variant` 或 `icon`。
- 不用原生 `title` 屬性；截斷文字用 `Tooltip`＋`useTextOverflow`（只在真的截斷時出現）。
- `StatusMark` 與 `EmptyState` 分工：`StatusMark` 標一列資料的檢查結果（通過／待查／不符），放在列首；整個區塊沒有資料、載入失敗或尚未設定時用 `EmptyState`，失敗訊息當標題、關閉／重試當動作，外層 `role="alert"`，不在區塊中央放圖示；沒有可用動作的失敗（例：大盤復盤載入失敗）用 `danger` 的 `InlineAlert`。

## 6.1 狀態記號與 emoji

報告、問股與設定畫面不顯示 emoji，也不用字元（▶、U+2715、U+2713）當圖示；狀態用 `components/common/StatusMark.tsx`，圖示用 lucide。本節以碼位（`U+2705` 等）指稱 emoji，文件本身不寫 emoji 字面值。推播、機器人等純文字管道的寫法見下方「文字管道記號」。

| 規則 | 寫法 | 守門測試 |
| --- | --- | --- |
| 狀態記號 | `StatusMark` 以 CSS 畫 6px 形狀、直角、無陰影與底色方塊：`pass` 實心方塊 `--success`、`check` 1px `--warning` 空心方塊、`fail` 旋轉 45° 的實心方塊 `--destructive`、`none` 為 `--muted-text` 的 em dash。三種形狀在灰階下可分辨。根元素帶 `data-status`；面板列傳 `showLabel`，顯示 12px 500 同色標籤（通過／待查／不符），形狀 `aria-hidden`；Markdown 中畫面只有形狀，狀態字改為 `sr-only` 給螢幕閱讀器。每列一個記號，`flex-none whitespace-nowrap`。 | `StatusMark.test.tsx`「labelled %s mark: shape, label color and accessible text」「check is an unfilled outline, pass and fail are filled; only fail is rotated」 |
| 檢查清單 | 進場檢查與作戰計畫共用 `ChecklistRows`：`parseChecklistItem` 把開頭的 `U+2705` `U+2713` → 通過、`U+26A0` → 待查、`U+274C` `U+2717` `U+1F6A8` `U+2757` → 不符，容許前面有 `- ` 或 `**`，並剝掉 `檢查項N：`／`检查项N：`／`Check N:` 前綴。狀態只用狀態色，不用漲跌色。 | `DeskPanels.test.tsx`「maps `U+2705`／`U+26A0`／`U+274C` to 通過／待查／不符」（測試名本身寫字面 emoji）；`ReportPlanPanel.test.tsx` |
| 判讀格 | 不可點的結論（操作建議、趨勢預測）寫成一個面板內的「標籤＋值」：12px 句首大寫 `--secondary-text` 標籤（無字距、不轉大寫）在上，16px 600 值在下；只有動作字依 `getDecisionActionTone` 上狀態色，其餘中性。沒有圖示、彩色底、側邊色條或 hover。 | `ReportOverview.test.tsx`「verdict cells」 |
| Markdown 清理 | 報告 Markdown（`ReportMarkdownBody`）與問股回答都套 `REPORT_REMARK_PLUGINS`（`utils/remarkReportMarks.ts`）：`U+2705` `U+2714` `U+2611` `U+2713` → `pass`、`U+274C` `U+2716` `U+2717` → `fail`、`U+26A0`（含或不含 `U+FE0F`）→ `check`；`U+1F6A8` `U+2757`（清單外屬裝飾，例「`U+1F6A8` 風險警報」）、`U+1F7E2` `U+1F7E1` `U+1F7E0` `U+1F534` `U+26AA` 與 `U+1F4C8` `U+1F4C9`（不同來源代表訊號或漲跌，意義不一）、國旗與其他 emoji 連同後隨空白移除；數字鍵帽（例 `U+0031 U+FE0F U+20E3`）留下數字；`code`／`inlineCode` 原樣保留；只剩 emoji 的連結以原字元作 `aria-label`。「複製 Markdown」與下載仍給原文。 | `remarkReportMarks.test.ts`「%s → %s」「keeps emoji inside inline code and code blocks」；`ReportMarkdownBody.test.tsx`「renders the historical report body without emoji」 |
| 比對碼 | 需要辨認後端／LLM 文字中 emoji 的程式，一律以 `\u{…}` 跳脫寫在 `utils/reportMarks.ts`（`STATUS_EMOJI`、`EMOJI_PATTERN`）；字元集為 `\p{Extended_Pictographic}` 加 Dingbats U+2700–U+27BF 與國旗，保留當文字用的符號（©®™、箭頭區、①–➓、U+2794–U+27BF、‼ ℹ ⌚ ▶ ⬅ 〰 ㊗ 等），其後的 U+FE0F 一併去掉。守門測試直接引用同一個 `EMOJI_PATTERN`。 | `reportMarks.test.ts`「keeps ©, ®, ™ and arrows as text」 |
| 全站禁令 | `src` 下非測試的 `.ts`／`.tsx`（含 `uiText.ts`、`locales/*.ts`、`*.generated.ts`）與 `index.css` 不得出現 emoji 字面值，`utils/reportMarks.ts` 以外也不得出現 emoji 跳脫碼；不得出現圖示方塊：同一個 `className={…}`／`cn(…)`（可跨行）組出固定正方尺寸（`h-N w-N` 同值、含任意值，或 `size-N`）＋置中（`items-center justify-center` 或 `place-items-center`）＋無前綴的狀態／選取色半透明底（`bg-success/10`、`bg-danger/[0.12]`、`bg-[hsl(var(--success)/.1)]` 等）。`hover:`／`active:` 前綴屬互動回饋，不在此規則內（但互動回饋本身仍用第 9 節的中性 `--hover`）。不設例外清單。 | `ui_governance.test.ts`「finds no emoji literal in any application source」「finds no icon tile in any application source」及故意違規案例 |

### 文字管道記號

推播（`src/notification.py`、`templates/*.j2`）、機器人、命令列、日誌與文件是純文字管道，不能用 CSS 畫形狀，改用下列固定語彙。推播不再是例外：上述管道一律不出現 emoji，由 `tests/test_no_emoji_governance.py` 守門。

| 項目 | 寫法 | 範例 |
| --- | --- | --- |
| 通過 | `■`（U+25A0）＋標籤 | zh `■ 通过`、zh-TW `■ 通過`、en `■ Pass`、ko `■ 통과` |
| 待查 | `□`（U+25A1）＋標籤 | zh `□ 待查`、zh-TW `□ 待查`、en `□ Check`、ko `□ 확인 필요` |
| 不符 | `◆`（U+25C6）＋標籤 | zh `◆ 不符`、zh-TW `◆ 不符`、en `◆ Fail`、ko `◆ 불일치` |
| 無狀態 | 不加記號 | 只寫內容 |
| 訊號 | 全形括號包動作字（英文同樣用全形括號，Telegram 不需轉義） | `【减仓】`、`【Reduce】` |
| 計數列 | 動作字＋數字，以 ` · ` 分隔 | `买入 N · 观望 N · 卖出 N` |
| 漲跌幅 | 帶正負號的數字，不加色點 | `+1.23%`、`-0.85%` |
| 標題 | 不加前綴符號 | `## 分析结果摘要` |
| 是／否 | 寫成文字 | `多头排列: 否` |

`■ □ ◆` 只用於上表的狀態語彙，不當裝飾符號；這三個字元不在 `src/report_marks.py` 的 `EMOJI_RE` 範圍內。

## 7. 導覽與頁名

- 桌面（≥ 768px）只有 84px 圖示軌，`<nav>` 名稱為「主導覽」（`layout.railNav`）；手機為底部導覽列，名稱為「底部導覽」（`layout.tabBarNav`），其餘頁面在「更多」抽屜。
- 頁名由 `components/layout/navItems.ts` 的 `NAV_ITEMS[].titleKey` 推導，頂欄 `ShellHeader` 不另外維護路由清單。

## 7.1 文案規則

- 介面上的每一段文字（JSX 文字、`placeholder`／`title`／`aria-label`、toast、對話框、錯誤訊息、文件標題、匯出檔內容）都必須來自語系來源：`src/i18n/uiText.ts` 的 `UI_TEXT`、`src/locales/featureText.ts`（以 `withZhTw` 包裝的表）、`src/locales/screening.ts`、`src/locales/reportComponents.ts`、`src/locales/settingsHelp.ts`、`src/utils/systemConfigI18n.ts`、`src/utils/reportLanguage.ts`、`src/utils/marketPhase.ts`，或 `pickText(language, { zh, en })` 的 `zh` 值。每段文字寫 `zh` 與 `en`，`zh-TW` 由 `npm run i18n:zh-tw` 產生。
- 只用來比對後端資料、不會原樣顯示的中文字串表（例如後端 `operation_advice` 關鍵字、選股進度訊息），留在原處，並在所屬陳述式前加單行註解 `// zh-match: <比對的資料>`。`console.*` 引數、正規表示式、註解、測試檔與 `*.generated.ts` 不受限制。
- `tests/zh_literal_governance.test.ts`（`findHardcodedZhLiterals`）解析 `src` 下所有 `.ts`／`.tsx`，發現寫死的中文字面值即失敗，並列出檔案、行號與文字。
- 後端回傳附穩定 id 的顯示文字（策略、選股策略、大盤復盤列、回測狀態、資料中心狀態與警告碼、設定選項、文件連結標籤、設定檢查代碼），前端依 id 查表，查不到才顯示後端原文。
- 台灣用語：`src/i18n/zhTwOverrides.ts` 的片語覆寫在 OpenCC 轉換前生效；`src/i18n/__tests__/zhTw.test.ts` 的禁用詞測試（型別、訪問、隻、計劃、工作臺、身份憑證、告警、渠道、默認、加載、數據、程序）掃描所有 zh-TW 生成資料，例外以 key 列在測試旁並附理由。

## 8. 新增頁面的步驟

1. 在 `components/layout/navItems.ts` 的 `NAV_ITEMS` 加一筆（`labelKey`、`titleKey`、`to`、`icon`），並在 `App.tsx` 加路由；若要出現在手機底部列，調整 `MOBILE_PRIMARY_NAV_KEYS`，否則加到「更多」順序。
2. 文案加到 `src/i18n/uiText.ts` 的 `zh` 與 `en` 表（或 `src/locales/*.ts`），再執行 `npm run i18n:zh-tw` 產生台灣繁體；需要台灣用語時在 `src/i18n/zhTwOverrides.ts` 加覆寫。
3. 版面只用第 2 節的 token class 與既有元件（`DeskPanel`、`Card`、`Button`、`Badge`、`EmptyState`、`Tooltip`、`InlineAlert`），不新增平行實作。
4. 若新元件是浮層（選單、彈出框、對話框、抽屜）且需要陰影，必須把檔案加進 `ui_governance.test.ts` 的 `FLOATING_SHADOW_FILES`，這是刻意的摩擦，review 時要說明理由。
5. 在 `apps/dsa-web` 執行：

```bash
npx tsc -b --noEmit
npm run lint
npx vitest run tests/ui_governance.test.ts tests/theme-palette-tokens.test.ts tests/zh_literal_governance.test.ts src/i18n/__tests__/zhTw.test.ts
npm run i18n:zh-tw -- --check
npm run build
npm test
```

6. 在 1440／1024／768／390／360 寬、夜盤與日盤各看一次：沒有選取色填底、沒有靜止陰影、沒有 `backdrop-filter`、沒有小於 11px 的文字、沒有 `title` 屬性、頁面沒有水平捲動。


## 9. 互動狀態

每個可按元素都要有 default、hover、pressed、focus、disabled；有寫入的動作還要有 loading、error、success。回饋只用底色、邊框、文字、游標、`:active`、焦點框、載入狀態與 `aria-live`，不用模糊、靜止陰影、hover 位移或 `--primary` 填底。

| 狀態 | 寫法 | 守門測試 |
| --- | --- | --- |
| default（游標） | `index.css` `@layer base`：啟用的 `button`、`[role=button／tab／menuitem／menuitemradio／option／switch／checkbox／radio]`、`summary`、`select`、`a[href]`、勾選類 `input` 與包著勾選框的 `label` 為 `cursor: pointer`；`:disabled`／`[aria-disabled="true"]` 為 `not-allowed`。K 線繪圖區為 `cursor-crosshair`。不要在有 `onClick` 的元素寫 `cursor-default`／`cursor-auto`。 | `ui_governance.test.ts`「keeps the pointer and not-allowed cursor rules in the base layer」「finds no blocked cursor, disabled pointer-events-none or stray role="tab" in any application source」 |
| hover | `Button` 各變體與 `SHELL_SLOT_BUTTON_CLASS` 用 `enabled:hover:`（停用時不亮）；中性按鈕 `enabled:hover:bg-hover`；文字連結 `hover:underline` 並維持原色；底線分頁文字轉 `--foreground` 並先畫 1px `--input` 底線。`--hover` 對 `--card`／`--background`／`--popover` ≥ 1.2、對 `--elevated` ≥ 1.1，且不可與 `--popover`／`--elevated` 同值。 | `theme-palette-tokens.test.ts`「hover and pressed surface steps」 |
| pressed | 用 `active:`（不包 hover media query，觸控也會出現）：中性變體 `active:bg-pressed active:border-foreground/40`；`primary`／`danger` 填色再深一階。`--pressed` 對 `--hover` ≥ 1.1，且在 `--hover` 遠離 `--card` 的那一側。`Button` 六個變體與 `SHELL_SLOT_BUTTON_CLASS` 都必須有 `active:` 底色或邊框。`@layer base` 的 `:active` 後備底色只套在控制項；連結只在排成控制項（`.flex`／`.inline-flex`／`.grid`／`.block` 或控制項 role）時套用，行內文字連結與 `.prose`／`.chat-prose`／`.home-markdown-prose` 內的元素不上色。 | `ui_governance.test.ts`「gives every Button variant and the shell slot button a pressed (active:) background or border」「scopes the :active pressed fallback away from inline text links and rendered prose」；`theme-palette-tokens.test.ts`「places --pressed on the far side of --hover from --card」 |
| focus | 全站唯一的 2px `--ring` outline（`:focus-visible`）；`SHELL_SLOT_BUTTON_CLASS` 不再用 1px ring。放在會捲動（`overflow-*-auto`）容器裡的項目（底線分頁、分析選項策略清單）用 `focus-visible:[outline-offset:-2px]` 內縮，避免被裁切。 | `theme-palette-tokens.test.ts`「ring / hover >= 3:1」（夜盤與日盤） |
| disabled | 原生 `disabled` + `disabled:cursor-not-allowed disabled:opacity-50`，不可加 `pointer-events-none`。可修正的停用原因用 `Button` 的 `disabledReason`：12px `--muted-text` 文字並以 `aria-describedby` 連結。只要傳了這個 prop（啟用時傳 `undefined` 也算），按鈕就包在固定的外框裡（版面類別用 `wrapperClassName`），原因那一行一直保留（不顯示時 `invisible` + `aria-hidden`），切換停用狀態時周圍 0px 位移。`disabledReasonPlacement="below"`（預設）在按鈕下方保留一行；`"overlay"` 給單列的頂欄：768px 以上浮在按鈕左側、垂直置中（蓋在前一個欄位的尾端，不越過頂欄下框線）不佔位，768px 以下成為整列寬的下一行（呼叫端的 flex 列要 `max-md:flex-wrap`）。停用（`opacity-50`）後的 primary 與 outline 標籤對比仍 ≥ 3:1。 | `ui_governance.test.ts`「reports a button that blocks its cursor with file and line」；`Button.test.tsx`「keeps the same wrapper and sibling structure when disabled toggles」；`theme-palette-tokens.test.ts`「disabled button legibility (opacity-50)」 |
| loading | `Button` 傳了 `isLoading`（即使為 `false`）或 `loadingText` 時，原標籤與處理中標籤疊在同一格，寬度取兩者較大，處理中前後寬度不變；處理中標籤要說出動作，一律寫成「動詞 + 中…」（U+2026，例：加入中…、送出中…、提交中…；英文 `Submitting…`），不要用 `...` 或省略刪節號，並設 `aria-busy="true"`。資料刷新保留版面：區塊設 `aria-busy`，數字換成同尺寸的 `--hover` 條（`[data-report-region][aria-busy="true"] [data-figure]`，含 K 線價格標籤與 SVG 文字）；首頁切換報告時中欄與右欄都設 `aria-busy`，舊報告的「加入自選」「分享」停用到新報告載入。 | `src/components/common/__tests__/Button.test.tsx` |
| selected | 可選項目（清單列、設定分類、選股熱點列、`aria-pressed` 切換鈕）用 `selectable-row`：未選取滑過 = 底色不變 + 1px `--input` 外框；選取（`selectable-row-selected` 或 `[aria-pressed="true"]`）= `--hover` 底 + 1px `--primary` 左緣，滑過不變；按下 = `--pressed`。宿主元素要有 1px 左邊框。底線分頁一律用 `components/common/UnderlineTabs.tsx`（`tabs` 模式輸出 ARIA tabs、`filter` 模式輸出 `aria-pressed` 按鈕，方向鍵切換，768px 以下 44×44）。分頁列會水平捲動，所以選取線畫在分頁盒內（`after:bottom-0`），焦點框內縮；`value` 對不到任何分頁時第一個分頁保留 `tabIndex=0`。 | `ui_governance.test.ts`「never paints a hovered selectable item like the selected one in index.css」「reports a role="tab" rendered outside UnderlineTabs」；`tests/card-hover-styles.test.ts`、`tests/home-selection-lines.test.ts` |
| error | 失敗留在發起動作的區塊（例：選股執行失敗在「執行選股」卡片內、建立帳戶失敗在建立帳戶表單內）：`ApiErrorAlert`（`role="alert"`）顯示失敗內容、依 `error.category` 取 `errors.nextStep.<category>` 的下一步。下一步提到按鈕時以 `{action}` 帶入實際按鈕名稱；沒有傳 `onAction` 時改用 `errors.nextStepNoAction.<category>`，不提不存在的按鈕。表單的重試走表單送出（`requestSubmit()`），用目前欄位值重新驗證，成功後照常清空；後端原文只放在「查看詳情」。HTTP 422 歸為 `validation` category：主文是我們的「部分欄位沒有通過檢查」，下一步「修正欄位後再送出」，`fieldErrors`（`detail[].loc` 最後一段 → `msg`）用來把對應欄位設 `aria-invalid`，並在欄位下方顯示 12px `--destructive` 的「請檢查此欄位的內容」（`aria-describedby` 連結）；共用的 `.input-surface[aria-invalid="true"]` 一律畫 1px `--destructive` 邊框。一般 `http_error`／`unknown` 的後端或執行期原文（`messageIsRaw`）不當主文：`ApiErrorAlert` 顯示「請求未成功完成（HTTP 500）」等我們的文字，原文只在「檢視詳情」。同一動作重試或成功時移除舊錯誤；加入自選失敗依股票代碼記錄，只在該股報告顯示，換報告時清掉。 | `src/components/common/__tests__/ApiErrorAlert.test.tsx` |
| success | 成功一律推 toast，不用 `role="alert"` 或成功色 `InlineAlert`（例：大盤復盤已提交／完成、AI 設定已儲存、帳戶建立成功）。殼層永遠掛載一個 `ToastViewport`（`role="status"`、`aria-live="polite"`），以 `stores/toastStore.ts` 的 `pushToast({ message, action? })` 推送；顯示 5 秒，滑鼠停留與焦點在內分開記錄，兩者都離開才恢復倒數，至多一個後續動作。文案只用介面文字與對照表（例：市場代碼 `cn,us` → 「A 股 + 美股」），不插入後端原文。進行中的提示用 `InlineAlert role="status"`。設定頁基礎設定儲存仍由 `StickyActionBar` 讀出。 | `src/stores/__tests__/toastStore.test.ts`、`src/components/common/__tests__/ToastViewport.test.tsx` |

數值（WCAG 相對亮度）：

| 主題 | `--hover` | `--pressed` | `--popover` | `--elevated` | hover／card | hover／background | hover／popover | pressed／hover |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 夜盤 | `240 4% 17%` | `240 4% 21%` | `240 4% 10%` | `240 4% 13%` | 1.32 | 1.26 | 1.23 | 1.15 |
| 日盤 | `240 6% 88%` | `240 6% 84%` | `0 0% 100%` | `0 0% 100%` | 1.33 | 1.22 | 1.33 | 1.11 |

其他規則：

- 觸控：768px 以下，`Button` 各尺寸、殼層頂欄按鈕、抽屜關閉鈕、底線分頁與持股／設定清單的勾選框標籤命中區 ≥ 44×44（勾選框以標籤或 padding 擴大命中區，不放大可見方框）。
- 選單：主題與介面語言選單共用 `hooks/useMenuKeyboard.ts`：Enter／Space／↓ 開啟並聚焦已選項、↑ 開啟並聚焦最後一項，↑↓ 循環、Home／End，Enter／Space 選取並關閉，Esc 關閉並回到按鈕，Tab 關閉。
- 股票搜尋：輸入框是 ARIA combobox，`aria-activedescendant` 指向唯一的高亮候選；滑鼠與方向鍵共用同一個高亮，高亮為實色 `--hover` + 1px `--input` 左緣。輸入值先存在元件內，父層（例：頂欄 slot）晚一個 render 才回傳的 `value` 不會蓋掉快速輸入的字。
- 捲軸：`:root` 為 `color-scheme: light`、`.dark` 為 `color-scheme: dark`，浮層與候選清單的原生捲軸與角落跟著主題。
- 換頁：殼層在 `pathname` 改變時捲回頂端；只改 query／hash 時保留位置。
- 「更多」抽屜開著時，底部導覽的「更多」標為目前項並設 `aria-expanded="true"`；原本的路由分頁同時拿掉 primary 線與 `aria-current="page"`。
