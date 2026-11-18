## Summary

把問股（`/chat`）、決策訊號（`/decision-signals`）、持股（`/portfolio`）三頁，以及首頁上仍留著舊樣式的歷史趨勢視圖、大盤復盤摘要與「尚無報告」空狀態，改成「夜盤 Night Desk」樣式：不透明面板、1px 選取線、沒有強調色填底、靜止無陰影、`var(--radius)` 圓角、等寬表格數字、綠漲紅跌、日盤同構。這是改版路線圖五個 change 中的第三個，建立在已封存的 `night-desk-foundation` 與 `night-desk-report-workspace` 之上，並收掉 change 2 留給本 change 的 `StockHistoryTrendDrawer` 治理例外。

## Motivation

使用者每天的第 3 與第 5 個任務（問股追問、看訊號與持股）所在的頁面仍是改版前的樣子（`.claude/reviews/style-explore/20261117/roadmap.md` 的兩段「Deferred from …」皆列給 change 3）。2026-11-18 開原始碼確認的問題：

- **問股**：頁內 `問股` h1 與頂欄頁名重複；手機歷史對話用 ☰ 開一個 `glass-card shadow-2xl` 自繪遮罩；策略選擇用 `.chat-skill-checkbox`，勾選態是方框內實心方塊（看起來像單選鈕），「通用分析」也是一個勾選框、勾它會清掉其他策略——實際上是「最多 3 個的複選」加上「不選＝通用」，視覺與語意都說不清楚；390px 時輸入框 placeholder「例如：分析 600519 / 茅台现在适合买入吗？ (Enter 发送, Shift+Enter 换行)」被截斷；思考步驟與已選對話用 `--primary-subtle` 填底；載入中的轉圈是 `border-primary`。
- **決策訊號**：導覽與頁名寫「AI 建議」，與 `web-workbench-shell` 規格的「決策訊號」不符；頁首用 `glass-panel-lg` 的 `PageHeader`；訊號清單是 `rounded-2xl` 大卡片，選取態整框 `--primary` 加 `--primary-subtle` 底；時間軸中性動作點用 `--primary`，圖例色塊是 `bg-primary` 圓點；風格校準膠囊是 `bg-primary/10`。
- **持股**：曝險清單的比例條是 `bg-primary` 全圓角；產業集中度是 6 色圓餅加 recharts 預設圖例；持股表數字靠右但不是等寬字，手機靠 860px 最小寬橫向捲動；四格總覽各自一張卡。
- **歷史趨勢視圖**（`StockHistoryTrendDrawer`）：`bg-primary/8～14` 色塊、`ring-primary` 選取列、藍色圖示方塊，是首頁唯一的治理例外。
- **大盤復盤摘要**：四張「圖示方塊＋大寫追蹤字距標籤＋缺值句」的卡片，看起來是樣板；首頁無報告時是置中虛線空狀態卡。

## Proposed Solution

- **頂欄插槽取代頁內標題**：三頁拿掉頁內 h1 與頁首卡，改放一個 `sr-only` h1；頁面動作（問股的歷史對話、匯出、新對話；決策訊號的重新整理；持股的帳戶切換不動，仍在頁內工具列）透過 `ShellSlotContext` 放進頂欄。導覽與頁名改為「決策訊號」。
- **問股**：對話清單成為 264px 的 `DeskPanel`，已選對話用左緣 1px 線；<768px 改由頂欄「歷史對話」按鈕開 `Drawer side="left"`。策略選擇改成 `ChatStrategyPicker`：`fieldset`＋`legend`、真正的勾選框（打勾圖示）、「已選 N/3」計數、不選時顯示「通用分析」狀態與「清除」動作，維持既有最多 3 個的複選契約。輸入框在 <768px 改用短 placeholder、16px 字、44px 高。思考步驟改為中性列與狀態點，載入中改為三點節拍。
- **決策訊號**：卡片清單改為表格列（桌面）與兩行列表（<768px），選取列左緣 1px 線，數字等寬靠右；時間軸中性動作改用 `--muted-text`、圖例色塊與點同形。
- **持股**：總覽改為一個分隔條面板（總權益 30px 為主數字）；持股表數字等寬、帶正負號，<768px 改為兩行列表；圓餅改為排序橫條（最多 6 列＋其他），只有最大一列用 `--primary`；曝險比例條改為 4px 中性細條。
- **首頁收尾**：歷史趨勢視圖改為分隔條指標、底線範圍切換、左緣選取線，移除治理例外；大盤復盤摘要改為一個鍵值面板（缺值為灰色 —），區塊標題去掉圖示方塊；無報告時改為靠左的「開始分析」面板。
- **共用**：`EmptyState` 新增 `variant="desk"`（靠左、實線邊、無圖示方塊）；新增 `AllocationBarList`；治理測試擴充到三頁與相關元件，並加一個檢查 `index.css` 問股樣式區塊的測試。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- **把策略選擇改成單選（radio group）**：路線圖記的是「勾選框表現得像單選」。但 `ChatPage` 的 `MAX_SELECTED_SKILLS = 3`、`ChatPage.test.tsx` 的「sends multiple selected skills in order」與「caps concrete skill selection at three」、以及 `agent-strategy-chat` 規格「每次最多選 3 個策略」都是複選契約。改成單選等於刪功能，不採用；改為把複選的樣子與語意做對。
- **持股集中度保留圓餅、只改顏色**：dataviz 的 `choosing-a-form.md` 把圓餅列為部分對整體的次選，比較相近數值時應改用排序橫條；產業數常超過 6 個。不採用。
- **直接改 `EmptyState` 預設樣式**：會一起改到 change 4 範圍的設定、告警等頁。改用新變體，change 5 再決定是否成為預設。

## Impact

- Affected specs: `web-research-pages`（新增）、`web-visual-theme`（修改）、`web-report-workspace`（修改）
- Affected code:
  - Modified: apps/dsa-web/src/pages/ChatPage.tsx, apps/dsa-web/src/pages/DecisionSignalsPage.tsx, apps/dsa-web/src/pages/PortfolioPage.tsx, apps/dsa-web/src/pages/HomePage.tsx, apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx, apps/dsa-web/src/components/decision-signals/DecisionSignalTimeline.tsx, apps/dsa-web/src/components/decision-signals/DecisionSignalProfileCalibration.tsx, apps/dsa-web/src/utils/decisionSignalTimeline.ts, apps/dsa-web/src/components/history/StockHistoryTrendDrawer.tsx, apps/dsa-web/src/components/report/MarketReviewReportView.tsx, apps/dsa-web/src/components/common/EmptyState.tsx, apps/dsa-web/src/index.css, apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/i18n/uiText.zhTW.generated.ts, apps/dsa-web/tests/ui_governance.test.ts, docs/CHANGELOG.md, 以及上述元件與頁面的既有測試
  - New: apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx, apps/dsa-web/src/components/common/AllocationBarList.tsx, apps/dsa-web/src/utils/allocation.ts, apps/dsa-web/src/components/decision-signals/DecisionSignalRows.tsx, apps/dsa-web/tests/research-pages-styles.test.ts, 以及新元件的測試檔
  - Removed: 無檔案刪除；`DecisionSignalCard` 匯出、`PIE_COLORS` 與 recharts `Pie` 用法、問股舊的 `.session-item.active`／`.chat-progress-item-*` 填底規則在收斂階段刪除
