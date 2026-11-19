## Context

系統目前把 CNY 寫死在多處（以下位置已於 HEAD e72ab5c2 逐一核對）：

- 持股：`PortfolioService.get_portfolio_snapshot` 以區域變數 `aggregate_currency = "CNY"` 彙總；`PortfolioRiskService._build_concentration`、`_build_sector_concentration`、`_build_drawdown` 皆以 `to_currency="CNY"` 換算，且集中度丟棄換算回傳的 stale 旗標。`PortfolioAccountCreateRequest.base_currency` 預設 `"CNY"`。`PortfolioService._default_currency_for_market` 只認 hk / us，其餘（含 tw / jp / kr）回傳 CNY。
- 匯率：`PortfolioService._convert_amount` 依序查直接匯率、反向匯率，查不到時回傳原值並標 `fallback_1_to_1`（stale=True）；快照只回傳布林 `fx_stale`，無法分辨「過期」與「完全沒有匯率」。`refresh_fx_rates` → `_refresh_account_fx_rates` 只抓「交易／現金幣別 → 帳戶幣別」，從不抓「帳戶幣別 → 彙總幣別」，因此 HKD 帳戶在 CNY 彙總下永遠走 1:1。抓取用 `_fetch_fx_rate_from_yfinance`（`{FROM}{TO}=X` 近 7 日收盤），快取表 `portfolio_fx_rates`，存取經 `PortfolioRepository.save_fx_rate` / `get_latest_fx_rate`。
- Web：`formatMoney(value, currency = 'CNY')`；`PortfolioPage` 多處 `|| 'CNY'` 後援、新帳戶表單 `baseCurrency: 'CNY'`、幣別欄位為自由輸入；`StockScreeningPage` 的 `formatAmount` 只有億／萬或 K/M/B 而無幣別；`MarketReviewReportView` 的 `formatMarketAmount` 只接 `turnoverUnit` 字串。
- 報告：`src/analyzer.py` 的提示詞行情表在非英文時一律 `price_unit = " 元"`，即時行情表「当前价格」與籌碼「平均成本」寫死「元」，`_format_amount` 一律接「亿元／万元／元」；兩份中文 JSON 範例（`LEGACY_DEFAULT_SYSTEM_PROMPT`、`SYSTEM_PROMPT`）狙擊點位寫「XX元」。`NotificationService._CURRENCY_SUFFIX` 未知幣別後援為「元」，且無 JPY / KRW。狙擊點位顯示經三份各自的 `_clean_sniper_value`（`src/notification.py`、`src/services/history_service.py`、`src/services/report_renderer.py`）。`parse_sniper_value`（`src/utils/sniper_points.py`）以「元」或第一個括號前的數字解析價格。
- 選股：`HardFilterConfig.amount_min / market_cap_min / market_cap_max` 直接與快照原生欄位 `amount`、`total_mv` 比較；10 份內建策略 YAML 皆 `market_scope: [cn]`，數值以人民幣校準；API 的 market 只接 cn / us。
- 大盤復盤：`MarketAnalyzer` 依 `region` 給成交額單位，`total_amount` 以「亿」（cn）計；markdown「两市成交额」列與 breadth payload（`total_amount`、`turnover_unit`）皆只有原生值。
- 即時報價 `UnifiedRealtimeQuote.currency` 只有 yfinance 來源會填，其他來源為 None。

限制：AGENTS.md 要求新設定同步 `.env.example` 與文件、穩定性優先、API 只做新增欄位、上游預設行為保持 CNY 相容；目前沒有任何持股帳戶，不需資料遷移。

## Goals / Non-Goals

**Goals:**

- 一個設定鍵決定基準幣別，持股彙總、風險、報告約當值、選股約當值、大盤約當值都用它。
- 全系統共用一個匯率服務，匯率狀態（fresh / stale / missing）一路傳到使用者看得到的地方。
- 報告個股價格以市場原生幣別標示，非基準幣別附約當值；匯率缺失時不捏造數字。
- 選股門檻可宣告幣別，過濾前換算成市場原生幣別。
- Web 選股頁的門檻以基準幣別為主顯示、原生幣別為輔；首頁「關鍵價位」面板對非基準幣別個股附約當值。
- 美元大數字以 K / M / B / T 呈現。

**Non-Goals:**

