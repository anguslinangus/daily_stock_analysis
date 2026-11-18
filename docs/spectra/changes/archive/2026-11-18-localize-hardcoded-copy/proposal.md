## Problem

台灣使用者把介面切到 `zh-TW`（或 `en`）時，仍有大量畫面顯示簡體中文。2026-11-18 以 TypeScript AST 掃描 `apps/dsa-web/src`（排除測試、`*.generated.ts`、`.d.ts` 與 i18n 來源檔 `i18n/uiText.ts`、`i18n/zhTwOverrides.ts`、`locales/featureText.ts`、`locales/screening.ts`、`locales/settingsHelp.ts`、`locales/reportComponents.ts`、`utils/systemConfigI18n.ts`、`utils/reportLanguage.ts`、`utils/marketPhase.ts`）實測：36 個檔案共有 760 個含中日韓漢字的字面值節點（JSX 文字 105 個、字串與模板字面值 655 個）沒有經過 `uiText` / `featureText` / `pickText`。數量最多的是 `LLMChannelEditor.tsx` 154、`PortfolioPage.tsx` 126、`utils/decisionAction.ts` 90、`ChatPage.tsx` 58、`api/error.ts` 45、`llmProviderTemplates.ts` 41、`AlertRuleForm.tsx` 34、`AlertNotificationHistory.tsx` 26、`AlertTriggerHistory.tsx` 26、`portfolioFormat.ts` 25（完整清單見 design.md「實測盤點」）。

此外：

- 後端回傳的顯示文字是簡體：首次啟動設定檢查（`src/services/system_config_service.py` 的 23 個 `_setup_check` 呼叫）、設定欄位文件連結標籤（`src/core/config_registry.py` 166 處、33 種不同標籤）與 3 個欄位的選項標籤、`/api/v1/agent/skills` 的 15 個策略名稱與說明、10 個內建選股策略的名稱與說明、大盤復盤歷史紀錄的「查看复盘」。
- OpenCC `s2twp` 產生的 zh-TW 有不符台灣用語的結果，實測於生成檔中：「型別」18 處（應為類型）、「訪問」18 處、「隻」20 處（副詞「只」被轉成量詞）、「計劃」3 處、「工作臺」2 處、「身份憑證」1 處、「告警規則」等頁面用語。
- `en` 介面打開中文報告時，報告區塊標籤仍是簡體（例如「本次分析资料状态」「止盈目标」），因為現行規格規定 `en` 介面 + `zh` 報告時標籤跟隨報告語言。
- 部分欄位直接顯示原始列舉或英文：用量頁 zh 文案寫死「Prompt tokens / Completion tokens」、回測與資料中心的狀態碼（`insufficient_data`、`unable`、`unconfigured`、`runtime_probe_not_performed` 等）沒有對應標籤時會原樣顯示。

## Root Cause

- 既有的 zh-TW 遷移（`add-zh-tw-locale`）只處理了 `language === 'en' ? … : …` 三元式；沒有語言分支、直接寫死簡體的字面值不會被 `npm run i18n:zh-tw -- --check` 的殘留檢查抓到（目前殘留數為 0，但上述 760 個節點仍存在）。
- 沒有任何測試阻止新的寫死中文字面值進入 TSX/TS。
- 後端把顯示文字當成 API 的一部分直接回傳，前端沒有可依穩定 id 對應的在地化表，或後端沒有提供穩定代碼（設定檢查訊息只有自由文字）。
- `zhTwOverrides.ts` 片語覆寫表沒有涵蓋上述 OpenCC 誤轉。

## Proposed Solution

修改既有能力 `ui-localization`（新增與修改需求，見 `specs/ui-localization/spec.md`），依「擴充 → 遷移 → 收斂」進行：

1. **擴充**：新增寫死中文字面值治理測試，先以實測逐檔數量建立「已知遺留清單」，要求實際結果與清單完全一致（新增違規或修好未刪清單都失敗）；只比對資料用的字串表以 `// zh-match:` 註解標示允許。補齊 `zhTwOverrides.ts` 的台灣用語覆寫，並在既有 `apps/dsa-web/src/i18n/__tests__/zhTw.test.ts` 新增 zh-TW 生成檔禁用詞測試。
2. **遷移**（依頁面分批，每批把對應檔案移出遺留清單）：設定 AI 模型區、問股頁、持股頁、警示頁、選股頁與自動完成、共用錯誤與 store 訊息、報告與執行流程。前端文字一律進 `uiText` 或 `featureText`（寫 zh 與 en），zh-TW 由 `npm run i18n:zh-tw` 生成。
3. **後端顯示文字**：後端回傳列舉或 id 的，由前端依穩定 id 對應在地化文字，找不到才顯示後端原文（策略、選股策略、文件連結、選項、狀態碼、大盤復盤）；設定檢查訊息是自由文字，後端以「只增不改」方式新增 `message_code`、`message_params`、`next_step_code` 欄位，前端據此在地化，舊欄位 `title`、`message`、`next_step` 保留不變。
4. **報告標籤語言**：`zh` 報告在 `en` 介面時，報告區塊標籤改為英文；報告正文（模型產生內容）不翻譯。
5. **收斂**：遺留清單清空，只剩以 `// zh-match:` 標示的比對表；刪除只為相容存在的舊比對路徑。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Success Criteria

