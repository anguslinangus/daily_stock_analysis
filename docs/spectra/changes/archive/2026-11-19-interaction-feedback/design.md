## Context

- 來源：Uma 的互動測試報告 `.claude/reviews/ux-test/20261119/report.md`（HEAD 12a3bacc，127.0.0.1:8001，寫入 0 次、9 次寫入嘗試全被 mock 攔截），截圖 `01-home-1440-initial.png`～`31-mobile-more-drawer.png`，原始量測 `raw/*.json` 與量測腳本 `raw/audit.js`、摘要腳本 `raw/summarize.py`。
- 量測方式（讀 `raw/audit.js` 確認）：掃 `button, a[href], [role=button|tab|menuitem|option|switch|checkbox], input, select, textarea, summary, [tabindex]`；對每個元素把 CSSOM 中 `:hover`／`:active`／`:focus-visible` 規則的宣告強制套上，比較套用前後的有效底色對比（`bgCR`）與文字、邊框、外框、底線、透明度差異；只走「目前 media 成立」的規則，所以 390px 觸控模擬下 Tailwind v4 的 `hover:`（包在 `@media (hover: hover)`）不會被計入 — 這正是 C1 的量法。
- 現況（開原始碼確認）：
  - `apps/dsa-web/src/index.css`：`.dark` 的 `--hover`、`--popover`、`--elevated` 都是 `240 4% 13%`；`:root` 的 `--hover` 是 `240 6% 93%`；沒有 `--pressed`；`@layer base` 只有 `body`、`:focus-visible`（2px `--ring` outline）、`::selection` 與表單字型重設，沒有游標規則。`.home-history-item:hover` 與 `.home-history-item-selected` 都畫 `--hover`。`--autocomplete-hover-bg` 是 `--hover` 的別名，`SuggestionsList.tsx` 再以 `/25` 透明度使用。
  - `components/common/Button.tsx`：`NEUTRAL_STYLES` 只有 `hover:bg-hover`；`ghost`、`danger`、`danger-subtle` 沒有 `active:`；共用 class 含 `disabled:pointer-events-none`；`isLoading` 時以 `loadingText ?? t('common.processing')` 取代內容（寬度會變）。
  - `components/layout/shellSlotStyles.ts`：`SHELL_SLOT_BUTTON_CLASS` 沒有 `active:`，焦點用 `focus-visible:outline-none focus-visible:ring-1`。
  - `components/common/ToastViewport.tsx` 只是一個固定定位的外框，全專案沒有呼叫端；全站 `aria-live` 只出現在 `StickyActionBar.tsx`（2 處）與 `KLineChart.tsx`（1 處）。
  - `components/common/ApiErrorAlert.tsx` 已有 `actionLabel`／`onAction`，`api/error.ts` 的 `ParsedApiError.category` 有 13 種分類，可直接對應「下一步」文案。
  - `ThemeToggle.tsx` 與 `UiLanguageToggle.tsx` 都是 `role="menu"` + `menuitemradio`；前者沒有任何鍵盤處理，後者只處理 Escape。
- 限制：`docs/web-design-system.md` 的夜盤規則與 `apps/dsa-web/tests/ui_governance.test.ts` 全站守門（不模糊、選取色只畫 1px 線、靜止不投影、hover 不位移）。`docs/spectra/specs/web-visual-theme/spec.md` 要求文字與狀態徽章對 `--hover` ≥ 4.5:1，所以調亮／調暗 `--hover` 會連動文字與狀態色。

## 設計依據

本章引用三組規則，其餘決策都以它們為準。技能之間衝突時：可用性與資料可信度 > 專案既有 token 與元件 > skill 美學偏好。