- 資料庫欄位預設值（`src/storage.py` 中帳戶、交易、現金等表的 `'CNY'` 預設）與既有資料列的遷移。
- 回測與 token 用量頁（兩者皆無幣別）。
- K 線圖上的價格軸與價格線（維持原生價格；首頁「關鍵價位」面板則在範圍內，見「首頁關鍵價位面板附約當值」）。
- 為選股門檻新增 Web 編輯器（目前 Web 介面沒有任何門檻輸入欄位，門檻只存在於策略 YAML；本變更只改變門檻在 Web 上的顯示幣別）。
- 改寫內建選股策略 YAML 的數值或幣別（保持人民幣，換算只在顯示與過濾的邊界進行）。
- 選股熱點清單（hotspots）的成交額約當值；只有選股執行結果的候選股有約當值。
- 大盤復盤逐指數表格的成交額欄位（維持原生單位，欄名已標示幣別）。
- 新增 yfinance 以外的匯率資料源。

## Decisions

### 設定鍵 BASE_CURRENCY 預設 CNY

新增單一設定鍵 `BASE_CURRENCY`，`Config.base_currency: str = "CNY"`，可選值 `USD, CNY, HKD, TWD, JPY, KRW`（無效值記錄警告並退回 CNY，與 `REPORT_LANGUAGE` 的處理一致）。在 `config_registry` 註冊為 `category: "base"`、`ui_control: "select"`、`validation.enum`，Web 設定頁自動出現；標籤與說明寫入 `apps/dsa-web/src/utils/systemConfigI18n.ts`，zh-TW 由 `npm run i18n:zh-tw` 產生。

替代方案：預設 USD（會改變所有上游使用者的持股總額與報告，違反相容要求）；拆成 `DISPLAY_CURRENCY` 與 `PORTFOLIO_BASE_CURRENCY` 兩鍵（多一個開關卻沒有實際需求）。本 fork 的使用者自行在 `.env` 設 `BASE_CURRENCY=USD`，本變更不改使用者的 `.env`。

### 共用匯率服務 FxService 取代分散的換算

新增 `src/services/fx_service.py`，提供：

- `FxQuote`（dataclass）：`from_currency`、`to_currency`、`rate: Optional[float]`、`status: Literal["fresh","stale","missing"]`、`rate_date: Optional[date]`、`source: Optional[str]`。
- `FxService.get_quote(from_currency, to_currency, *, as_of, allow_fetch=False) -> FxQuote`：同幣別回傳 rate=1、fresh；先查 `get_latest_fx_rate` 直接對，再查反向對取倒數；`allow_fetch=True` 且快取中沒有 `rate_date == as_of` 的列時，呼叫 `fetch_rate_from_yfinance` 一次並 `save_fx_rate`；抓取失敗但有舊列 → stale；完全沒有 → missing（rate=None）。同一行程內對同一 (from, to, as_of) 的線上抓取最多一次（記憶體 memo），避免報告逐檔重抓。
- `FxService.convert(amount, from_currency, to_currency, *, as_of, allow_fetch=False) -> Tuple[Optional[float], FxQuote]`。
- `fetch_rate_from_yfinance`：由 `PortfolioService._fetch_fx_rate_from_yfinance` 搬入；`PortfolioService._fetch_fx_rate_from_yfinance` 保留為委派給它的 staticmethod，現有測試（`tests/test_portfolio_pr2.py` 會 patch 此名稱）不需改寫。

`PortfolioService._convert_amount` 改為委派 `FxService.get_quote(allow_fetch=False)`，其三元回傳 `(amount, is_stale, method)` 保持不變：missing 時仍回傳原值、stale=True、method=`fallback_1_to_1`，讓持股管線不中斷；差別在快照會把 missing 明確揭露（見下一個決策）。報告、選股、大盤復盤則不使用 1:1 後援，missing 時不輸出約當值。

替代方案：報告各自用 yfinance 抓匯率（平行實作，違反 AGENTS.md）；新建獨立快取表（多一張表、多一份 stale 語意）。重用 `portfolio_fx_rates` 讓持股刷新與報告共享同一份匯率。

### 持股以基準幣別彙總並揭露匯率缺失

