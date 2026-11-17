## Summary

把報告頁的「輸入資料塊」大卡片改成報告頂部的一行資料摘要（可點擊或鍵盤展開明細，工程代碼收進「進階」），並把首頁「基礎配置未完成」的警示橫幅改成一行、可暫時隱藏、直接帶到對應設定分類的提醒列。僅前端，不改 API。

## Motivation

- 資料狀態卡目前放在報告底部（新聞之後），收合時桌面約 118px、手機 390 寬約 224px（量測於 2026-11-17，PLTR 報告 id 7），標題在手機被擠成「輸入…」，說明文字一字一行；展開後桌面 691px、手機 1201px（同次量測）。收合列本身就掛一顆紅色「缺失 1」徽章，展開後再重複一次標題與計數，並直接露出 `realtime_provider_fallback`、`chip_distribution_missing` 等工程代碼。
- 美股每份報告都會出現「行情：降級」與「籌碼：缺失」，這是資料來源能力造成的常態，但紅／橘徽章讓使用者以為分析出錯，削弱對報告本身的信任。
- 設定未完成的橫幅在桌面佔 62px、手機約 130px（同次量測，以模擬的 setup status 呈現），整條警示色、無法關閉，按鈕「去配置」只導到 `/settings` 首頁，不會帶到缺的那一類設定；繁中介面仍顯示「配置」等非台灣用語。
- 證據截圖（本地，不入庫）：`.claude/reviews/ui-audit/20261117/01`～`09-before-*.png`、`.claude/reviews/ui-audit/20261116/02-report-datacontext-desktop-dark.png`、`05-report-datacontext-mobile-dark.png`。

## Proposed Solution

1. **資料摘要列**：重寫 `AnalysisContextSummary`，移到報告最上方（`ReportOverview` 之前）。收合時是一行：狀態圓點 +「分析資料：3 項正常・2 項有限制・1 項未取得」+ 品質分 + 展開箭頭。八種後端狀態在前端歸成四級：正常、有限制（fallback / stale / estimated / partial）、未取得（missing / fetch_failed）、不適用（not_supported，中性灰、不算問題）。圓點色調依後端既有的 `dataQuality.level` 決定，不再用紅色徽章。展開後是逐項清單（問題項排前面）與白話說明；來源字串、告警碼、原因碼、觸發來源、新聞筆數、各項分數收進預設收合的「進階：來源與診斷碼」。
2. **設定提醒列**：首頁 `InlineAlert` 改為新元件 `SetupReminderBar`：中性底色、單行、左側警示色小圓點、「設定未完成：缺少 LLM 主渠道」、「前往設定」連結（帶 `?category=<第一個待處理必填項的分類>`）、關閉鈕。關閉只在目前瀏覽器分頁工作階段有效，缺項組合改變時會再出現；設定頁既有的「首次啟動配置檢查」卡片維持不變，作為關閉後的固定入口。
3. 新文案：報告區文案放 `apps/dsa-web/src/locales/reportComponents.ts`（zh 原文，`npm run i18n:zh-tw` 產生 zh-TW，en / ko 在元件內），首頁文案放 `apps/dsa-web/src/i18n/uiText.ts`（zh / en，zh-TW 由同一指令產生）。報告區不放 `uiText.ts` 的原因：`ui-localization` 規格要求報告區標籤在 ko 報告顯示韓文，而 `uiText.ts` 沒有 ko。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- 前端依 `subject.market === 'us'` 把籌碼「未取得」硬改成「不適用」：會讓 Web 與 Markdown 報告、通知對同一份資料說法不一，也違反 AGENTS.md「不寫死環境差異邏輯」。改為「需後端配合」：後端設定既有的 `chip_not_supported` metadata，前端已能正確顯示「不適用」。
- 保留卡片、只縮小字級：無法解決佔位與紅色徽章造成的誤解。
- 設定提醒永久關閉（localStorage）：會讓未完成設定的使用者失去提醒；選擇工作階段內關閉。

## Impact

- Affected specs: 新增 `web-report-status-ui`（報告資料摘要列、首頁設定提醒列）；`ui-localization` 不改要求（既有「Data status card in Traditional interface」情境仍適用於展開後的明細）。
- Affected code:
  - Modified: apps/dsa-web/src/components/report/AnalysisContextSummary.tsx, apps/dsa-web/src/components/report/ReportSummary.tsx, apps/dsa-web/src/locales/reportComponents.ts, apps/dsa-web/src/locales/reportComponents.zhTW.generated.ts, apps/dsa-web/src/pages/HomePage.tsx, apps/dsa-web/src/i18n/uiText.ts, apps/dsa-web/src/i18n/uiText.zhTW.generated.ts, apps/dsa-web/src/components/report/__tests__/AnalysisContextSummary.test.tsx, apps/dsa-web/src/pages/__tests__/HomePage.test.tsx, docs/CHANGELOG.md
  - New: apps/dsa-web/src/components/home/SetupReminderBar.tsx, apps/dsa-web/src/components/home/__tests__/SetupReminderBar.test.tsx
  - Removed: (none)
- 需後端配合（不在本次範圍）：美股籌碼應回傳 `not_supported` + `chip_not_supported`（`src/services/analysis_context_builder.py` 的 `_build_chip_block` 已支援，但目前沒有任何程式設定 `chip_not_supported` metadata）；美股行情的 yfinance 預期性 fallback 目前與真正的降級無法區分，需要後端提供可辨識的標記。
