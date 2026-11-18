## Summary

夜盤 Night Desk 改版的第 5 個、也是最後一個 change。前四個 change（`night-desk-foundation`、`night-desk-report-workspace`、`night-desk-pages-research`、`night-desk-pages-tools`）已於 2026-11-18 封存，所有頁面都已改用新寫法。本 change 先把各 change 留下的遺留項目改完，再刪掉已沒人使用的舊 token、class、元件與文案鍵，最後把「舊寫法回不來」寫成全站治理測試，取代現在按頁列出的守門清單。

## Motivation

各頁已經改完，但舊寫法還留在程式裡，治理測試也只守著「已改過的頁」。2026-11-18 開原始碼量到的現況（量法見 design.md 的 Context）：

- `apps/dsa-web/src/index.css` 定義 202 個自訂屬性，其中 37 個在 CSS 與 `.ts`/`.tsx` 都找不到任何引用（例如 `--chat-avatar-*` 6 個、`--settings-primary-*` 等 10 個、`--nav-indicator-*`、`--shell-sidebar-border`）；159 個 class 選擇器中 32 個沒有任何 `.ts`/`.tsx` 使用（另有 4 個由 `chat-progress-dot-${state}` 這類樣板字串組出，算有使用）（例如 `.settings-surface`、`.dashboard-card`、`.gauge-ring`、`.shell-page-frame`）。另有一批還有少數使用者的舊寫法：`--settings-*` 別名（7 個設定檔、CSS 62 處）、`glass-card`（3 檔）、`home-accent-chip`（8 檔）、`shadow-soft-card`（3 檔）、Button 的 `settings-primary`／`settings-secondary` 別名（36 個呼叫）。
- `PageHeader`、`StatCard`、`Toolbar`、`Collapsible`、`ParticleBackground` 只剩 `components/common/index.ts` 的匯出；`ReportStrategy` 只剩一個測試在用；`SidebarNav` 的 default（抽屜）變體與 `collapsed` 參數、`EmptyState` 的 default 分支都已沒有呼叫端（33 個 `EmptyState` 呼叫全部是 `variant="desk"`）。
- 用 `night-desk-pages-research` 的禁用樣式掃整個 `src`，仍有 36 處命中，分布在未被守門的 `run-flow/`、`theme/`、`i18n/`、`common/` 與首頁左欄。
- 前幾個 change 的驗收記錄留給本 change 的介面問題：設定頁「首次啟動配置檢查」是圖示卡格、智慧匯入是虛線框、首頁左欄每列是卡片加彩色左條加膠囊（參考稿是純列表）、持股頁四張一樣的風險小卡、持股回撤與大盤復盤的負數用 ASCII 減號、缺值顯示 `--`、徽章放在 `--hover` 列上時看不見底色（實測日盤狀態徽章文字對比只有 4.07–4.43:1）。
- 殼層：圖示軌與底部導覽兩個 `<nav>` 的無障礙名稱相同（都是「主導航」）；`ShellHeader` 的 `ROUTE_TITLES` 與 `NAV_ITEMS` 是兩份路由清單；分頁圖示仍是 Vite 預設的 `vite.svg`。

## Proposed Solution

依 expand → migrate → contract 三段，每個任務結束時 `npm run lint`、`npm run build`、`npm test` 都通過：

- **擴充**：新增全站治理測試，掃 `apps/dsa-web/src` 全部原始碼，規則為：不用強調色填底（允許清單除外）、靜止不加陰影（浮層檔案除外）、圓角只用 `var(--radius)`、`2px`、`full`、不用 glass、文字 ≥11px、`EmptyState` 不帶 `variant`／`icon`、不用原生 `title`、不用 `'--'` 當缺值、`index.css` 每個自訂屬性與 class 都有人用。現有違規先記成一份「已知遺留」清單，讓測試先綠；之後每個遷移任務刪掉自己修好的那幾筆。同時加入徽章新樣式（不填色、加邊框，量得最低 4.60:1）、`NAV_ITEMS` 帶頁名鍵、兩個導覽地標分開命名、DSA 分頁圖示。
- **遷移**：殼層（`SidebarNav` 只剩圖示軌）、首頁左欄改為參考稿的純列表、報告與 run-flow 元件去掉 `home-accent-*` 與陰影、設定頁去掉 `--settings-*` 別名並把配置檢查與匯入區改為一般列、持股四張風險小卡合成一個明細面板，數字改用 U+2212 與 —。
- **收斂**：刪掉死元件與 `EmptyState` default 分支、清掉所有零引用的 token／class／Tailwind 鍵／uiText 鍵，然後清空「已知遺留」清單並刪掉按頁列出的守門路徑。最後寫 `docs/CHANGELOG.md` 與一份 `docs/web-design-system.md`（token、規則、如何新增頁面），並做全站 1440／1024／768／390／360 × 夜盤／日盤截圖巡檢。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- **直接一次刪光、不留「已知遺留」清單**：刪除與遷移混在同一個任務，任何一個檔案沒改完測試就紅，無法逐任務保持綠燈。不採用。
- **保留按頁守門清單、再加一頁一頁的路徑**：新頁面預設不受守門，等於規則只對舊頁有效。改為全站預設守門、只列允許的例外。
- **`EmptyState` 保留 `variant` 參數、只接受 `'desk'`**：留一個只有一個值的參數沒有意義，還會讓之後的人以為有其他變體。刪掉參數，33 個呼叫端一起改。