- `get_portfolio_snapshot` 的 `aggregate_currency` 取 `get_config().base_currency`；`PortfolioRiskService` 三處 `to_currency="CNY"` 改為 `snapshot["currency"]`（回撤用同一個基準幣別），集中度與產業集中度不再丟棄 stale 旗標，回傳各自的 `fx_stale`。
- 快照與每個帳戶新增 `fx_status: "fresh" | "stale" | "missing"` 與 `fx_missing_pairs: List[str]`（格式 `"HKD/USD"`，去重、排序）；`fx_stale` 保留，語意為「stale 或 missing」，舊客戶端不受影響。判定來源是 `_convert_amount` 回傳的 method：`fallback_1_to_1` → missing。
- `_default_currency_for_market` 改用共用的 `currency_for_market`（cn→CNY、hk→HKD、us→USD、jp→JPY、kr→KRW、tw→TWD，未知→CNY）。
- `PortfolioAccountCreateRequest.base_currency` 改為 `Optional[str] = None`；service 建立帳戶時若為 None 則用 `BASE_CURRENCY`。
- `refresh_fx_rates` 除既有的「交易／現金幣別 → 帳戶幣別」外，另對每個帳戶幣別 ≠ 基準幣別者加入「帳戶幣別 → 基準幣別」一對（同一對跨帳戶只抓一次），統計併入 `pair_count / updated_count / stale_count / error_count`。

### 原生價格加約當值的報告格式

新增 `src/utils/currency.py`（純函式、無 I/O）：

- `SUPPORTED_CURRENCIES = ("USD","CNY","HKD","TWD","JPY","KRW")`、`currency_for_market(market)`、`currency_for_stock(code, quote_currency=None)`（有報價幣別就用，否則 `detect_market(code)` 推得）。
- `format_native_price(value, currency, language)`：CNY 在中文報告維持「18.50 元」（上游 A 股報告文字不變）；其他幣別用前綴符號 `$`、`HK$`、`NT$`、`JP¥`、`₩`，英文報告 CNY 用 `¥`。
- `format_money_compact(amount, currency, language)`：USD 一律 K / M / B / T（`$12.3B`，一位小數）；中文報告的非 USD 用億／萬（`1.23 亿元`、`3.40 亿港元`）；英文報告其他幣別也用 K / M / B / T 加符號。
- `format_with_equivalent(native_text, base_amount, quote, base_currency, language)`：fresh →「¥18.50（≈ $2.56）」；stale →「¥18.50（≈ $2.56，汇率过期）」；missing →「¥18.50（无汇率）」；英文為 `(≈ $2.56)`、`(≈ $2.56, stale FX)`、`(FX unavailable)`。zh-TW 輸出沿用既有 report script 轉換。

新增 `src/services/report_currency.py`：`annotate_sniper_value(value, *, stock_code, quote_currency, report_language, as_of, fx_service)`——先套用原本的前綴清除，再以 `parse_sniper_value` 取數字；原生幣別 = 基準幣別或解析不到數字時原樣回傳；否則以 `FxService.get_quote(native, base, as_of, allow_fetch=(as_of == today))` 附加約當值。三處 `_clean_sniper_value` 呼叫點（`NotificationService`、`HistoryService` 的 Markdown 報告、`report_renderer` 的 Jinja 範本函式）都改走它。LLM 原始文字不改寫、不入庫，約當值只在呈現時產生。

提示詞：`_format_amount`、行情表 `price_unit`、即時行情「当前价格」、籌碼「平均成本」改用 `format_native_price` / `format_money_compact`（只給原生幣別，不把約當值送進 LLM，以免模型改用美元報價）；兩份中文 JSON 範例的「XX元」改為依市場代入的佔位 `{price_example_placeholder}`（cn：`XX元`；us：`$XX`；hk：`HK$XX`；jp：`JP¥XX`；kr：`₩XX`；tw：`NT$XX`），在 `_get_analysis_system_prompt` 與 `{market_placeholder}` 同處替換。`NotificationService._CURRENCY_SUFFIX` 補 JPY / KRW，未知幣別改為依股票市場推得的幣別，USD 金額改用 `format_money_compact`。

`parse_sniper_value` 需能解析 `$185.20`、`HK$320.40（MA5附近）`、`NT$612`、`₩71,500` 等無「元」格式，`HK$` 與 `NT$` 中的字母不得被當成數字前綴誤判。

### 選股門檻以 threshold_currency 宣告並換算