| 規則 | 出處 | 用在 |
| --- | --- | --- |
| 「Every interactive component has: default, hover, focus, active, disabled, loading, error. Don't ship with half of these.」 | impeccable `reference/operate.md`（Operate 模式） | Button 六個變體與殼層按鈕都補齊 hover／active／focus／disabled／loading |
| 「Every control needs appropriate default, hover, focus, active, disabled, loading, error, and success behavior」「Walk the complete path again with mouse, keyboard, and touch」 | impeccable `reference/polish.md` | 量測同時跑滑鼠（1440）與觸控（390），選單補鍵盤 |
| 「Touch targets: Interactive elements < 44x44px」（並引 WCAG 2.5.8 的 24px 下限） | impeccable `reference/audit.md` | 手機觸控目標 44px（W8） |
| 「States: hover, disabled, loading, error, empty」為品質下限 | impeccable `reference/craft-floor.md` | 驗收表涵蓋每一種狀態 |
| 「for every row and control, its hover, selected, focus and disabled state. Look at each one in the browser.」 | design-taste-frontend `references/app-screens.md` §2.6 Build the states | 每項驗收都要在瀏覽器量，不只看程式 |
| 「Motion is feedback: press, hover, focus, a menu or a sheet opening」「Nothing on the screen performs an entrance」 | app-screens.md（App screens have no motion floor） | 回饋只用狀態變化，不加進場動畫、不位移 |
| 「Hover and selected: a 1px outline … In a list that drives a detail pane, the selected row takes the `--active` fill … so it cannot be mistaken for a focus ring or a hover」 | app-screens.md 清單列規則 | 「可選項目 hover 畫框、選取填底」決策（W1） |
| 「Disabled controls stay legible and say why they are disabled」 | app-screens.md 控制項規則 | `disabledReason`（W2） |
| 「Loading: the final layout with each value replaced by a flat grey bar at its real size … no shimmer gradient, and no shift of the layout」「A refresh of data already on screen keeps the old values」 | app-screens.md §11 | 用量期間切換、首頁報告載入（W5、S1） |
| 「Error: inside the block that failed, never as a full-screen …」 | app-screens.md §11 | 失敗留在原區塊、附重試與下一步（W3） |
| 「A limit that remains … stays visible beside the field and is tied to it with `aria-describedby`」 | design-taste-frontend `SKILL.md` Components | 警示表單欄位錯誤（W7） |
| 「No glass」「No shadows on things at rest」「No gradients」 | design-taste-frontend House rules；`docs/web-design-system.md` §3–4 | 所有回饋只用底色、邊框、文字、游標、`:active`、焦點、載入、`aria-live` |

## Goals / Non-Goals

**Goals:**

- 全站每個可按元素：指標游標、可見 hover、可見按下（含觸控）、2px 焦點框、停用時說明原因且顯示禁止游標。
- hover 與選取看得出差別；股票搜尋的鍵盤高亮看得見且讀屏可讀。
- 寫入動作的結果一律被看見並被讀出：成功走 toast、失敗留在原區塊並附下一步與重試。
- 用 token 測試與治理測試鎖住上述契約，並把規則寫進 `docs/web-design-system.md`。
- 涵蓋報告全部 Critical（C1–C4）、Warning（W1–W8）與 Suggestion S1、S2、S3、S4、S6、S8。

**Non-Goals:**

- S5（頂欄搜尋框極快輸入掉字，受控 input 競態）：屬輸入狀態管理，不是回饋樣式，風險與修法不同，另開 change。
- S7（分析選項 popover 的策略名為簡體，如「默认多头趋势」「均线金叉」）：屬文案在地化，記為後續 follow-up，建議併入下一個在地化 change。
- S9（決策訊號列）已正確，不動。
- 不改後端 API 與回應格式；不新增 UI 套件；不加進場動畫、不加 hover 位移或陰影；不改選取色的用途規則。

## Decisions

### 夜盤與日盤的 hover／pressed 數值

數值以 WCAG 相對亮度公式逐一計算（與 `tests/theme-palette-tokens.test.ts` 同公式），同時滿足「hover 對每個表面 ≥ 1.2」與既有的「文字、狀態色對 `--hover` ≥ 4.5:1」：