## Impact

- Affected specs: `web-visual-theme`、`web-workbench-shell`、`web-report-workspace`、`web-research-pages`、`web-tool-pages`
- Affected code:
  - Modified: apps/dsa-web/src/index.css, apps/dsa-web/tailwind.config.js, apps/dsa-web/index.html, apps/dsa-web/tests/ui_governance.test.ts, apps/dsa-web/tests/research-pages-styles.test.ts, apps/dsa-web/tests/tools-pages-styles.test.ts, apps/dsa-web/tests/theme-palette-tokens.test.ts, apps/dsa-web/src/components/common/Badge.tsx, apps/dsa-web/src/components/common/Button.tsx, apps/dsa-web/src/components/common/Card.tsx, apps/dsa-web/src/components/common/EmptyState.tsx, apps/dsa-web/src/components/common/index.ts, apps/dsa-web/src/components/common/Loading.tsx, apps/dsa-web/src/components/common/ApiErrorAlert.tsx, apps/dsa-web/src/components/layout/navItems.ts, apps/dsa-web/src/components/layout/ShellHeader.tsx, apps/dsa-web/src/components/layout/Shell.tsx, apps/dsa-web/src/components/layout/SidebarNav.tsx, apps/dsa-web/src/components/layout/MobileTabBar.tsx, apps/dsa-web/src/components/theme/ThemeToggle.tsx, apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx, apps/dsa-web/src/components/history/StockBar.tsx, apps/dsa-web/src/components/history/StockBarItem.tsx, apps/dsa-web/src/components/history/HistoryList.tsx, apps/dsa-web/src/components/history/HistoryListItem.tsx, apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx, apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx, apps/dsa-web/src/components/report/ReportOverview.tsx, apps/dsa-web/src/components/report/ReportNews.tsx, apps/dsa-web/src/components/report/ReportDetails.tsx, apps/dsa-web/src/components/report/ReportDiagnostics.tsx, apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx, apps/dsa-web/src/components/report/MarketReviewReportView.tsx, apps/dsa-web/src/components/report/AnalysisContextSummary.tsx, apps/dsa-web/src/components/report/index.ts, apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx, apps/dsa-web/src/components/run-flow/RunFlowEventList.tsx, apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx, apps/dsa-web/src/components/run-flow/RunFlowPanel.tsx, apps/dsa-web/src/components/settings/IntelligentImport.tsx, apps/dsa-web/src/components/settings/AuthSettingsCard.tsx, apps/dsa-web/src/components/settings/SettingsField.tsx, apps/dsa-web/src/components/settings/SettingsLoading.tsx, apps/dsa-web/src/components/settings/SettingsHelpButton.tsx, apps/dsa-web/src/components/settings/LLMChannelEditor.tsx, apps/dsa-web/src/pages/SettingsPage.tsx, apps/dsa-web/src/pages/PortfolioPage.tsx, apps/dsa-web/src/utils/portfolioFormat.ts, apps/dsa-web/src/components/alerts/AlertRuleList.tsx, apps/dsa-web/src/pages/AlertsPage.tsx, apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/i18n/zhTwOverrides.ts, apps/dsa-web/src/i18n/uiText.zhTW.generated.ts, 以及所有含 `<EmptyState` 呼叫的檔案（拿掉 `variant="desk"`）, docs/CHANGELOG.md, docs/INDEX.md, docs/INDEX_EN.md, docs/portfolio-risk-exposure-dashboard.md
  - New: apps/dsa-web/public/favicon.svg, docs/web-design-system.md
  - Removed: apps/dsa-web/public/vite.svg, apps/dsa-web/src/components/common/PageHeader.tsx, apps/dsa-web/src/components/common/StatCard.tsx, apps/dsa-web/src/components/common/Toolbar.tsx, apps/dsa-web/src/components/common/Collapsible.tsx, apps/dsa-web/src/components/common/ParticleBackground.tsx, apps/dsa-web/src/components/report/ReportStrategy.tsx