- 策略 YAML 的 `screening` 段新增可選鍵 `threshold_currency`（加入 `_SCREENING_KEYS`），`ScreeningConfig.threshold_currency: str = "CNY"`；值必須在 `SUPPORTED_CURRENCIES` 內，否則載入策略時拋出與未知鍵同類的 `ValueError`。
- `screen()` 在套用快照硬過濾前，若 `threshold_currency` ≠ 市場原生幣別（cn→CNY、us→USD），以 `FxService.get_quote(threshold_currency, native, as_of=today, allow_fetch=True)` 換算 `amount_min`、`market_cap_min`、`market_cap_max`（`dataclasses.replace` 產生新的 `HardFilterConfig`，不改動快取中的策略物件）；stale 時照用並在 `degradation` 加一行 `FX threshold conversion: CNY/USD stale rate_date=YYYY-MM-DD`；missing 時中止本次選股並拋出 `ValueError("FX rate CNY/USD unavailable for screening thresholds")`，由既有任務錯誤路徑呈現。`/api/v1/screening/check` 走同一個換算函式。
- `ScreenResult` 新增 `currency_context: dict`：`{"native_currency","base_currency","rate","fx_status","rate_date"}`，rate 為原生→基準（同幣別時 1.0、fresh）；原生→基準匯率缺失只影響顯示，不中止選股。
- 策略清單 `StrategyInfo` 新增 `threshold_currency` 與 `currency_thresholds`（每個啟用中的金額門檻：`key`、`value`、`currency`，以及換算到基準幣別的 `base_value`、`base_currency`、`fx_status`、`rate_date`）。換算用 `FxService.get_quote(threshold_currency, BASE_CURRENCY, as_of=today, allow_fetch=True)`，同一行程每對每日最多線上抓一次；missing 時 `base_value` 為 null、`fx_status="missing"`，策略清單照常回傳。
- Web 選股頁的策略資訊以基準幣別為主、YAML 原生幣別為輔顯示門檻，例如 `成交額 ≥ $1.4M（¥1,000 萬）`；stale 時主值後加「匯率過期」標記；missing 時只顯示原生值並加「無匯率」標記。目前 Web 沒有門檻輸入欄位（門檻只在 YAML），因此「以基準幣別輸入」不新增編輯器：自訂策略可在 YAML 宣告 `threshold_currency: USD` 直接以美元填寫，這就是本 fork 的美元輸入途徑。

使用者決策（2026-11-19）：「全部換成 USD」——Web 上看到與輸入的門檻都以 `BASE_CURRENCY` 表示；內建 YAML 保留 CNY 數值以維持上游相容，換算只在邊界（顯示、過濾）發生。

替代方案：直接把 YAML 數值解讀為 `BASE_CURRENCY`（設 USD 後 A 股門檻瞬間放大約 7 倍，內建策略失效）；缺匯率時略過金額門檻（會在使用者不知情下改變候選池）；把內建 YAML 改寫為美元（與上游衝突、每次同步都要重改）。

### 首頁關鍵價位面板附約當值

報告詳情回應的 `ReportMeta` 新增可選 `currency_context`，形狀與選股結果的 `currency_context` 相同：`{"native_currency","base_currency","rate","fx_status","rate_date"}`，rate 為原生→基準。由 `src/services/report_currency.py` 的共用函式 `build_currency_context(native_currency, *, as_of, allow_fetch, fx_service=None)` 產生（選股結果也用它，不另寫一份），原生幣別以 `currency_for_stock(stock_code)` 推得，`as_of` 為報告建立日，只有報告日為今日才允許線上抓取；指數（`asset_type == "index"`）與原生 = 基準時 rate=1.0、fresh。三個 `ReportMeta` 建構點（`api/v1/endpoints/history.py` 報告詳情、`api/v1/endpoints/analysis.py` 兩處）都填入；FX 例外只記 warning，欄位為 null，不影響報告回傳。

Web `KeyLevelsPanel` 接受可選 `currencyContext`（由 `HomePage` 傳入 `selectedReport.meta.currencyContext`）：原生 ≠ 基準時，每個有數值的價位（含現價列）在原生價格下方多一行 `≈ $2.56`，stale 為 `≈ $2.56 · 匯率過期`，missing 為「無匯率」；文字與數字格式用 `currencyFormat.ts` 的 `formatWithEquivalent` / `fxStatusLabel`，與報告同一組字樣。原生 = 基準（美股）或缺 `currencyContext`（舊後端）時面板與現在完全相同。

替代方案：在前端另抓匯率（多一條 API、與報告匯率可能不一致）；把約當值寫入 `ReportStrategy` 字串（會改動 LLM 原文欄位，違反「原文不改寫」）。

### 大盤復盤成交額附基準幣別約當值