| Token | 夜盤（`.dark`）現值 → 新值 | 日盤（`:root`）現值 → 新值 | 原因 |
| --- | --- | --- | --- |
| `--hover` | `240 4% 13%` → `240 4% 17%` | `240 6% 93%` → `240 6% 88%` | 對卡片 1.32／1.33、對底色 1.26／1.22 |
| `--pressed`（新增） | `240 4% 21%` | `240 6% 84%` | 對 `--hover` 1.15／1.11 |
| `--popover` | `240 4% 13%` → `240 4% 10%` | 不變 `0 0% 100%` | 夜盤拆開與 `--hover` 同值；hover 對浮層 1.23 |
| `--elevated` | 不變 `240 4% 13%` | 不變 | 靜止的抬升面（JSON 檢視、分頁器、決策訊號顯示等元件引用）不動；hover 對它 1.13，門檻 1.1 |
| `--muted-text` | `225 4% 56%` → `225 4% 58%` | `225 4% 41%` → `225 4% 39%` | 對新 `--hover` 維持 ≥ 4.5（4.61／4.61） |
| `--destructive`、`--market-down` | `350 73% 62%` → `350 73% 66%` | `352 64% 47%` → `352 64% 43%` | 徽章與跌幅數字在選取列上 ≥ 4.5（4.61／4.78） |
| `--color-success`、`--market-up` | 不變 | `152 71% 27%` → `152 71% 25%` | 日盤對 `--hover` 4.77 |
| `--color-warning` | 不變 | `39 100% 27%` → `39 100% 26%` | 日盤對 `--hover` 4.73 |

替代方案：(a) 只照報告建議把日盤 `--hover` 調到 90%：對底色只有 1.16，不達 1.2，且日盤 success 4.47、danger 4.37 掉到 4.5 以下，仍要調狀態色，不採用。(b) 讓漲跌色與狀態色分家（只調 `--destructive` 不調 `--market-down`）：畫面上會出現兩種紅，且跌幅數字也出現在選取列上，不採用。(c) 夜盤 `--elevated` 一起降到 10%：靜止抬升面與卡片只差 1.07，失去層次，不採用。

### 可選項目 hover 畫框、選取填底

清單列、設定分類、選股熱點列、工具表選取列、`aria-pressed` 切換鈕：選取 = `--hover` 底 + 1px `--primary` 邊線（沿用現行選取樣式，徽章對比因此仍以 `--hover` 計）；未選取項 hover = 底色不變 + 1px `--input` 框（`inset 0 0 0 1px` 或改邊框色）；選取項 hover 不變；按下 = `--pressed` 底。實作為 `index.css` 中一組共用 class（`selectable-row` 與其 `-selected` 修飾），首頁三種列、設定分類、回測切換鈕改用它。

替代方案：選取改用 `--pressed` 底、hover 用 `--hover` 底 — 選取列的 `--muted-text` 次行對 `--pressed` 只有 3.48／3.75，不達 4.5，不採用。

底線分頁另做共用元件 `UnderlineTabs`：hover 文字轉 `--foreground` 並先畫 1px `--input` 底線、按下 `--pressed` 底、選取才是 1px `--primary` 底線、方向鍵切換、手機 44×44。

### 結果回饋走 Toast 與區塊內錯誤

- 成功：`stores/toastStore.ts`（zustand，與既有 `stores/` 一致）提供 `pushToast({ message, action? })`；`Shell` 永遠掛載 `ToastViewport`，外層 `role="status" aria-live="polite"`，toast 顯示 5 秒，滑鼠停留或焦點在內時暫停；浮層樣式（`--popover` 底、1px `--border`、低透明度黑色陰影），所以 `ToastViewport.tsx` 加入治理測試的浮層檔案清單。
- 失敗：沿用 `ApiErrorAlert`，新增 `nextStep` 顯示（由 `ParsedApiError.category` 對應 `errors.nextStep.<category>` uiText 鍵），`role="alert"`，`actionLabel={t('common.retry')}` 重送同一請求；同一動作重試或成功時清掉該錯誤。後端原文降為次要細節。
- 首頁 `TaskPanel` 的狀態文字放進 polite live region；分析 202 送出時推一則「已送出分析，完成後會出現在歷史清單」。

替代方案：失敗也用 toast — 錯誤離開原區塊、5 秒後消失，使用者找不到重試，違反 app-screens §11，不採用。

