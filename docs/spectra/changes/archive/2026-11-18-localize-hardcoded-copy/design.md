## Context

Web 介面支援 `zh`、`zh-TW`、`en`。`zh-TW` 由 `apps/dsa-web/scripts/generate-zh-tw.mjs`（`npm run i18n:zh-tw`）從 zh 來源經 OpenCC `s2twp` 加上 `apps/dsa-web/src/i18n/zhTwOverrides.ts` 產生；行內文案用 `pickText(language, { zh, en })`，腳本掃描其 `zh` 字面值寫入 `zhTwInline.generated.ts`。`-- --check` 只抓「以語言條件三元式寫死中文」與 `toLegacyUiLanguage()` 呼叫，目前結果為 0。沒有語言分支、直接寫死簡體的字面值完全不在任何檢查範圍內。

既有治理測試範例：`apps/dsa-web/tests/ui_governance.test.ts` 用「已知遺留清單必須與實際結果完全一致」的作法逐批收斂（night-desk 系列 change）。本 change 沿用同一模式。

後端目前沒有收到介面語言：前端不送 `Accept-Language` 或任何語言欄位；後端只有報告語言設定（`src/report_language.py`，支援 `zh`/`en`/`ko`，`zh-TW` 視為 `zh` 的輸出變體）。後端回傳的顯示文字多半附有穩定 id（策略 `id`、選股策略 id、狀態值、欄位 key 與選項 value、歷史紀錄代碼 `MARKET`），只有設定檢查訊息是帶變數的自由文字。

### 實測盤點

量測方式：以 `apps/dsa-web/node_modules/typescript` 解析 `apps/dsa-web/src` 下所有 `.ts`/`.tsx`（排除 `__tests__/`、`*.test.*`、`*.generated.ts`、`.d.ts`、以及 9 個 i18n 來源檔），計算含 `[㐀-鿿豈-﫿]` 的 JSX 文字節點與字串／模板字面值節點；`pickText` 的 `zh` 值、`console.*` 引數、正規表示式字面值另計且不算違規。量測日期 2026-11-18，結果為實測值。

總計：36 個檔案、760 個違規節點（JSX 文字 105、字面值 655）；另有 `pickText` zh 值 17、`console` 2、正規表示式 11（皆允許）。

下表「分類」是閱讀程式後的判斷（顯示文字／比對用／內部哨兵值），實作時以治理測試的實際輸出為準。

| 檔案 | 節點數（JSX / 字面值） | 分類 | 處理 task 編號 |
| ---- | ---------------------- | ---- | --------- |
| components/settings/LLMChannelEditor.tsx | 154（24 / 130） | 顯示 | 2.1 |
| pages/PortfolioPage.tsx | 126（43 / 83） | 顯示 | 3.3 |
| utils/decisionAction.ts | 90（0 / 90） | 比對（後端 operation_advice 關鍵字） | 1.1 |
| pages/ChatPage.tsx | 58（6 / 52） | 顯示（含快捷問題的股票名） | 3.1 |
| api/error.ts | 45（0 / 45） | 顯示（錯誤標題與說明） | 4.3 |
| components/settings/llmProviderTemplates.ts | 41（0 / 41） | 顯示 | 2.2 |
| components/alerts/AlertRuleForm.tsx | 34（0 / 34） | 顯示（與 featureText 既有 ALERT_*_LABELS 重複） | 4.1 |
| components/alerts/AlertNotificationHistory.tsx | 26（11 / 15） | 顯示 | 4.1 |
| components/alerts/AlertTriggerHistory.tsx | 26（16 / 10） | 顯示 | 4.1 |
| utils/portfolioFormat.ts | 25（0 / 25） | 顯示 | 3.3 |
| pages/AlertsPage.tsx | 17（5 / 12） | 顯示 | 4.1 |
| hooks/useSystemConfig.ts | 13（0 / 13） | 顯示 | 2.2 |
| pages/StockScreeningPage.tsx | 12（0 / 12） | 10 比對（進度訊息對照表 SCREEN_TASK_PROGRESS_KEYS）＋2 顯示（亿／万） | 1.1、4.2 |
| components/StockAutocomplete/SuggestionsList.tsx | 11（0 / 11） | 顯示 | 4.2 |
| types/analysis.ts | 10（0 / 10） | 5 型別聯集（後端情緒值）＋5 依分數產生的情緒標籤 | 1.1、5.1 |
| stores/agentChatStore.ts | 8（0 / 8） | 顯示 | 3.1 |
| hooks/useRunFlowSnapshot.ts | 7（0 / 7） | 內部哨兵（邊標籤） | 5.1 |
| api/systemConfig.ts | 6（0 / 6） | 顯示（含通知測試標題與內容） | 2.2 |
| components/report/MarketReviewReportView.tsx | 6（0 / 6） | 4 比對（通用標題）＋2 顯示（复盘正文、复盘概览） | 1.1、5.1 |
| components/report/ReportOverview.tsx | 5（0 / 5） | 比對（板塊類型關鍵字） | 1.1 |
| stores/stockPoolStore.ts | 5（0 / 5） | 顯示 | 4.2 |
| utils/format.ts | 5（0 / 5） | 顯示（報告類型） | 4.2 |
| hooks/useWatchlist.ts | 4（0 / 4） | 顯示 | 4.2 |
| utils/chatExport.ts | 4（0 / 4） | 顯示（匯出檔內容） | 3.1 |
| api/agent.ts | 3（0 / 3） | 顯示 | 3.1 |
| api/analysis.ts | 3（0 / 3） | 顯示 | 4.2 |
| components/StockAutocomplete/StockAutocomplete.tsx | 2（0 / 2） | 顯示 | 4.2 |
| components/run-flow/RunFlowGraph.tsx | 2（0 / 2） | 內部哨兵 | 5.1 |
| components/run-flow/topologyViewModel.ts | 2（0 / 2） | 內部哨兵 | 5.1 |
| components/settings/SettingsPanelErrorBoundary.tsx | 2（0 / 2） | 顯示 | 2.2 |
| contexts/AuthContext.tsx | 2（0 / 2） | 顯示 | 2.2 |
| utils/validation.ts | 2（0 / 2） | 顯示 | 4.2 |
| api/screening.ts | 1（0 / 1） | 顯示 | 4.2 |
| api/stocks.ts | 1（0 / 1） | 顯示 | 4.2 |
| utils/chatFollowUp.ts | 1（0 / 1） | 顯示（填入輸入框的追問句） | 3.1 |
| utils/constants.ts | 1（0 / 1） | 顯示（建置時間未提供） | 4.2 |