`MarketAnalyzer` 依 `region` 取原生幣別；`total_amount` 換回原始金額後以 `FxService` 換成基準幣別（allow_fetch=True）。markdown「两市成交额」列與摘要理由句改為原生值後加 `format_with_equivalent` 的括號；breadth payload 新增 `total_amount_base`（基準幣別原始金額，missing 時為 null）、`base_currency`、`fx_status`。原生幣別 = 基準幣別時不加括號、`fx_status="fresh"`。

### Web 金額格式集中於 currencyFormat 工具

新增 `apps/dsa-web/src/utils/currencyFormat.ts`：`SUPPORTED_CURRENCIES`、`formatCompactMoney(value, currency, language)`（USD 一律 K/M/B/T；中文介面非 USD 用億／萬文字，取自 locale 檔）、`formatWithEquivalent(...)`、`fxStatusLabel(...)`。`formatMoney(value, currency)` 的第二參數改為必填，`PortfolioPage` 的 `|| 'CNY'` 改為 `|| snapshot.currency`，快照未載入時顯示缺值符號而非假定幣別。新帳戶表單預設幣別取快照 `currency`（後端的 `BASE_CURRENCY`），幣別欄改為 `<select>`，選項為 `SUPPORTED_CURRENCIES`。所有中文字串放在 locale 檔，符合 `zh_literal_governance`。

## Implementation Contract

**行為**

- `BASE_CURRENCY=USD` 時：`GET /api/v1/portfolio/snapshot` 回傳 `currency: "USD"`，各總額為美元；`GET /api/v1/portfolio/risk` 的 `currency` 為 `"USD"`，集中度與回撤以美元計算。
- 有 HKD 帳戶而快取沒有 HKD/USD 匯率時：快照 `fx_status: "missing"`、`fx_missing_pairs: ["HKD/USD"]`、`fx_stale: true`；持股頁「匯率狀態」格顯示「匯率缺失」警示標記並列出 `HKD/USD`，總權益等金額旁顯示未換算標記。呼叫 `POST /api/v1/portfolio/fx/refresh` 後 HKD/USD 被抓取，`pair_count` 包含此對。
- 未帶 `base_currency` 建立帳戶 → 帳戶 `base_currency` 等於 `BASE_CURRENCY`；在 tw 帳戶下記錄未帶幣別的交易 → 幣別為 TWD。
- 中文報告、`BASE_CURRENCY=USD`：A 股狙擊點位「18.50 元（≈ $2.56）」；美股「$185.20」不出現「元」、不附括號；港股匯率缺失「HK$320.40（无汇率）」。`BASE_CURRENCY=CNY`（預設）時 A 股報告文字與現行完全相同。
- 自訂策略 `threshold_currency: USD`、`amount_min: 10000000` 在 cn 市場以 USD/CNY 匯率換算後過濾；匯率完全缺失時任務失敗並顯示上述錯誤訊息。
- 大盤復盤（cn、`BASE_CURRENCY=USD`）：「两市成交额 | 12345 亿（≈ $171.5B）」，Web 成交額格顯示同樣的原生值加約當值。
- 選股頁（`BASE_CURRENCY=USD`、CNY/USD fresh 0.1389）：內建策略 `amount_min: 10000000`（CNY）顯示為 `$1.4M`，其後次要文字 `¥1,000 萬`（zh-TW）；過濾仍以 10000000 CNY 比較。
- 首頁關鍵價位（`600519`、`BASE_CURRENCY=USD`、fresh 0.1384）：理想買入「18.50」下方顯示 `≈ $2.56`；`AAPL` 不顯示約當行；missing 顯示「無匯率」。

**介面／資料形狀（皆為新增欄位）**

- 快照：`fx_status`、`fx_missing_pairs`（頂層與每個 account）。
- 風險：`concentration.fx_stale`、`sector_concentration.fx_stale`。
- 帳戶建立請求：`base_currency` 可省略。
- 選股結果：`currency_context`；策略清單：`threshold_currency`、`currency_thresholds`（含 `base_value`、`base_currency`、`fx_status`、`rate_date`）。
- 報告詳情：`meta.currency_context`（與選股 `currency_context` 同形狀）。
- 大盤 breadth：`total_amount_base`、`base_currency`、`fx_status`。
- Web 型別對應的 camelCase 欄位為可選欄位。

**失敗模式**