### 處理中按鈕疊放兩個標籤保持寬度

`Button` 的內容改為單一 grid 格疊放「原標籤」與「處理中標籤」，不顯示的那個設 `invisible`（仍佔位），寬度 = 兩者取大，處理中前後寬度差 0。處理中標籤要說出正在做什麼（加入中…、送出中…、儲存中…），新增對應 uiText 鍵。

替代方案：處理中時以 JS 量寬度寫 `min-width` — 字型載入或語系切換時量錯，且多一次 layout，不採用。

### 停用原因用可見提示文字

`Button` 新增 `disabledReason?: string`：有值且停用時，在按鈕旁渲染 12px `--muted-text` 文字並以 `aria-describedby` 連結；移除 `disabled:pointer-events-none`，保留 `disabled:cursor-not-allowed`。

替代方案：用 `Tooltip` 顯示原因 — 原生 `disabled` 按鈕無法取得鍵盤焦點，鍵盤與觸控使用者看不到，不採用。

### 量測沿用 Uma 的 audit.js

驗收以同一支 `.claude/reviews/ux-test/20261119/raw/audit.js` 在相同條件重跑（寫入以 mock 攔截、不觸發真實分析或儲存），輸出存到 `.claude/reviews/ux-test/<YYYYMMDD>/raw/`（本地產物，不入庫），並用 `raw/summarize.py` 產生前後對照。腳本不改；本 change 額外需要的檢查（autocomplete、aria-live、寬度差、用量 aria-busy）以 DevTools `evaluate_script` 的小段程式量，寫進同一份報告。

## Implementation Contract

**行為（使用者看到的）**

- 滑過任何可按元素：游標變手指，底色、邊框或文字至少一項改變；在卡片、底色、浮層上的 hover 底色對比 ≥ 1.2。
- 按下任何按鈕或連結（滑鼠或手指）：出現 `--pressed` 底或填色加深，放開恢復。
- 停用按鈕：禁止游標，旁邊有一行說明原因。
- 清單列：滑過只出現 1px 框；選取才有底色與 1px 選取色邊線；點下當下就標為選取，報告區顯示同版面的載入條。
- 股票搜尋：↓／↑ 或滑鼠移動時，只有一個候選高亮且看得見；讀屏讀出目前候選。
- 寫入結果：成功出現 toast（讀屏會讀），失敗在原區塊顯示下一步與「重試」，之後成功會清掉舊錯誤。
- 主題與語言選單：鍵盤可開、可移動、可選、Esc 關閉並回到按鈕。
- 手機：列出的控制項 ≥ 44×44；「更多」抽屜開著時「更多」標為目前項。

**介面／資料形狀**

- token：`--pressed`（`:root` 與 `.dark`）；Tailwind 色彩鍵 `pressed`（`bg-pressed`）。
- `Button` props：新增 `disabledReason?: string`；`loadingText` 沿用；內容改為疊放結構。
- `UnderlineTabs` props：`items: { id: string; label: ReactNode; panelId?: string }[]`、`value: string`、`onChange(id)`、`mode: 'tabs' | 'filter'`（`tabs` 輸出 ARIA tabs；`filter` 輸出 `aria-pressed` 按鈕）、`ariaLabel: string`。
- `toastStore`：`pushToast({ message: string; action?: { label: string; onSelect: () => void } }): string`、`dismissToast(id)`。
- `useMenuKeyboard({ open, setOpen, itemCount, checkedIndex, triggerRef })` 回傳 trigger 與 item 的 props（`onKeyDown`、`tabIndex`、`ref`）。
- `ApiErrorAlert`：新增 `nextStep?: string`（預設由 `error.category` 取 `errors.nextStep.<category>`），外層 `role="alert"`。
- 新增 uiText 鍵（`zh` 與 `en`，繁中走 `zhTwOverrides.ts`）：`errors.nextStep.<13 種 category>`、各動作的處理中標籤、各停用原因、toast 成功文案（如 `toast.watchlistAdded`、`toast.analysisAccepted`、`toast.alertCreated`）。