- 治理測試（`apps/dsa-web/tests/zh_literal_governance.test.ts`）通過，且其遺留清單為空；在任一非允許檔案新增一個含漢字的字串字面值會讓測試失敗並印出檔案與行號。
- `npm run i18n:zh-tw -- --check` 結束碼為 0；zh-TW 生成檔不含禁用詞表中的任何詞（型別、訪問、隻、計劃、工作臺、身份憑證、告警規則）。
- 介面為 `zh-TW` 時，設定 AI 模型區、問股、持股、警示、選股、登入頁的按鈕、表頭、空狀態、提示與 toast 皆為台灣繁體；介面為 `en` 時同一批文字為英文。
- `GET /api/v1/system/config/setup/status`（設定檢查）回應仍含原有欄位與值，新增欄位為選填；舊前端不受影響。
- `cd apps/dsa-web && npm run lint && npm run build && npm test` 全過；後端 `./scripts/ci_gate.sh` 通過。

## Impact

- Affected code:
  - Modified: apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/i18n/zhTwOverrides.ts, apps/dsa-web/src/locales/featureText.ts, apps/dsa-web/src/locales/screening.ts, apps/dsa-web/src/locales/reportComponents.ts, apps/dsa-web/src/utils/reportLanguage.ts, apps/dsa-web/src/utils/systemConfigI18n.ts, apps/dsa-web/src/components/settings/LLMChannelEditor.tsx, apps/dsa-web/src/components/settings/llmProviderTemplates.ts, apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx, apps/dsa-web/src/components/settings/SettingsHelpButton.tsx, apps/dsa-web/src/pages/SettingsPage.tsx, apps/dsa-web/src/hooks/useSystemConfig.ts, apps/dsa-web/src/api/systemConfig.ts, apps/dsa-web/src/pages/ChatPage.tsx, apps/dsa-web/src/components/chat/ChatStrategyPicker.tsx, apps/dsa-web/src/stores/agentChatStore.ts, apps/dsa-web/src/utils/chatExport.ts, apps/dsa-web/src/utils/chatFollowUp.ts, apps/dsa-web/src/api/agent.ts, apps/dsa-web/src/pages/PortfolioPage.tsx, apps/dsa-web/src/utils/portfolioFormat.ts, apps/dsa-web/src/pages/AlertsPage.tsx, apps/dsa-web/src/components/alerts/AlertRuleForm.tsx, apps/dsa-web/src/components/alerts/AlertTriggerHistory.tsx, apps/dsa-web/src/components/alerts/AlertNotificationHistory.tsx, apps/dsa-web/src/pages/StockScreeningPage.tsx, apps/dsa-web/src/components/StockAutocomplete/SuggestionsList.tsx, apps/dsa-web/src/components/StockAutocomplete/StockAutocomplete.tsx, apps/dsa-web/src/api/error.ts, apps/dsa-web/src/components/common/ApiErrorAlert.tsx, apps/dsa-web/src/api/analysis.ts, apps/dsa-web/src/api/screening.ts, apps/dsa-web/src/api/stocks.ts, apps/dsa-web/src/contexts/AuthContext.tsx, apps/dsa-web/src/stores/stockPoolStore.ts, apps/dsa-web/src/hooks/useWatchlist.ts, apps/dsa-web/src/utils/validation.ts, apps/dsa-web/src/utils/format.ts, apps/dsa-web/src/utils/constants.ts, apps/dsa-web/src/utils/decisionAction.ts, apps/dsa-web/src/components/report/MarketReviewReportView.tsx, apps/dsa-web/src/components/report/ReportOverview.tsx, apps/dsa-web/src/types/analysis.ts, apps/dsa-web/src/hooks/useRunFlowSnapshot.ts, apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx, apps/dsa-web/src/components/run-flow/topologyViewModel.ts, apps/dsa-web/src/pages/BacktestPage.tsx, apps/dsa-web/src/pages/DataCenterPage.tsx, apps/dsa-web/src/pages/TokenUsagePage.tsx, apps/dsa-web/src/pages/HomePage.tsx, apps/dsa-web/src/components/history/HistoryListItem.tsx, apps/dsa-web/src/i18n/__tests__/zhTw.test.ts, src/services/system_config_service.py, api/v1/schemas/system_config.py, apps/dsa-web/src/types/systemConfig.ts, tests/test_system_config_service.py, tests/test_system_config_api.py, docs/CHANGELOG.md, docs/web-design-system.md
  - New: apps/dsa-web/tests/zh_literal_governance.test.ts
  - Removed: none
