## Summary

把報告畫面上的 emoji 狀態符號（✅❌⚠️🚨📊✨📢📌🟠…）與「彩色圓角方塊裡放圖示」的卡片，換成夜盤自己的元件：一個用狀態 token 上色、以幾何形狀加文字標籤表達的 `StatusMark`，以及「標籤＋值」的判讀格（操作建議、趨勢預測）。同時從網頁報告的 Markdown 產生端停止輸出裝飾 emoji，並在前端 Markdown 渲染層把歷史報告裡 LLM 寫出的 emoji 換成狀態記號或移除。推播通知（Telegram／企業微信等）維持原樣。

## Motivation

使用者回報三處畫面看起來是「AI 範本」而不是我們的工作台（HEAD 55cb36ec，盤點以函式名稱為準）：

1. 「作戰計畫」分頁的檢查清單直接印出 LLM 原文 `❌ 檢查項1：…`（`apps/dsa-web/src/components/report/ReportPlanPanel.tsx` 的清單區塊沒有經過右欄 `EntryChecklistPanel` 已在用的 `parseChecklistItem`）。
2. 「報告」分頁的操作建議／趨勢預測兩張卡片各帶一個 `bg-success/10`／`bg-warning/10` 的 32px 圓角方塊與線條圖示（`apps/dsa-web/src/components/report/ReportOverview.tsx`），標題是 11px 大寫字距標籤，而且卡片不能點卻有 hover 外框。
3. 完整報告的 Markdown 由 `src/services/history_service.py` 的 `_generate_single_stock_markdown` 即時產生，其中 37 行（實測，`rg` 計數）寫死 emoji 標題與符號（📊 業績預期、🚨 風險警報、✨ 利多催化、📢 最新動態、📌 核心結論、🟠 訊號圓點…）；風險／利多條目前的 ⚠️／✅ 則是 LLM 依提示詞自行加上的（`src/analyzer.py` 的 `SYSTEM_PROMPT` 等四份提示詞要求「用 ✅⚠️❌ 明確顯示」「風險點要醒目標出」）。

全站掃描另發現：三個報告載入失敗狀態用 48px `bg-danger/10` 圖示方塊置中（`ReportMarkdownDrawer.tsx`、`ReportMarkdownPanel.tsx`、`MarketReviewReportView.tsx`），問股回答的 Markdown 不經任何清理，`LLMChannelEditor.tsx` 用 `✕` 字元當刪除圖示，`HomeReportCenter.tsx` 的新聞缺失說明直接顯示後端 `⚠️` 前綴。`docs/web-design-system.md` 目前沒有任何規則或守門測試阻止 emoji 或圖示方塊回來。

## Proposed Solution

- 新增 `StatusMark` 共用元件：通過＝實心 6px 方塊、待查＝1px 空心方塊、不符＝實心 6px 菱形，配色走 `--success`／`--warning`／`--destructive`，面板中附可見文字標籤（通過／待查／不符），Markdown 中只畫形狀並由旁邊文字承載意義。進場檢查與作戰計畫的檢查清單都改用它，並把現有規格中 pass／fail 使用漲跌色的寫法改為狀態色。
- 把操作建議／趨勢預測改成一個面板內的兩個判讀格：12px 標籤＋16px 值；操作建議的動作字依既有 `getDecisionActionTone` 上狀態色，其餘中性；拿掉圖示方塊、hover 外框與大寫字距標籤。
- 三個載入失敗狀態改用既有 `EmptyState`（靠左、無圖示、附重試／關閉按鈕）。
- `_generate_single_stock_markdown` 移除所有裝飾 emoji，狀態改用文字（是／否、健康／一般／警惕）。因為網頁報告與分享圖都是從資料庫的 `raw_result` 即時重建，這一步同時讓歷史報告的模板部分變乾淨。
- 前端新增 Markdown 清理外掛（同時套在報告 Markdown 與問股回答）：文字中意義明確的狀態 emoji（✅✔️☑️→通過、❌✖️→不符、⚠️🚨❗→待查）換成 `StatusMark`，其餘 emoji（含 🟢🟡🟠🔴⚪ 這類在不同來源代表訊號或漲跌、意義不一的圓點）一律移除；程式碼區塊不動。
- LLM 提示詞：保留檢查清單 `✅/⚠️/❌` 前綴（它是 `parseChecklistItem` 與推播 `report_renderer.py` 解析狀態的資料契約），但要求其餘自由文字欄位不得以 emoji 或裝飾符號開頭或點綴。
- 治理：`apps/dsa-web/tests/ui_governance.test.ts` 新增兩條全站規則——非測試原始碼不得出現 emoji 字元（比對用的字元以 `\u{…}` 跳脫寫在單一模組）、不得出現「固定方形尺寸＋置中＋狀態／選取色半透明底」的圖示方塊；`docs/web-design-system.md` 增加對應章節。

### Capabilities

- Modified: `web-report-workspace`（檢查清單配色與記號、判讀格、作戰計畫清單、報告 Markdown 清理、失敗狀態）
- Modified: `web-visual-theme`（emoji 與圖示方塊的全站守門）
- Modified: `ai-decision-report`（網頁報告 Markdown 不含裝飾 emoji、提示詞自由文字不含 emoji）

## Non-Goals (optional)

細節見 design.md 的 Goals / Non-Goals。重點：推播通知（`src/notification.py`、`templates/*.j2`）不改；大盤復盤儲存的 Markdown 與 `src/market_analyzer.py` 不改來源（與推播共用），只靠前端清理；「複製 Markdown」與下載仍輸出原文。

## Alternatives Considered (optional)

- 用 lucide 的勾／叉／驚嘆圖示取代 emoji：仍是「彩色圖示代表狀態」，在 11–13px 列中與漲跌數字搶色，且 craft-floor 要求圖示有一致筆畫系統，三個狀態用不同圖示會變成新的裝飾。不採用。
- 在後端把 LLM 文字中的 emoji 全部清掉並回寫資料庫：會改到推播與原始資料，且無法回復。不採用，改在網頁渲染層處理。
- 叫 LLM 改用 `[PASS]` 之類的文字前綴：會破壞推播與既有解析器，並讓歷史資料出現兩種格式。不採用。

## Impact

- Affected specs: `web-report-workspace`, `web-visual-theme`, `ai-decision-report`
- Affected code:
  - Modified: apps/dsa-web/src/components/report/EntryChecklistPanel.tsx, apps/dsa-web/src/components/report/ReportPlanPanel.tsx, apps/dsa-web/src/components/report/ReportOverview.tsx, apps/dsa-web/src/components/report/ReportMarkdownBody.tsx, apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx, apps/dsa-web/src/components/report/ReportMarkdownPanel.tsx, apps/dsa-web/src/components/report/MarketReviewReportView.tsx, apps/dsa-web/src/components/home/HomeReportCenter.tsx, apps/dsa-web/src/components/settings/LLMChannelEditor.tsx, apps/dsa-web/src/components/common/index.ts, apps/dsa-web/src/pages/ChatPage.tsx, apps/dsa-web/src/utils/reportDesk.ts, apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/index.css, apps/dsa-web/tests/ui_governance.test.ts, docs/web-design-system.md, docs/CHANGELOG.md, src/services/history_service.py, src/analyzer.py
  - New: apps/dsa-web/src/components/common/StatusMark.tsx, apps/dsa-web/src/utils/reportMarks.ts, apps/dsa-web/src/utils/remarkReportMarks.ts
  - Removed: none
