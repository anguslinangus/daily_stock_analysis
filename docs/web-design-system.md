# Web 設計系統（夜盤 Night Desk）

本文件說明 `apps/dsa-web` 的視覺規則、token 與「新增頁面時要遵守什麼、要跑哪些測試」。規則由 `apps/dsa-web/tests/ui_governance.test.ts` 全站守門測試強制執行：任何 `src` 下的 `.ts`／`.tsx` 檔案預設受檢，只有下文「允許的例外」列出的檔案可以例外。

## 1. 主題

- 兩個主題：夜盤（`.dark`，預設）與日盤（`:root`）。主題由 `next-themes` 在 `<html>` 上切換 `dark`／`light` class，`index.html` 內的啟動腳本會在首次繪製前套用已儲存的主題。
- 所有顏色都寫成 `apps/dsa-web/src/index.css` 中 `:root` 與 `.dark` 兩個區塊的 HSL 三元組（例如 `--card: 240 8% 7%;`），元件透過 Tailwind class（`bg-card`、`text-secondary-text`）或 `hsl(var(--card))` 使用。不要在元件裡寫死顏色或引入十六進位色碼字串（守門會擋）。
- 兩個主題的對比由 `tests/theme-palette-tokens.test.ts` 驗證（文字對比 ≥ 4.5:1、狀態徽章文字對 `--card` 與 `--hover` 皆 ≥ 4.5:1）。

## 2. Token 一覽

| Token | Tailwind | 用途 |
| --- | --- | --- |
| `--background` | `bg-background`／`bg-base` | 頁面底色、頂欄、圖示軌 |
| `--card` | `bg-card` | 面板、清單列靜止時的底色 |
| `--elevated` | `bg-elevated` | 比卡片高一階的表面（K 線節點、浮層內容） |
| `--popover` | `bg-popover` | 選單、彈出框 |
| `--hover` | `bg-hover` | 滑過、選取列的中性底色；中性膠囊／標籤底色 |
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

任何元素都不能以 `--primary`、`--primary-subtle`、半透明的 `--primary` 或 `bg-[…--primary…]` 填底；主題與語言選單的選取項是「中性的 `bg-foreground/10` + `text-foreground` + 勾選圖示」（夜盤 `--hover` 與 `--popover` 同值，所以選單內不用 `bg-hover`）。主要按鈕是反白中性（底 `--foreground`、字 `--background`）。`Button` 只有 `primary`、`secondary`、`outline`、`ghost`、`danger`、`danger-subtle` 六個變體。

## 4. 陰影、圓角、玻璃

- 卡片、面板、清單列與控制項在靜止與滑過時都不投影、不位移（`index.css` 的 `:hover` 規則不得有 `transform`，也不得把邊框換成選取色）；用一階明度差與 1px `--border` 區分。可點的 `Card hoverable`（class `card-hover-border`）滑過時只把邊框換成 `--input`。陰影 utility 一律禁止，包括裸 `shadow`、`[box-shadow:…]` 與行內 `boxShadow`；只有全部為 `inset` 的 arbitrary 陰影（畫線用）例外。
- 只有浮層可以有陰影，且用低透明度黑色。允許的浮層檔案：`components/common/Drawer.tsx`、`ConfirmDialog.tsx`、`Tooltip.tsx`、`components/StockAutocomplete/SuggestionsList.tsx`、`components/layout/MobileTabBar.tsx`、`components/theme/ThemeToggle.tsx`、`components/i18n/UiLanguageToggle.tsx`、`components/layout/DesktopUpdateIndicator.tsx`、`components/market-review/MarketReviewRegionSelector.tsx`、`components/settings/SettingsAlert.tsx`、`components/settings/SettingsHelpButton.tsx`。`index.css` 中選擇器名稱含 tooltip／popover／menu／dropdown／dialog／drawer／suggestion／toast 的規則視為浮層。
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
- 清單列（首頁左欄的歷史、自選、今日）是純列：兩欄 grid、1px `--border` 上緣分隔、1px 透明左緣，選取時左緣變 `--primary`、底 `--hover`；列內不放色條、徽章、膠囊或圓點分隔，其他資訊以「・」串在 12px 次行。
- 空、無結果、未設定、失敗狀態一律用 `EmptyState`（只有一種樣式：靠左、1px 實線 `--border` 框、`--card` 底、無圖示），說明這裡會出現什麼，並在有下一步時給動作按鈕。`EmptyState` 不接受 `variant` 或 `icon`。
- 不用原生 `title` 屬性；截斷文字用 `Tooltip`＋`useTextOverflow`（只在真的截斷時出現）。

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