分類小計（實測節點數依上表加總）：顯示 630、比對 119、內部哨兵 11。

zh-TW 生成檔（9 個 `*.generated.ts`）中的問題詞實測次數：型別 18、訪問 18、隻 20、計劃 3、工作臺 2、身份憑證 1、告警 33（其中 `runFlow.severity.warning`、`runFlow.events.filter.problems` 合法）、渠道 34、程序 24、默認 1、加載 1、數據 1、配置 180（含合法的資產配置等用法，不列禁用詞）。

後端顯示文字實測：

- `src/services/system_config_service.py`：`get_setup_status` 的 5 個檢查 builder 共 23 個 `self._setup_check(` 呼叫，`title`、`message`、`next_step` 全為簡體，部分訊息內插模型名、數量、路徑。
- `src/core/config_registry.py`：192 個欄位；文件連結標籤含漢字 166 處（33 種不同文字）；選項標籤含漢字 7 個，分屬 `AGENT_CONTEXT_COMPRESSION_PROFILE`（前端已有對照）、`FEISHU_DOMAIN`、`FEISHU_RECEIVE_ID_TYPE`（前端無對照）；欄位說明含漢字 4 處（en 介面讀 `settingsHelp` 摘要，非 en 讀前端對照表）。
- `/api/v1/agent/skills`：`SkillInfo(id=skill.name, name=skill.display_name, description=skill.description)`，來源 `strategies/*.yaml` 15 個；`src/report_language.py` 已有這 15 個 id 的 zh/en/ko 名稱對照。
- 選股內建策略：`src/services/screening/strategies/*.yaml` 10 個，`display_name`、`description` 為簡體。
- 大盤復盤：`src/core/market_review.py` 依報告語言寫入 `stock_name`/`operation_advice`/`trend_prediction`（zh 為 大盘复盘／查看复盘／大盘复盘），歷史代碼固定為 `MARKET`。
- 回測 `eval_status` 實際值：`completed`、`insufficient_data`、`unable`、`error`（`src/core/backtest_engine.py`）；前端 `BACKTEST_STATUS_LABELS` 缺 `unable`。
- 資料中心：`src/services/data_capability_service.py` 回傳狀態 `unconfigured` 與警告碼 `runtime_probe_not_performed`；`DataCenterPage` 的 `StatusLabel` 直接顯示原始 status，警告直接 join 顯示。
- 用量頁：`usage.promptTokens`／`usage.completionTokens` 的 zh 值寫成英文 `Prompt tokens`／`Completion tokens`。