**失敗模式**

- toast store 未掛載（單元測試直接渲染元件）時，`pushToast` 不丟錯，只記錄於 store。
- 首頁報告載入失敗：選取還原到前一列，報告區顯示錯誤與重試；連續點不同列時只呈現最後一個請求的結果。
- 選單在沒有可選項時，方向鍵不做事。

**驗收條件**（1440×900 與 390×844 觸控模擬；夜盤與日盤；路由 `/`、`/chat`、`/screening`、`/portfolio`、`/decision-signals`、`/backtest`、`/alerts`、`/data`、`/usage`、`/settings`）

| # | 量什麼 | 怎麼量 | 門檻 |
| --- | --- | --- | --- |
| A1 | 啟用、非文字輸入的互動元素中 `cursor: pointer` 比例（K 線繪圖區為 `crosshair`） | `audit.js` 的 `cursor` 欄 | 100%（基準 50.2%） |
| A2 | 停用元素中 `cursor: not-allowed` 且有 `aria-describedby` 指向可見文字 | `audit.js` 的 `disabled`、`cursor` 欄 + 檢查 `aria-describedby` | 100% |
| A3 | 「hover 無變化」元素數（`hover.bgCR < 1.1` 且 `hover.diffs` 為空），1440 | `summarize.py` 的 NOHOVER 旗標 | 0 |
| A4 | 有 hover 填底的元素，`hover.bgCR` | `audit.js` | 每個表面 ≥ 1.2，夜盤與日盤 |
| A5 | 啟用的按鈕與連結中 `:active` 有變化（`active.bgCR ≥ 1.1` 或 `active.diffs` 非空），390 | `audit.js` | 100%（基準 7／309） |
| A6 | 選取項與同組未選取項 hover 時底色相同的組數（首頁歷史列、設定分類、回測切換鈕、選股熱點列） | `evaluate_script` 比較兩者計算後底色 | 0 |
| A7 | 股票搜尋輸入 `PL` 後按 ↓：`aria-activedescendant` = 高亮項 `id`；高亮項對清單底色對比 | `evaluate_script` | 100%；≥ 1.2（夜盤 1.23、日盤 1.33） |
| A8 | 9 個列出的寫入動作（mock 回成功與失敗各一次）結果出現在 `role="status"`／`role="alert"`／`aria-live` 區域 | `evaluate_script` 監看 live region 文字 | 9／9，失敗皆有「重試」 |
| A9 | 390 下加入自選、分享、報告分頁、更多抽屜關閉、持股與設定勾選框的命中區 | `audit.js` 的 `w`、`h` | 全部 ≥ 44×44 |
| A10 | 加入自選處理中前後寬度差 | `evaluate_script` 讀 `getBoundingClientRect().width` | 0px（±0.5） |
| A11 | 用量切換期間：點下 100ms 內 `aria-busy="true"` 且看不到上一期數字 | `evaluate_script` + 慢速 mock 1.5s | 通過 |
| A12 | 主題選單：Enter 開啟焦點在選取項、↓ 移動、Enter 選取並關閉、Esc 關閉回到按鈕 | 鍵盤操作 + `document.activeElement` | 通過 |
| A13 | 自動化測試 | `npm run lint`、`npm run build`、`npm test`（含 `tests/theme-palette-tokens.test.ts`、`tests/ui_governance.test.ts`） | 全綠 |

**範圍**

- 範圍內：`apps/dsa-web` 的 token、共用元件（Button、殼層按鈕、UnderlineTabs、ToastViewport、ApiErrorAlert、Checkbox、Drawer 關閉鈕、選單）、提案列出的頁面遷移、token 與治理測試、`docs/web-design-system.md` 新增「互動狀態」章節、`docs/CHANGELOG.md`。
- 範圍外：後端與 API、S5、S7、新套件、動畫、頁面版面重排、文案全面改寫（只新增本 change 需要的鍵）。

## Risks / Trade-offs