- 匯率 missing：持股維持 1:1 數值但明確標示；報告／大盤只顯示原生值並加註；選股門檻換算中止任務；選股顯示約當值缺失時只顯示原生值。
- yfinance 例外：記錄 warning，不拋出到報告或推送流程；同一行程對同一對每日最多線上抓一次。
- 無效 `BASE_CURRENCY`：警告並採 CNY。

**驗收**

- 後端：`tests/test_fx_service.py`（新）、`tests/test_currency_utils.py`（新）、`tests/test_portfolio_pr2.py`、`tests/test_portfolio_service.py`、`tests/test_portfolio_api.py`、`tests/test_notification.py`、`tests/test_analyzer_prompt_language.py`、`tests/test_market_review.py`、`tests/test_builtin_screening_engine.py`、`tests/test_screening_api.py`、`tests/test_config_registry.py`、`tests/test_system_config_service.py` 中對應新案例通過。
- 後端另含：`tests/test_analysis_history.py`斷言 `meta.currency_context`。
- Web：`portfolioFormat.test.ts`、`currencyFormat.test.ts`（新）、`PortfolioPage.test.tsx`、`StockScreeningPage.test.tsx`、`MarketReviewReportView.test.tsx`、`DeskPanels.test.tsx`（關鍵價位）新案例通過；`tests/ui_governance.test.ts`、`tests/zh_literal_governance.test.ts`、`tests/parsed_error_governance.test.ts` 通過；`npm run i18n:zh-tw -- --check` 與 `npm run build` 通過。
- 瀏覽器 QA（唯讀、mock API）確認持股頁幣別下拉與匯率缺失標記、選股約當值與門檻基準幣別顯示、大盤成交額約當值、首頁關鍵價位約當值。

**範圍**：見 Goals / Non-Goals。範圍內：持股、報告／推送、選股（結果與門檻顯示）、大盤復盤、首頁關鍵價位面板。範圍外：DB 預設值、回測、token 用量、K 線價格軸、選股門檻 Web 編輯器、內建策略 YAML 數值。

## Implementation Notes（實作偏差紀錄）

- 大盤 breadth payload 另加 `native_currency`（新增欄位）：Web 需要它判斷「原生＝基準時不顯示約當值」，`base_currency` 與 `fx_status` 本身無法區分。
- 選股策略清單的 `base_value`、`base_currency`、`fx_status`、`rate_date` 由 `ScreeningService.strategies()` 補上，而非在 `StrategyInfo` 純函式中計算：`_list_strategies()` 每次選股都會被呼叫，放在那裡會讓過濾路徑多查匯率。`/screen/check` 遇匯率缺失回 HTTP 424 `screening_fx_unavailable`；選股任務缺匯率回 400 `screening_screen_rejected`（訊息含 `USD/CNY`）。
- Web 金額縮寫在中文介面的非 USD 金額，整數時省略 `.00` 並加千分位（`¥1,000 萬`），非整數維持兩位小數（`¥12.35 億`）；spec 的 compact 表已補此列。
- `formatMoney(value, currency)`：`currency` 必填；`null/undefined` 顯示缺值符號，空字串只印數字（沿用持股表頭已標幣別時的既有用法）。
- 1.1 的設定值解析測試放在 `tests/test_config_registry.py`（`TestBaseCurrencySetting`），schema 測試放在 `tests/test_system_config_service.py`。
- `tests/conftest.py` 新增 autouse fixture，非 `network` 標記的測試一律把 `fx_service.fetch_rate_from_yfinance` 換成回傳 None 的假函式，避免離線測試線上抓匯率或把抓到的匯率寫進快取。

- `parse_sniper_value` 原本即可正確解析 `$`、`HK$`、`NT$`、`JP¥`、`₩71,500`，`src/utils/sniper_points.py` 未改，4.1 以新測試 `tests/test_sniper_points_parser.py` 鎖定行為。
- A 股提示詞須逐字不變，因此 CNY 價格格維持原始值加「 元」（如 `1850.0 元`），不改成 spec 範例的 `1850.00 元`；英文／韓文提示詞的價格格維持無單位；CNY 金額在各語言輸出不變，只有非 CNY 金額改用符號與 K/M/B。每股股利（如 `1.0500 美元`）不縮寫。
- 未設 `BASE_CURRENCY`（CNY）時，非 CNY 個股（如美股）的狙擊點位也會附人民幣約當值，這是 spec「原生 ≠ 基準即附約當值」的直接結果；A 股輸出不變。
- 持股：帳戶層 `fx_status` 同時涵蓋帳戶內（交易／現金 → 帳戶幣別）與帳戶 → 基準兩類換算，帳戶層 `fx_stale` 在非 fresh 時也強制為 true；刷新時交易／現金 → 帳戶的同一對跨帳戶也只抓一次（`pair_count` 不再重複計算）。

