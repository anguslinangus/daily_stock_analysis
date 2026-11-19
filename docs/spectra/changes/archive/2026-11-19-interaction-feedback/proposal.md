## Problem

使用者回報：「蠻多有互動效果的 btn，hover 或點擊都沒有提示」。Uma 於 2026-11-19 對 HEAD 12a3bacc（127.0.0.1:8001）做的真人互動測試（`.claude/reviews/ux-test/20261119/report.md`，截圖 01–31，原始量測 `raw/*.json`）量到 463 個互動元素、其中 309 個啟用中的按鈕／連結，問題 21 條（Critical 4、Warning 8、Suggestion 9）。以下數字皆為該報告的量測值：

- **手機按下零回饋（C1）**：390px 下 `(hover: hover)` 為 false，`hover:` 樣式全部不生效；建置後的 CSS 只有 6 條 `:active` 規則，302／309 個按鈕按下時畫面沒有任何變化。
- **hover 底色差太小（C2）**：夜盤 `--hover` 對卡片 1.168、對底色 1.111、對浮層 1.000（同值）；日盤對卡片 1.18、對底色 1.073。
- **股票搜尋候選看不出鍵盤選到哪一個（C3）**：高亮色 `--autocomplete-hover-bg` = `--hover` = `--popover`，對比 1.000；輸入框沒有 `aria-activedescendant`。
- **一半的可按元素是箭頭游標（C4）**：154／309 為 `cursor: default`（Tailwind v4 preflight 讓 `button` 預設為 default）。
- **Warning**：hover 與已選取同色（W1）；停用按鈕沒有原因、沒有禁止游標（`disabled:pointer-events-none` 擋掉了 `cursor-not-allowed` 與 Tooltip，W2）；成功／失敗回饋不一致、全站只有 3 個 `aria-live`、失敗只顯示「請求失敗」與後端原文、`ToastViewport` 沒人使用（W3）；「處理中...」讓按鈕變寬、價格區塊左移約 22px（W4）；用量切換期間 1.5 秒內仍顯示上一期數字（W5）；主題選單不支援鍵盤（W6）；警示表單錯誤沒連到欄位（W7）；390px 下多個觸控目標小於 44px（W8）。

## Root Cause

互動狀態從來沒有被定義成共用契約，而是各元件各自寫 class：

- `apps/dsa-web/src/index.css` 的 `@layer base` 沒有游標規則，Tailwind v4 preflight 的 `cursor: default` 就成為預設；只有少數元件自己加了 `cursor-pointer`。
- token 只有 `--hover` 一階，沒有 `--pressed`；夜盤 `--hover`、`--popover`、`--elevated` 是同一個值（`240 4% 13%`），所以浮層內的 hover 與鍵盤高亮看不見。
- `components/common/Button.tsx` 的 `NEUTRAL_STYLES`、`ghost`、`danger-subtle` 沒有 `active:`；`components/layout/shellSlotStyles.ts` 也沒有，且用 1px ring 取代全站 2px outline。
- 清單列與分類列把同一個 `--hover` 同時當成 hover 與選取底色（`.home-history-item:hover` 與 `.home-history-item-selected` 都畫 `--hover`）。
- 結果回饋沒有共用元件：每頁各自用小字、計時器或錯誤橫幅；`ToastViewport` 只有外框，沒有掛到殼層。
- `ThemeToggle` 與 `UiLanguageToggle` 的選單只處理 Esc（後者）或什麼都不處理（前者），沒有焦點管理。

## Proposed Solution

先修共用元件，再逐頁遷移，最後收斂並以治理測試鎖住（expand → migrate → contract，每個任務結束時 `npm run lint`、`npm run build`、`npm test` 都通過）。所有回饋只用底色、邊框、文字、游標、`:active`、焦點、載入狀態與 `aria-live`；不用模糊、不加靜止陰影、不做 hover 位移，選取色仍只畫 1px 線。

- **擴充**：
  - token：新增 `--pressed`，夜盤 `--hover` 13%→17%、`--popover`／`--elevated` 13%→10%，日盤 `--hover` 93%→88%；為了讓文字與狀態徽章在新的 `--hover` 上仍 ≥ 4.5:1，同步微調 `--muted-text`、狀態色與漲跌色的明度（數值見 design.md）。token 測試加入 hover／pressed 的明度差門檻。
  - `@layer base` 游標規則；`Button` 與殼層按鈕補 `:active`、停用原因、2px 焦點框、處理中不變寬、手機 44px 觸控高度。
  - 共用「底線分頁」元件與「可選列」樣式（hover 畫 1px `--input` 框、選取才填 `--hover` 並畫 1px `--primary` 線）。
  - 結果回饋：殼層掛上 `ToastViewport`（`role="status"`、`aria-live="polite"`），新增 toast store；失敗一律在原區塊用 `ApiErrorAlert` 顯示下一步與「重試」，下一次成功時清掉舊錯誤。
  - 主題與語言選單的鍵盤操作；「更多」抽屜開啟時底部「更多」標為目前項。
- **遷移**：首頁清單列與分頁（含點下立即選取）、股票搜尋候選、報告分頁與 K 線區間、分析送出與加入自選回饋、用量／設定／回測／選股、警示與持股表單、問股與決策訊號。
- **收斂**：移除 `disabled:pointer-events-none`、清單列的 hover 填底、`--autocomplete-hover-bg` 等舊寫法，治理測試改為全站檢查；更新 `docs/web-design-system.md` 新增「互動狀態」章節；用 Uma 的 `raw/audit.js` 重跑量測。