- [日盤 `--hover` 88% 讓表格中 `--border`（90%）分隔線在選取列上幾乎看不見] → 選取列另有 1px `--primary` 邊線；在 A6 截圖時一併檢查表格選取列。
- [漲跌色與狀態色明度微調，K 線與圖表顏色跟著變] → 只動 2–4 個百分點；`KLineChart.test.tsx` 的 mock token 改為新值；最終截圖巡檢 K 線與持股配置條。
- [移除 `disabled:pointer-events-none` 後，停用按鈕會收到點擊事件] → 原生 `disabled` 屬性本來就不會觸發 `onClick`；以 `aria-disabled` 實作的少數控制項需在 handler 內提早返回，治理測試只允許原生 `disabled`。
- [toast 與既有 `StickyActionBar` 的 live region 同時讀出] → 設定頁儲存仍由 StickyActionBar 負責，不再推 toast；規則寫進設計文件。
- [夜盤 `--popover` 降到 10%，浮層與底色（9%）只差一階] → 浮層本來就有 1px `--border` 與浮層陰影；截圖檢查主題選單、分析選項、股票搜尋三個浮層。
- [`audit.js` 只量 CSS 規則，量不到以 JS 切換的 class] → A6–A12 另以 `evaluate_script` 實測。

## Migration Plan

1. 擴充：token、游標規則、Button／殼層按鈕、`UnderlineTabs`、可選列 class、toast store 與 `ToastViewport` 掛載、`ApiErrorAlert` 下一步、選單鍵盤、「更多」目前項；共用元件的治理測試同步加入。每步舊寫法仍可運作。
2. 遷移：首頁清單與分頁、股票搜尋、報告區、工具頁、表單頁，各自一個任務。
3. 收斂：刪除 `disabled:pointer-events-none`、清單列的 hover 填底、`--autocomplete-hover-bg`、選單的 `bg-foreground/10`；治理測試擴大為全站；更新 `docs/web-design-system.md` 與 `docs/CHANGELOG.md`；以 `audit.js` 重跑量測。
4. 回滾：每個任務獨立可回退；token 變更集中在 `index.css` 兩個區塊與 token 測試，回退這兩個檔案即可還原色值。

## Open Questions

無。需要使用者確認的預設值列在提案回報中（日盤 hover 88%、漲跌色微調、toast 5 秒、失敗不走 toast）。

## Implementation Notes（實作時修正的前提）

