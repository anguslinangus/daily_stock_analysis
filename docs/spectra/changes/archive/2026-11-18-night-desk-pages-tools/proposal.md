## Summary

把選股（`/screening`）、回測（`/backtest`）、設定（`/settings`）、警示（`/alerts`）、資料中心（`/data`）、用量（`/usage`）、登入頁、404 與路由錯誤畫面改成「夜盤 Night Desk」樣式（不透明面板、1px 選取線、沒有強調色填底、靜止無陰影、`var(--radius)` 圓角、等寬表格數字、綠漲紅跌、日盤同構、文字不小於 11px），把設定頁的儲存動作接到 `StickyActionBar`，並收掉前三個 change 留給本 change 的首頁與持股遺留項目。這是改版路線圖五個 change 中的第四個，建立在已封存的 `night-desk-foundation`、`night-desk-report-workspace`、`night-desk-pages-research` 之上。

## Motivation

使用者每天的第 4、5 個任務（調整設定、選股、回測）與幾個管理頁仍是改版前的樣子；`.claude/reviews/style-explore/20261117/roadmap.md` 三段「Deferred from …」把 13 個項目指給 change 4。2026-11-18 開原始碼確認的問題：

- **設定**：`StickyActionBar` 元件存在但沒有任何頁面使用；儲存與重設放在頁首卡片裡，捲到長表單下方就看不到；頁內可見 h1 與頂欄頁名重複；分類導覽在 768px 是 `overflow-x-auto` 的膠囊列並露出捲軸，選取態是 `settings-nav-item-active` 填色加藍色計數徽章；夜盤的 `--settings-surface` 是 `hsl(0 0% 100% / 0.02)` 半透明；`rounded-2xl` 與 `rounded-[1.35rem]` 容器遍布 `SettingsPage` 與 `LLMChannelEditor`；`LLMChannelEditor` 有 10px 的「已啟用」計數。
- **選股**：熱點是 `xl:grid-cols-3` 的一樣卡片，每張有彩色圖示圓、名次圓與一條**由分數推算出來的假走勢線**（`MiniSparkline` 用 heatScore 生成曲線，不是資料）；結果表頭有色帶、數字靠左、`min-w-[860px]` 橫向捲動。
- **回測**：兩張績效卡與摘要是各自的卡片；結果表 `min-w-[900px]` 並顯示「可左右捲動」提示；`--backtest-*` token 用 `--primary-subtle` 與 `--primary`。
- **用量**：期間切換選取態 `bg-primary-subtle`；呼叫類型比例條 `h-2 rounded-full bg-primary`，最短強制 4%（不是真實比例）；四張統計卡。
- **警示、資料中心**：`PageHeader` 頁首卡、`rounded-xl` 卡格、三個表格各有 680–960px 最小寬；預設 `EmptyState` 的虛線框 `border-border/60 bg-card/50` 在兩個主題下幾乎看不見。
- **登入、404、路由錯誤**：登入頁有 120vh 的裝飾圖示、視差動畫、`V3.X QUANTITATIVE SYSTEM` 10px 膠囊與 `rounded-3xl` 卡；404 是置中 8xl 數字與寫死的簡體字串；路由錯誤卡 `rounded-2xl`。
- **首頁與持股遺留**：1024px 時風險面板放在右欄，右欄比中欄高很多；`utils/stockName.ts` 不管空間多寬都把中文名截到 8 字；左欄「3次」等膠囊是 10px；左欄個股欄空狀態置中；沒有選報告時首頁沒有 h1；`MarketReviewRegionSelector` 仍有強調色填底；`.history-batch-delete-button` 與 `text-xxs` 為 10px；持股風險旗標四列都是「點＋名稱＋徽章＋數值＋次行」，看起來是同一個樣板重複四次。

## Proposed Solution