受影響的規格（Capabilities）：
- Modified Capabilities：`web-visual-theme`、`web-workbench-shell`、`web-report-workspace`、`web-tool-pages`
- New Capabilities：無

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。摘要：S5（頂欄搜尋框極快輸入掉字）與 S7（分析選項 popover 策略名為簡體）不在本 change；S7 留給後續的文案 change。

## Success Criteria

以 `.claude/reviews/ux-test/20261119/raw/audit.js` 在 1440×900 與 390×844、夜盤與日盤，對 `/`、`/chat`、`/screening`、`/portfolio`、`/decision-signals`、`/backtest`、`/alerts`、`/data`、`/usage`、`/settings` 重跑（寫入仍以 mock 攔截）。基準值為 Uma 報告的量測值：

| 指標 | 基準（2026-11-19 量測） | 目標 |
| --- | --- | --- |
| 啟用中、非文字輸入的互動元素中 `cursor: pointer` 的比例 | 155／309（50.2%） | 100% |
| 停用元素中 `cursor: not-allowed` 且有 `aria-describedby` 指向可見原因的比例 | 0／9 個列出的停用動作 | 100% |
| 啟用元素中「hover 無變化」（底色差 < 1.1 且無邊框／文字／底線變化）的數量 | 多數（見報告 C2） | 0 |
| 有 hover 填底的元素，hover 底色對其所在表面的對比 | 夜盤 1.000–1.168、日盤 1.073–1.18 | 每個表面 ≥ 1.2（夜盤、日盤） |
| 啟用的按鈕與連結中，`:active` 有可見變化（底色差 ≥ 1.1 或邊框／文字變化）的比例，390px | 7／309（2.3%） | 100% |
| 選取中的項目與同組未選取項目的 hover 樣子相同的數量 | 3 組（W1） | 0 |
| 股票搜尋按 ↓ 後：高亮項對清單底色對比，且輸入框 `aria-activedescendant` 指向該項 | 1.000，無 | ≥ 1.2，100% |
| 9 個列出的寫入動作中，結果（成功或失敗）出現在 `aria-live`／`role="status"`／`role="alert"` 區域的比例 | 約 1／9 | 9／9 |
| 390px 下列出的控制項（加入自選、分享、報告分頁、更多抽屜關閉、持股與設定勾選框）高與寬 ≥ 44px | 0／5 組 | 5／5 |
| 「加入自選」處理中前後的寬度差 | 約 22px | 0px |

另外：`apps/dsa-web/tests/theme-palette-tokens.test.ts` 與 `apps/dsa-web/tests/ui_governance.test.ts` 鎖住 hover／pressed 門檻、游標規則、`:active` 規則與「hover ≠ 選取」。

## Impact

- Affected specs: `web-visual-theme`、`web-workbench-shell`、`web-report-workspace`、`web-tool-pages`
- Affected code:
  - Modified: apps/dsa-web/src/index.css, apps/dsa-web/tailwind.config.js, apps/dsa-web/src/components/common/Button.tsx, apps/dsa-web/src/components/common/ToastViewport.tsx, apps/dsa-web/src/components/common/ApiErrorAlert.tsx, apps/dsa-web/src/components/common/Checkbox.tsx, apps/dsa-web/src/components/common/Drawer.tsx, apps/dsa-web/src/components/common/index.ts, apps/dsa-web/src/components/layout/shellSlotStyles.ts, apps/dsa-web/src/components/layout/Shell.tsx, apps/dsa-web/src/components/layout/MobileTabBar.tsx, apps/dsa-web/src/components/theme/ThemeToggle.tsx, apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx, apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx, apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx, apps/dsa-web/src/components/history/HistoryListItem.tsx, apps/dsa-web/src/components/history/StockBarItem.tsx, apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx, apps/dsa-web/src/components/home/HomeReportCenter.tsx, apps/dsa-web/src/components/home/HomeAnalysisBar.tsx, apps/dsa-web/src/components/report/ReportTabs.tsx, apps/dsa-web/src/components/report/KLineChart.tsx, apps/dsa-web/src/components/tasks/TaskPanel.tsx, apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx, apps/dsa-web/src/components/alerts/AlertRuleForm.tsx, apps/dsa-web/src/pages/HomePage.tsx, apps/dsa-web/src/pages/TokenUsagePage.tsx, apps/dsa-web/src/pages/BacktestPage.tsx, apps/dsa-web/src/pages/StockScreeningPage.tsx, apps/dsa-web/src/pages/AlertsPage.tsx, apps/dsa-web/src/pages/PortfolioPage.tsx, apps/dsa-web/src/pages/DecisionSignalsPage.tsx, apps/dsa-web/src/pages/ChatPage.tsx, apps/dsa-web/src/pages/SettingsPage.tsx, apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/i18n/zhTwOverrides.ts, apps/dsa-web/src/i18n/uiText.zhTW.generated.ts, apps/dsa-web/tests/theme-palette-tokens.test.ts, apps/dsa-web/tests/ui_governance.test.ts, apps/dsa-web/tests/home-selection-lines.test.ts, apps/dsa-web/src/components/report/__tests__/KLineChart.test.tsx, docs/web-design-system.md, docs/CHANGELOG.md
  - New: apps/dsa-web/src/components/common/UnderlineTabs.tsx, apps/dsa-web/src/stores/toastStore.ts, apps/dsa-web/src/hooks/useMenuKeyboard.ts
  - Removed: 無