- 大盤：英文 Breadth 行與英文摘要理由句也附約當值（spec 僅點名 Markdown 列與摘要理由句）；breadth 新欄位只在 `total_amount` 非 0 時出現；非 cn 市場目前沒有市場統計，因此輸出不變。

- 提示詞行情價格保留資料源原始精度（`format_native_price(..., decimals=None)`），避免 `HK$0.035` 被四捨五入成 `HK$0.04`；當日 K 線缺值時與 HEAD 一樣輸出 `N/A 元`。spec 的 prompt notation 範例表已改為原始值寫法。
- FxService：快取匯率比 `as_of` 舊超過 `MAX_RATE_AGE_DAYS = 3` 天時，即使不允許線上抓取也標為 stale（3 天涵蓋週五收盤到週一）。同一 (pair, as_of) 的線上抓取以 Event 協調：其他執行緒等待進行中的那一次（最多 30 秒），不再把「抓取中」誤判為失敗。
- 基準幣別解析統一為 `src/utils/currency.resolve_base_currency(config, default=...)`（驗證支援清單）；報告附約當值的路徑以 `default=None` 表示「無效設定則不附」。
- 推送狙擊點位以 `market_snapshot.currency`（有則優先）判定原生幣別。
- 報告／Web 金額縮寫在進位到下一單位時改用下一單位（`999,950 → $1.0M`、`9,999.6 元 → 1.00 万元`）；Python 負數為 `-$1.0K`，Web 為 `−$1.0K`（U+2212，依 UI 治理規則）。
- `tests/conftest.py`：測試期間清除 `BASE_CURRENCY`、`ENV_FILE` 指向空白暫存檔、`DATABASE_PATH` 指向暫存 DB，並在 `DatabaseManager` 初始化時拒絕開啟 `data/stock_analysis.db`。
- 系統設定頁 `BASE_CURRENCY` 選項補上 zh／en 標籤（如「美元（USD）」），並重新產生 `configRegistrySnapshot.json`。

## Risks / Trade-offs

- [報告呈現時線上抓匯率拖慢推送] → 只在 `as_of == today` 且快取無當日列時抓、行程內 memo、每對每日最多一次；失敗即走 stale / missing，不重試。
- [`parse_sniper_value` 對新格式誤判數字（例如把 `MA20` 或 `HK$` 當價格）] → 為 `$`、`HK$`、`NT$`、`JP¥`、`₩` 格式加參數化測試；解析不到時原樣輸出，不附約當值。
- [持股 missing 時仍以 1:1 加總，總額數字本身不正確] → 以 `fx_status` 與 UI 標記明確揭露，並提供刷新按鈕；不改為排除，以免帳戶從總額中「消失」。
- [選股門檻隨每日匯率浮動，同一策略不同日結果略有差異] → 在 `degradation` 與策略資訊中揭露換算幣別；內建策略仍為 CNY 不受影響。
- [歷史報告以「報告日當時」的快取匯率呈現，若當日沒有匯率就顯示 stale 或 missing] → 屬預期；不以今日匯率回填歷史報告。
- [`BASE_CURRENCY` 改值後，既有每日持股快照（`portfolio_daily_snapshots`）的回撤序列以各列 `base_currency` 重新換算到新基準] → 回撤本來就逐列換算，無需遷移。

## Migration Plan

1. 部署：不需資料遷移；未設 `BASE_CURRENCY` 的部署行為與現行相同（CNY）。
2. 本 fork：在 `.env` 加 `BASE_CURRENCY=USD`（或於 Web 設定頁選擇），重新啟動服務後於持股頁按一次「刷新匯率」。
3. 回滾：移除 `BASE_CURRENCY` 或設回 CNY 即恢復人民幣彙總；程式回滾為還原本變更的提交，新增的 API 欄位為可選，舊 Web 可忽略。

## Open Questions

（無。原「內建策略是否改寫為美元」已由使用者 2026-11-19 決定：YAML 保留人民幣，Web 顯示以基準幣別為主，見「選股門檻以 threshold_currency 宣告並換算」。）
