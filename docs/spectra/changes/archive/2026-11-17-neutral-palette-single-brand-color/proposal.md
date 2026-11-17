## Summary

把 DSA Web 的配色從「海軍藍底 + 青色（cyan）霓虹光暈 + 紫色漸層」改為「中性灰黑（深色）／中性淺灰白（淺色）+ 單一品牌色」，深淺兩套主題都要符合 WCAG AA。範圍是主題 token（`tailwind.config.js`、`src/index.css`、`src/components/theme/`）與繞過 token 的光暈、漸層、硬寫色碼。漲跌、成功、警示、危險等語意色保留且分開定義；依使用者 2026-11-17 決定，Web 全站漲跌改為「綠漲紅跌」（目前股價為紅漲綠跌），與後端 `MARKET_REVIEW_COLOR_SCHEME` 預設 `green_up` 一致。僅前端，不改 API。

## Motivation

- 使用者已決定（2026-11-16）改用「中性灰黑 + 單一品牌色」，捨棄霓虹光暈與紫色漸層，理由是降低「AI 樣板感」，讓每天打開的工作台把注意力留給資料。
- 對比不足（2026-11-17 在 http://127.0.0.1:8002 以 `evaluate_script` 取 computed 值，再以 WCAG 相對亮度公式計算）：
  - 淺色主題 primary（`hsl(193 100% 43%)`）配白字 2.47:1，按鈕文字與焦點框都低於 AA。
  - 淺色主題「跌」色 `#00d668` 在白卡片上 1.94:1、「漲」色 `#f34949` 3.58:1，股價變動文字讀不清（`palette-before-home-desktop-light.png`、`palette-before-report-mobile-light.png` 的綠色狙擊點位文字）。
  - 深色主題次要文字 `--muted-text`（`hsl(228 10% 48%)`）在卡片上 3.85:1。
  - `Button` 的焦點框是 `ring-cyan/15`（15% 透明青色），在深色底上約 1.31:1，等於看不見。
- 裝飾色量：首頁深色 1440×900 一個畫面內有 59 個元素的 computed 顏色落在青（色相 175–200°）或紫（250–300°）範圍（同次量測），包含側欄外框、導覽選中列、Logo 方塊、市場情緒儀表的紫色光暈、狙擊點位卡片底部的漸層光條、設定頁「簡短試跑」的漸層按鈕與 `0 12px 28px rgba(0,212,255,.2)` 光暈。
- 程式盤點：`apps/dsa-web/src` 有 61 個非測試檔含硬寫色彩、漸層或光暈（青色 170 處／38 檔、紫系 51 處／10 檔、漸層 139 處／13 檔、光暈或 `shadow-[` 168 處／23 檔、hex 79 處／26 檔，計數以 design.md「盤點」的 regex 量測，含少數誤判，明細見 design.md）。
- 證據截圖（本地，不入庫）：`.claude/reviews/ui-audit/20261117/palette-before-*.png`（12 張：首頁、報告、問股、設定各 1440×900 深淺色；首頁與報告另有 390×844 深淺色）。

## Proposed Solution

1. **Token 重新定義（擴充階段）**：在 `index.css` 的 `:root` 與 `.dark` 改寫中性階層（背景、卡片、浮層、hover、邊框、文字三階）為低彩度灰，新增品牌色衍生 token（`--primary`、`--primary-foreground`、`--primary-hover`、`--primary-active`、`--primary-text`、`--primary-subtle`、`--ring`）與市場漲跌 token（`--market-up` 綠、`--market-down` 紅），語意色（`--success`、`--warning`、`--destructive`）重新取值到 AA。舊的 `cyan` / `purple` Tailwind 別名、`glow-*` 陰影、`gradient-*` 背景暫時保留但改指向新 token 或中性值，讓整個 App 在第一批就換色且建置不壞。
2. **元件遷移（分批）**：依區域把元件從 `cyan` / `purple` / `glow` / `gradient` / 硬寫 hex 改用語意 token（`primary`、`ring`、`market-up` 等），移除光暈、漸層、彩色圖示方塊，焦點框統一為 2px 實心品牌色框。批次：共用元件 → 首頁與報告 → 問股與設定 → 其他頁面。
3. **收斂階段**：所有引用移除後，刪掉 `tailwind.config.js` 的 `cyan`、`purple`、`glow-*`、`gradient-*`、`primary-gradient`、`pulseGlow`，以及 `index.css` 中不再使用的 `--color-cyan*`、`--color-purple*`、`--*-glow*` 變數與 `.glow-*`、`.badge-cyan`、`.badge-purple`、`.gradient-border-card` 等類別。
4. 使用者決定（2026-11-17）：品牌色相採鈷藍 222°；漲跌採綠漲紅跌，套用到所有帶正負號的價格、漲跌幅、報酬、損益與漲跌指示。會翻轉方向的是報告概覽、歷史趨勢抽屜與選股領漲標籤（目前紅漲）；回測報酬、持股損益、決策訊號時間軸原本已是綠正紅負，改讀漲跌 token。範圍見 design.md「漲跌著色盤點」。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- 只把 `--primary` 從青色換成新色、其他不動：光暈與漸層多數是硬寫的 `rgba(0,212,255,…)`、`hsl(247 84% 66%)` 或 `bg-gradient-to-r from-cyan to-purple`，不會跟著 token 改變；深色底仍是海軍藍。不採用。
- 一次大改所有檔案：單一 diff 涵蓋 60 多個檔案，無法逐批建置驗證，也超過一次工作脈絡能完整處理的量。改為擴充 → 遷移 → 收斂。
- 主要按鈕改為近黑／近白（無彩）、品牌色只留焦點框與連結：design-taste-frontend 的 app screens 預設建議如此，但使用者明確要「單一品牌色」，不採用。