## Goals / Non-Goals

**Goals:**

- `zh-TW` 與 `en` 介面不再出現前端寫死的簡體文字，涵蓋上表所有「顯示」類節點。
- 新增寫死中文字面值時 CI 失敗。
- zh-TW 生成結果符合台灣用語，以禁用詞測試鎖住。
- 後端回傳、且附穩定 id 的顯示文字，前端依 id 在地化；設定檢查訊息以新增欄位提供穩定代碼。
- `en` 介面看 `zh` 報告時報告區塊標籤為英文。

**Non-Goals:**

- 不翻譯模型產生的報告正文、問股回覆、新聞標題與摘要。
- 不讓後端依介面語言輸出文字（不新增 `Accept-Language` 處理、不改報告語言設定語意）。
- 不改 `zh` 介面既有的簡體文案內容（只搬位置；`usage.promptTokens` 等 zh 值寫成英文者例外，改為中文）。
- 不處理選股熱點「階段」（例如 初次异动）等後端自由文字分類詞、通知推播內容、CLI 與機器人輸出、桌面端 `apps/dsa-desktop/`。
- 不處理 `ko` 介面（介面不支援韓文）。

## Decisions

### 前端文字放在既有來源，zh 與 en 並寫

頁面與元件文案放進 `UI_TEXT`（`apps/dsa-web/src/i18n/uiText.ts`），key 以區域為前綴（`chat.*`、`portfolio.*`、`alerts.*`、`settings.llm.*`、`screening.*`、`errors.*`）；成組的列舉對照表放進 `apps/dsa-web/src/locales/featureText.ts` 並用既有的 `withZhTw` 包裝，讓生成腳本自動產生 zh-TW。一次性的短字串可用 `pickText`。不新增新的 locale 檔，避免改動生成腳本。

替代方案：每頁一個 locale 檔。否決，因為生成腳本要逐檔登記，且 `featureText` 已承擔此角色。

### 寫死中文治理採「遺留清單必須完全一致」

新增 `apps/dsa-web/tests/zh_literal_governance.test.ts`，匯出 `findHardcodedZhLiterals(files)`，回傳 `{ file, line, text }[]`。測試以「檔案 → 違規數」比對 `KNOWN_ZH_LITERAL_LEGACY`，要求完全相等：多出的列為「清單外新違規」，少掉的列為「已修好但仍在清單」，兩者都失敗並逐項列出。每個遷移 task 把自己負責的檔案從清單刪除；收斂 task 刪除清單本身，改為要求結果為空。

允許規則：9 個 i18n 來源檔、`*.generated.ts`、測試檔、`pickText` 的 `zh` 值、`console.*` 引數、正規表示式、以及前方帶有 `// zh-match: <說明>` 單行註解的陳述式（以 `ts.getLeadingCommentRanges` 判斷該字面值所屬的最近一個陳述式）。

替代方案：擴充 `generate-zh-tw.mjs -- --check`。否決，因為那個檢查的語意是「生成殘留」，而且不是 vitest 的一部分，night-desk 的治理模式都在 vitest。

### 比對用字串表就地標示，不搬進語系檔

`utils/decisionAction.ts` 的後端關鍵字、`ReportOverview.tsx` 的板塊類型、`MarketReviewReportView.tsx` 的通用標題集合、`StockScreeningPage.tsx` 的 `SCREEN_TASK_PROGRESS_KEYS`、`types/analysis.ts` 的 `SentimentLabel` 聯集，都是用來比對後端資料，不會原樣顯示；只加 `// zh-match:` 註解。若其中有值被直接顯示（例如進度訊息在 `zh` 介面原樣顯示），顯示端改為查 `screeningText`，比對表保留。

### 後端附 id 者由前端依 id 對照，找不到才顯示原文

策略名與說明、選股策略、大盤復盤列、回測狀態、資料中心狀態與警告、設定選項、文件連結標籤，一律在前端以 id 查表（`featureText` 新增 `AGENT_SKILL_LABELS`、`SCREENING_STRATEGY_LABELS`、`MARKET_REVIEW_ROW_LABELS`、`DATA_CENTER_STATUS_LABELS`、`DATA_CENTER_WARNING_LABELS`、`SETTINGS_DOC_LINK_LABELS` 等），查不到時顯示後端原文（自訂策略、未來新增的狀態值）。文件連結標籤沒有獨立 id，以後端標籤文字本身當 key（33 種，比對表加 `// zh-match:`）。