- **頂欄插槽與 sr-only h1**：殼層內的六頁拿掉頁內 h1 與頁首卡，改放 `sr-only` h1，頁面動作進 `ShellSlotContext`（選股的「開始選股」狀態、回測「執行回測」、資料中心與用量「重新整理」）。
- **設定儲存流程**：`StickyActionBar` 擴充為有「N 項未儲存」狀態、錯誤列與 `aria-live` 的儲存列，只在有未儲存變更、儲存中或儲存失敗時出現，貼在內容欄底部（手機在底部導覽上方）。分類導覽 ≥1024px 為直向清單加左緣 1px 選取線，<1024px 為底線分頁列（自身列內捲動、隱藏捲軸）。設定 token 改為不透明。
- **選股**：熱點改為排序清單（名次、名稱、強度、熱度等寬數字靠右，選取左緣線），刪除假走勢線；結果表改等寬靠右、平板 5 欄、手機兩行列。
- **回測**：績效改為一個分隔條（勝率為主數字），結果表改等寬靠右與手機兩行列；不新增圖表（沒有時間序列資料）。
- **用量**：統計改分隔條、期間切換改底線、呼叫類型改 `AllocationBarList` 真實比例細條。
- **警示、資料中心**：面板、表格與手機兩行列；所有空狀態改 `EmptyState variant="desk"`；`告警` 在 zh-TW 改為「警示」。
- **登入、404、路由錯誤**：去掉裝飾，改為靠左的單一面板；404 與錯誤畫面文案走 uiText。
- **首頁與持股遺留**：1024–1179px 風險面板移到中欄底部；名稱改 CSS 截斷；膠囊 ≥11px；空狀態靠左；無報告時 sr-only h1；區域選擇器去填底；持股風險旗標去掉重複徽章。
- **治理**：新增 `TOOLS_GUARDED_PATHS`，並禁止全 `src` 出現 10px 以下文字 class 與 `variant` 不是 desk 的 `EmptyState`。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- **拆成 4a／4b 兩個 change**：頁面多，但每頁的違規數不高（以 grep 計數，見 design.md），把小頁合併成一個任務後共 15 個任務，可以放在一個 change；不拆。若實作時任一任務超出一個工作視窗，再依 design.md「若需要拆分」所列切點拆開。
- **把設定與 LLM 通道的兩個儲存動作合併成一個**：兩者呼叫不同 API、各自有驗證與回滾，合併是行為變更。不採用；改為在儲存列說明 AI 通道另有儲存。
- **選股熱點保留走勢線，改接真實資料**：API 沒有熱點的時間序列；app-screens 也禁止 KPI 上的走勢線。刪除。

## Impact

- Affected specs: `web-tool-pages`（新增）、`web-report-workspace`（修改）、`web-research-pages`（修改）、`web-visual-theme`（修改）
- Affected code:
  - Modified: apps/dsa-web/src/pages/StockScreeningPage.tsx, apps/dsa-web/src/pages/BacktestPage.tsx, apps/dsa-web/src/pages/SettingsPage.tsx, apps/dsa-web/src/pages/AlertsPage.tsx, apps/dsa-web/src/pages/DataCenterPage.tsx, apps/dsa-web/src/pages/TokenUsagePage.tsx, apps/dsa-web/src/pages/LoginPage.tsx, apps/dsa-web/src/pages/NotFoundPage.tsx, apps/dsa-web/src/pages/HomePage.tsx, apps/dsa-web/src/pages/PortfolioPage.tsx, apps/dsa-web/src/components/layout/RouteBoundary.tsx, apps/dsa-web/src/components/settings/ (全部元件), apps/dsa-web/src/components/alerts/AlertRuleForm.tsx, apps/dsa-web/src/components/alerts/AlertRuleList.tsx, apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx, apps/dsa-web/src/components/common/StickyActionBar.tsx, apps/dsa-web/src/components/dashboard/DashboardStateBlock.tsx, apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx, apps/dsa-web/src/components/history/HistoryList.tsx, apps/dsa-web/src/components/history/HistoryListItem.tsx, apps/dsa-web/src/components/history/StockBarItem.tsx, apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx, apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx, apps/dsa-web/src/utils/stockName.ts, apps/dsa-web/src/index.css, apps/dsa-web/tailwind.config.js, apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/i18n/zhTwOverrides.ts, apps/dsa-web/src/i18n/uiText.zhTW.generated.ts, apps/dsa-web/src/locales/screening.ts, apps/dsa-web/src/components/common/Button.tsx, apps/dsa-web/src/components/common/Select.tsx, apps/dsa-web/src/components/common/Input.tsx, apps/dsa-web/src/components/common/Pagination.tsx, apps/dsa-web/src/components/common/ConfirmDialog.tsx, apps/dsa-web/src/components/common/Tooltip.tsx, apps/dsa-web/src/components/common/ApiErrorAlert.tsx（共用元件圓角改為 `var(--radius)`，影響全站；驗收 15 要求，原屬 change 5 範圍，提前處理）, apps/dsa-web/src/components/report/ReportMarkdownBody.tsx（markdown `#` 輸出為 h2）, apps/dsa-web/tests/ui_governance.test.ts, docs/CHANGELOG.md, 以及上述頁面與元件的既有測試
  - New: apps/dsa-web/src/components/common/FigureStrip.tsx, apps/dsa-web/tests/tools-pages-styles.test.ts, apps/dsa-web/src/components/common/__tests__/FigureStrip.test.tsx, apps/dsa-web/src/components/common/__tests__/StickyActionBar.test.tsx, apps/dsa-web/src/components/settings/__tests__/SettingsCategoryNav.test.tsx, apps/dsa-web/src/pages/__tests__/NotFoundPage.test.tsx
  - Removed: apps/dsa-web/src/utils/stockName.ts, apps/dsa-web/src/utils/__tests__/stockName.test.ts；另在收斂階段刪除程式內的 `MiniSparkline`、`getHotspotIcon` 的彩色圖示對照、`--backtest-*-cyan-*` 與 `--login-accent-*`、`--login-brand-*` token、`.history-batch-delete-button` 的 10px 規則與 tailwind `fontSize.xxs`