## Impact

- Affected specs: 新增 `web-visual-theme`（中性底色與單一品牌色、焦點框、漲跌與語意色、禁止光暈與漸層、深淺主題對比）。
- Affected code:
  - Modified: apps/dsa-web/tailwind.config.js, apps/dsa-web/src/index.css, apps/dsa-web/src/components/common/Button.tsx, apps/dsa-web/src/components/common/Badge.tsx, apps/dsa-web/src/components/common/Card.tsx, apps/dsa-web/src/components/common/Input.tsx, apps/dsa-web/src/components/common/Select.tsx, apps/dsa-web/src/components/common/Checkbox.tsx, apps/dsa-web/src/components/common/StatusDot.tsx, apps/dsa-web/src/components/common/ScoreGauge.tsx, apps/dsa-web/src/components/common/Tooltip.tsx, apps/dsa-web/src/components/common/InlineAlert.tsx, apps/dsa-web/src/components/common/ConfirmDialog.tsx, apps/dsa-web/src/components/common/Pagination.tsx, apps/dsa-web/src/components/common/Collapsible.tsx, apps/dsa-web/src/components/common/Loading.tsx, apps/dsa-web/src/components/common/EmptyState.tsx, apps/dsa-web/src/components/common/StatCard.tsx, apps/dsa-web/src/components/common/JsonViewer.tsx, apps/dsa-web/src/components/theme/ThemeToggle.tsx, apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx, apps/dsa-web/src/components/layout/SidebarNav.tsx, apps/dsa-web/src/components/layout/RouteBoundary.tsx, apps/dsa-web/src/pages/HomePage.tsx, apps/dsa-web/src/components/report/ReportStrategy.tsx, apps/dsa-web/src/components/report/MarketStructureCard.tsx, apps/dsa-web/src/components/report/ReportDiagnostics.tsx, apps/dsa-web/src/components/report/ReportOverview.tsx, apps/dsa-web/src/components/report/MarketReviewReportView.tsx, apps/dsa-web/src/components/history/StockBarItem.tsx, apps/dsa-web/src/components/history/HistoryListItem.tsx, apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx, apps/dsa-web/src/components/watchlist/HomeStockWorkspace.tsx, apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx, apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx, apps/dsa-web/src/components/tasks/TaskPanel.tsx, apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx, apps/dsa-web/src/components/run-flow/RunFlowNodeDetails.tsx, apps/dsa-web/src/components/run-flow/RunFlowSummaryBar.tsx, apps/dsa-web/src/types/analysis.ts, apps/dsa-web/src/pages/ChatPage.tsx, apps/dsa-web/src/pages/SettingsPage.tsx, apps/dsa-web/src/components/settings/SettingsHelpButton.tsx, apps/dsa-web/src/components/settings/SettingsAlert.tsx, apps/dsa-web/src/components/settings/LLMChannelEditor.tsx, apps/dsa-web/src/components/settings/NotificationTestPanel.tsx, apps/dsa-web/src/components/settings/SettingsField.tsx, apps/dsa-web/src/pages/StockScreeningPage.tsx, apps/dsa-web/src/pages/DecisionSignalsPage.tsx, apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx, apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx, apps/dsa-web/src/utils/decisionSignalTimeline.ts, apps/dsa-web/src/pages/PortfolioPage.tsx, apps/dsa-web/src/pages/BacktestPage.tsx, apps/dsa-web/src/pages/TokenUsagePage.tsx, apps/dsa-web/src/pages/LoginPage.tsx, apps/dsa-web/src/pages/NotFoundPage.tsx, apps/dsa-web/src/components/common/ParticleBackground.tsx, apps/dsa-web/src/App.test.tsx, apps/dsa-web/src/components/common/__tests__/JsonViewer.test.tsx, apps/dsa-web/src/pages/__tests__/BacktestPage.test.tsx, apps/dsa-web/src/components/report/__tests__/ReportOverview.test.tsx, apps/dsa-web/src/components/history/__tests__/StockHistoryTrendDrawer.test.tsx, apps/dsa-web/src/pages/__tests__/PortfolioPage.test.tsx, apps/dsa-web/src/pages/__tests__/StockScreeningPage.test.tsx, apps/dsa-web/tests/ui_governance.test.ts, docs/CHANGELOG.md
  - New: apps/dsa-web/tests/theme-palette-tokens.test.ts, apps/dsa-web/src/utils/__tests__/decisionSignalTimeline.test.ts, apps/dsa-web/src/components/common/__tests__/ScoreGauge.test.tsx, apps/dsa-web/src/types/__tests__/analysis.test.ts
  - Removed: (none)
- 桌面端 `apps/dsa-desktop` 載入同一份 Web 建置，外觀會一併改變，無程式改動。
- 後端 `MARKET_REVIEW_COLOR_SCHEME`（只影響大盤復盤的 Markdown／分享圖，預設 `green_up`）不在本次範圍、不改；其預設已與 Web 新的綠漲紅跌一致。