替代方案：前端送介面語言、後端依語言回傳。否決，因為要改所有相關 API、後端要維護第二套翻譯，而且違反「不改 API 契約」的限制；id 對照可完全在前端完成並保留後端原文作 fallback。

### 設定檢查以新增欄位提供訊息代碼

設定檢查訊息帶變數（模型名、數量、路徑），前端無法由 `key + status` 唯一還原。`SystemConfigService._setup_check` 新增參數 `message_code`、`message_params`、`next_step_code`，`SetupStatusCheck` schema 新增對應選填欄位（預設 `""`、`{}`、`None`），既有欄位值不變。代碼格式 `<check key>.<branch>`，例如 `stock_list.configured`、`stock_list.empty`、`llm_primary.detected`。前端 `UI_TEXT` 以 `settings.setupCheck.title.<key>`、`settings.setupCheck.message.<message_code>`、`settings.setupCheck.nextStep.<next_step_code>` 為 key，參數以 `{name}` 佔位。

### 報告標籤語言在 en 介面改跟隨介面

**Supersedes**: add-zh-tw-locale / 報告區標籤：介面為 zh-TW 且報告為 zh 時顯示繁體

`resolveReportTextLanguage(uiLanguage, reportLanguage)`：報告語言正規化為 `zh` 時回傳介面語言（`zh`→`zh`、`zh-TW`→`zh-TW`、`en`→`en`）；報告語言為 `en`、`ko` 時維持跟隨報告。理由：`en` 介面使用者讀不懂中文區塊標籤，而報告正文仍是中文屬預期（由報告語言設定決定）。`zh` 介面看 `en` 報告維持英文標籤，行為不變。

### 台灣用語以片語覆寫加禁用詞測試鎖住

在 `ZH_TW_PHRASE_OVERRIDES` 加入 spec 表列的片語（类型→類型、访问→存取、只→只、只股票→檔股票、计划→計畫、工作台→工作台、身份凭证→登入憑證、告警→警示、渠道→通道、默认→預設、加载→載入、数据→資料、程序→程式、未配置／已配置／配置检查／模型配置／保存配置 → 未設定／已設定／設定檢查／模型設定／儲存設定）；`runFlow.severity.warning`、`runFlow.events.filter.problems` 以 `ZH_TW_UI_TEXT_KEY_OVERRIDES` 保留 告警。禁用詞測試寫在既有 `apps/dsa-web/src/i18n/__tests__/zhTw.test.ts`，掃描所有 zh-TW 生成資料（`UI_TEXT['zh-TW']`、各 `*_ZH_TW` 匯出、`ZH_TW_INLINE_TEXT`），允許清單以 key 列出並附理由。「配置」不列禁用詞，因為 資產配置 等用法正確。這批覆寫都是介面一般用語，不是金融用語，依 add-zh-tw-locale 的「前後端共用同一份金融用語覆寫表內容」不需同步到後端 `src/report_language_zh_tw.py`；既有的前後端 10 組代表詞彙一致性測試不受影響。

## Implementation Contract

**行為**

- 介面為 `zh-TW` 時：設定 AI 模型區（渠道管理、快速添加渠道、保存 AI 配置、保存中...）、問股頁（上下文壓縮、載入對話中、思考過程・N 個工具呼叫、匯出此則訊息為 Markdown、加入自選、傳送到已設定的通知機器人／信箱、切換到對話／刪除對話、暫無歷史對話）、持股頁表單（新增帳戶、建立帳戶、手動輸入、買入、賣出、資金流水、公司行動、券商 CSV 匯入、上一頁／下一頁、placeholder、收盤價）、警示頁（警示規則、已觸發、失敗、表頭、空狀態）、選股頁（億／萬、Run ID、選股任務無法恢復）、登入頁皆為台灣繁體；`en` 介面同一批文字為英文；`zh` 介面文字與遷移前相同（`usage.promptTokens`、`usage.completionTokens` 除外）。
- 後端回傳附 id 的顯示文字，依介面語言顯示；查不到 id 時顯示後端原文。
- `en` 介面看 `zh` 報告，報告區塊標籤為英文。

**介面與資料形狀**