- **A3 與「選取項滑過不變」衝突**：spec「Hover is distinct from selection」要求選取項滑過時外觀不變，`audit.js` 會把它們算成「hover 無變化」。A3 改以「排除已選取／目前項（`aria-selected`、`aria-pressed`、`aria-current`、`.selectable-row-selected`、已勾選）」計數；被排除的數量另列（1440 夜盤與日盤各 6 個）。
- **A1 分母**：`audit.js` 也掃到可聚焦但不是控制項的容器（`role="tabpanel"`、K 線 `role="img"` 容器、recharts `svg[role=application]`）。這些不列入 A1 分母；K 線繪圖區與其 svg 仍改為 `cursor: crosshair`。
- **A9 勾選框**：`audit.js` 量的是 `<input>` 本身（13–16px），spec 允許以標籤擴大命中區；A9 以包住勾選框的 `label` 外框量（`/portfolio` 300×44）。`/settings` 預設分類下沒有可見的勾選框。
- **儲存 AI 設定**：按鈕在 `components/settings/LLMChannelEditor.tsx`，不是 `pages/SettingsPage.tsx`。
- **用量「重新整理」更新時間**：`/usage` 目前畫面上沒有新鮮度時間，未新增。
- **按下的後備規則**：除了各元件的 `active:` utility，`index.css` base layer 另加一條「沒有底色 utility 的按鈕／連結／tab／option 在 `:active` 時畫 `--pressed`」的後備規則，讓零散的原生 `<button>` 也有按下回饋（utility 有設底色者仍以自身 `active:` 為準）。
- **處理中寬度保留**：`Button` 只在呼叫端傳了 `isLoading`（即使為 `false`）或 `loadingText` 時疊放兩個標籤；未管理 pending 的按鈕（含純圖示按鈕）維持原結構，避免被「處理中...」撐寬。
- **停用原因**：`disabledReason` 只在 `disabled` 且非 loading 時顯示（處理中不顯示原因）。原本把原因渲染成按鈕的兄弟節點，停用切換時多／少一個 flex 子項造成位移（首頁 390 頂欄把搜尋框擠到 96px）。改為：呼叫端只要傳了 `disabledReason` prop（啟用時傳 `undefined` 也算），`Button` 就包一層固定外框（`wrapperClassName` 放版面類別），原因那一行一直保留（不顯示時 `invisible` + `aria-hidden`，`aria-describedby` 只在顯示時連結）。`disabledReasonPlacement`：`below`（預設，按鈕下方保留一行，原因不撐寬按鈕）與 `overlay`（首頁頂欄：768px 以上浮在按鈕下方不佔位，768px 以下外框 `display: contents`、原因成為整列寬的下一行）。spec 的「next to or below the button」維持成立。
- **停用時不亮 hover**：`Button` 變體與 `SHELL_SLOT_BUTTON_CLASS` 的 hover 改為 `enabled:hover:`。
- **按下後備規則的範圍**：只套在控制項；`a[href]` 限排成控制項（`.flex`／`.inline-flex`／`.grid`／`.block` 或控制項 role）的連結，且排除 `.prose`／`.chat-prose`／`.home-markdown-prose` 內的元素，報告與聊天內文連結、行內文字連結不上色。
- **錯誤下一步與按鈕**：`errors.nextStep.*` 中提到按鈕的五類（`portfolio_busy`、`upstream_timeout`、`local_connection_failed`、`http_error`、`unknown`）以 `{action}` 帶入實際按鈕名稱；`ApiErrorAlert` 沒有 `onAction` 時改用 `errors.nextStepNoAction.*`。
- **新增 `validation` category**：HTTP 422 原本落在 `http_error`（下一步「稍後按重試」不對）。新增 `validation`（下一步「修正欄位後再送出」），主文用介面文案、後端原文只進詳情，並帶 `fieldErrors`（`detail[].loc` 最後一段 → `msg`）供表單設 `aria-invalid`；設定檢核的 `validation_failed` 也歸到 `validation`。design 原列 13 種 category，現為 14 種。
- **表單重試**：警示與建立帳戶的「重試」改為 `form.requestSubmit()`，以目前欄位值重新驗證與送出，成功後照常清空；不再重送失敗當下的 payload。
- **成功提示**：大盤復盤已提交／完成、AI 設定已儲存、建立帳戶成功改推 toast；市場代碼以對照表轉成「A 股 + 美股」，不插入後端 `message`。進行中提示改 `InlineAlert role="status"`。
- **加入自選失敗**：`useWatchlist` 以股票代碼記錄失敗（`actionErrorCode`），報告區只在同一檔顯示，換報告時 `clearActionError()`。
- **股票搜尋快速輸入**：頂欄 slot 由 effect 重新渲染，`value` 晚一個 render 回到輸入框，React 會把 DOM 還原成舊值而掉字（PLTR → LR）。`StockAutocomplete` 外層改以本地 draft 驅動輸入框，忽略回聲的舊 `value`、接受外部設定的新值。
- **底線分頁選取線**：分頁列 `overflow-x-auto` 會裁掉盒外的 `-bottom-px` 線與 2px 焦點框；改為盒內 `bottom-0`、焦點框 `outline-offset:-2px`。
- **換頁捲動**：殼層在 `pathname` 改變時把 document 捲回頂端（query／hash 改變不動）。
- **TaskPanel live region**：0 與 ≥1 個任務時都是同一個 `role="status"` 節點（同一個 Fragment 位置），不再在兩種狀態間換節點。
- **Toast 暫停**：滑鼠停留與焦點分開記錄（`pauseToast(id, 'hover' | 'focus')`），兩者都離開才恢復倒數。
- **決策訊號表格列**（不在原遷移清單，但屬「選取的工具表列」）：未選取列滑過改為 1px `--input` 外框，不再與選取列同為 `--hover` 底。
