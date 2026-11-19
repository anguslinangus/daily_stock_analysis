## Why

目前系統沒有「基準幣別」設定：持股總額與風險一律換算成 CNY、非 CNY 市場的新帳戶預設幣別錯誤（台股／日股／韓股被當成 CNY）、報告把所有個股價格都標成「元」、選股門檻與大盤成交額只有人民幣口徑。本 fork 的使用者以美元為基準，需要一個可設定的基準幣別，讓持股、報告、選股與大盤復盤都以同一幣別呈現，而且匯率缺失時要看得到，不能被默默當成 1:1。

## What Changes

- 新增設定鍵 `BASE_CURRENCY`（`src/config.py` 與 `src/core/config_registry.py`，Web 設定頁可選，zh / en / zh-TW 標籤），可選值 USD、CNY、HKD、TWD、JPY、KRW；未設定時預設 `CNY`，維持上游既有行為，本 fork 使用者在 `.env` 設 `BASE_CURRENCY=USD`。
- 新增共用匯率服務 `src/services/fx_service.py`：從 `PortfolioService` 抽出既有的 yfinance 抓取與 `portfolio_fx_rates` 快取查詢，回傳匯率與狀態（fresh / stale / missing）；持股、報告、選股、大盤復盤都用它，不另建平行實作。
- 持股：總額、集中度、回撤改以 `BASE_CURRENCY` 彙總；新帳戶未指定幣別時採 `BASE_CURRENCY`；`_default_currency_for_market` 修正為 tw→TWD、jp→JPY、kr→KRW；匯率刷新額外抓取每個帳戶幣別→基準幣別的匯率對；快照新增 `fx_status` 與 `fx_missing_pairs`，1:1 備援不再默默成立，Web 顯示「匯率缺失」標記。
- Web 持股頁：新帳戶幣別預設取快照幣別，幣別欄改為下拉選單；`formatMoney` 不再預設 CNY。
- 報告：個股價格依市場原生幣別標示（美股不再出現「元」），非基準幣別個股在推送與 Markdown 報告的狙擊點位附上基準幣別約當值，例如「¥18.50（≈ $2.56）」；匯率缺失時只顯示原生價格並加註「無匯率」。
- 選股：策略 YAML 新增 `screening.threshold_currency`（未填為 CNY，內建策略數值不變），成交額與市值門檻在過濾前依匯率換算為該市場原生幣別；候選股以原生值加基準幣別約當值顯示；Web 上的策略門檻以基準幣別為主、YAML 原生幣別為輔顯示（Web 目前無門檻輸入欄位，不新增編輯器；自訂策略以 `threshold_currency: USD` 直接用美元填寫）。
- 首頁「關鍵價位」面板：報告詳情 `meta` 新增 `currency_context`，非基準幣別個股的每個價位附 `≈ $` 約當值，stale／缺匯率標記與報告相同。
- 大盤復盤：兩市成交額等彙總成交額顯示原生值加基準幣別約當值，payload 新增約當欄位供 Web 使用。
- 美元大數字在 Web 與報告一律以 K / M / B / T 縮寫（如 `$12.3B`）；中文介面的非美元原生金額可維持億／萬。
- 文件：`.env.example`、`docs/full-guide.md`、`docs/full-guide_EN.md`、`docs/portfolio-risk-exposure-dashboard.md`、`docs/CHANGELOG.md`（扁平 `- [改进]` 一行）。

## Non-Goals

（詳見 design.md 的 Goals / Non-Goals。）

## Capabilities

### New Capabilities

- `base-currency`: 基準幣別設定、共用匯率服務與狀態、持股彙總與風險的基準幣別換算、新帳戶預設幣別、匯率缺失在 API 與持股頁的可見呈現。
- `currency-display`: 報告、推送、選股與大盤復盤中「原生幣別 + 基準幣別約當值」的呈現規則、選股門檻幣別換算，以及美元 K / M / B 縮寫。

### Modified Capabilities

（無）

## Impact

- 後端：src/config.py、src/core/config_registry.py、src/services/fx_service.py（新）、src/utils/currency.py（新）、src/services/portfolio_service.py、src/services/portfolio_risk_service.py、src/repositories/portfolio_repo.py（僅讀取既有方法）、api/v1/schemas/portfolio.py、api/v1/endpoints/portfolio.py、src/analyzer.py、src/notification.py、templates/report_markdown.j2、src/utils/sniper_points.py、src/market_analyzer.py、src/services/screening/models.py、src/services/screening/strategy.py、src/services/screening/pipeline.py、api/v1/endpoints/screening.py、api/v1/schemas/history.py、api/v1/endpoints/history.py、api/v1/endpoints/analysis.py、src/services/report_currency.py（新）。
- Web：apps/dsa-web/src/utils/portfolioFormat.ts、apps/dsa-web/src/utils/currencyFormat.ts（新）、apps/dsa-web/src/pages/PortfolioPage.tsx、apps/dsa-web/src/pages/StockScreeningPage.tsx、apps/dsa-web/src/components/report/MarketReviewReportView.tsx、apps/dsa-web/src/components/report/KeyLevelsPanel.tsx、apps/dsa-web/src/pages/HomePage.tsx、apps/dsa-web/src/types/portfolio.ts、apps/dsa-web/src/types/analysis.ts、apps/dsa-web/src/api/screening.ts、apps/dsa-web/src/utils/systemConfigI18n.ts、apps/dsa-web/src/locales/settingsHelp.ts 與 zh-TW 產生檔。
- API：持股快照、風險、匯率刷新、選股結果、大盤復盤 payload、報告詳情 meta 只做「新增欄位」，既有欄位語意不變；`PortfolioAccountCreateRequest.base_currency` 改為可省略（省略時取 `BASE_CURRENCY`）。
- 不涉及資料庫結構與既有資料遷移。