- `findHardcodedZhLiterals(files: Array<{ path: string; content: string }>): Array<{ file: string; line: number; text: string }>`，`path` 為相對 `apps/dsa-web/src` 的 POSIX 路徑。
- `KNOWN_ZH_LITERAL_LEGACY: Record<string, number>`（只在擴充到收斂之間存在）。
- 設定檢查每筆新增 `message_code: string`、`message_params: Record<string, string | number>`、`next_step_code: string | null`；`apps/dsa-web/src/types/systemConfig.ts` 對應型別新增 `messageCode?`、`messageParams?`、`nextStepCode?`（前端 API 層既有 camelCase 轉換）。
- `ParsedApiError` 不改形狀；`ApiErrorAlert` 與 `formatParsedApiError` 依 `category`（與 `code`）查 `UI_TEXT` 的 `errors.<category>.title`／`errors.<category>.message`，查不到時用既有 `title`／`message`。

**失敗模式**

- 前端查不到 id 或代碼：顯示後端原文，不顯示 key、不拋錯。
- zh-TW 生成缺值：沿用既有 `pickText` 開發模式警告與完整性測試。
- 後端新增檢查分支但忘記給代碼：`tests/test_system_config_service.py` 新增的測試要求每筆 `message_code` 非空且在 `get_setup_status` 各情境中互不重複於不同分支。

**驗收**

- `cd apps/dsa-web && npx vitest run tests/zh_literal_governance.test.ts src/i18n/__tests__/zhTw.test.ts` 通過。
- `cd apps/dsa-web && npm run i18n:zh-tw -- --check && npm run lint && npm run build && npm test` 全過。
- `python -m pytest tests/test_system_config_service.py tests/test_system_config_api.py -q` 通過；`./scripts/ci_gate.sh` 通過。
- 手動：以 `zh-TW`、`en` 各開一次 設定、問股、持股、警示、選股、登入、資料中心、回測、用量、首頁（含大盤復盤列），畫面無簡體字（截圖放 PR 描述，不入庫）。

**範圍邊界**

- 範圍內：`apps/dsa-web/src` 的顯示文字、`zhTwOverrides.ts`、治理與 zh-TW 測試、設定檢查 API 的新增欄位、`docs/CHANGELOG.md`、`docs/web-design-system.md` 的文案規則段落。
- 範圍外：見 Non-Goals；不改 `generate-zh-tw.mjs`；不改 `/api/v1/agent/skills`、選股、資料中心、回測、設定 schema 的既有欄位。

### 執行流程邊標籤分類（修正輪）

`run_flow.py` 寫入的邊標籤是固定的中文詞（调用、降级、重试、生成、保存、通知、提交、调度、输入），前端以 `// zh-match:` 表對應到穩定邊 id 再查 `runFlow.edgeLabel.*`；前端自行產生的邊直接使用 id。lane 與節點有穩定 id／kind 者依 id 在地化，沒有的保留後端文字（列入 Open Questions）。

### ParsedApiError 顯示規則（修正輪）

`ParsedApiError` 的 `title`／`message` 一律保存 zh（`Error.message` 不變），任何顯示位置都必須經 `localizeParsedApiError(parsed, language)`；只有欄位值仍等於該 key 的 zh 預設文案時才替換，呼叫端或後端提供的文字原樣保留。`tests/parsed_error_governance.test.ts` 以 grep 方式禁止元件直接顯示未在地化的欄位。

## Open Questions

- `src/services/run_diagnostics.py` 產生的原始資料分頁診斷文字在 en 介面仍為中文（需後端提供代碼）。
- 沒有穩定 id 的 run-flow 節點標題與事件訊息仍顯示後端文字。
- 設定檢查 `llm_primary.detected` 的 `source_label` 參數僅為舊客戶端保留；新前端依 `source` 自行在地化。

## Risks / Trade-offs

- [風險] 片語覆寫「告警→警示」「渠道→通道」「程序→程式」是全域替換，可能改到不該改的句子 → 緩解：禁用詞測試的允許清單以 key 列出例外；遷移 task 完成後人工檢視 `uiText.zhTW.generated.ts` 的 diff。
- [風險] `只→只` 保護會讓量詞「只」也不轉 → 緩解：股票量詞改用 `只股票→檔股票`；其他量詞用法（例如 一只）在本 app 未出現，若出現由禁用詞以外的人工檢視處理。
- [取捨] 文件連結標籤以文字當 key，後端改字就會回退成簡體原文 → 可接受，回退仍可讀；後續若後端提供 doc id 可再換。
- [風險] 遷移大量文字可能改到 `zh` 介面原文 → 緩解：遷移只搬字串不改字，既有元件測試以 zh 文字斷言者必須維持通過。
- [取捨] `en` 介面看 `zh` 報告時標籤英文、正文中文，畫面混語 → 可接受，正文語言由報告語言設定決定。
