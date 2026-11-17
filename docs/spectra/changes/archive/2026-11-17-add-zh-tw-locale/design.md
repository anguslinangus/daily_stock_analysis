## Context

- 前端語言型別 `UiLanguage = 'zh' | 'en'`（`apps/dsa-web/src/i18n/uiText.ts`），`UI_TEXT` 以 `Record<UiLanguage, Record<UiTextKey, string>>` 收錄文案；`en` 型別為 `Record<UiTextKey, string>`，缺 key 會編譯失敗。語言判定與持久化在 `apps/dsa-web/src/utils/uiLanguage.ts`（localStorage key `dsa.uiLanguage`，瀏覽器 `zh*` → `zh`，其餘 fallback `zh`）。
- 另有 `locales/featureText.ts`、`locales/screening.ts`、`locales/settingsHelp.ts`、`utils/systemConfigI18n.ts`、`utils/reportLanguage.ts` 各自以 `{ zh, en }` 結構存文案。
- 元件中約 61 處 `language === 'en' ? 英文 : 中文` 內嵌三元式；排除測試與註解後約 1,300 行含中文（實測於 2026-11-16，以 `grep` 統計 `pages/ components/ utils/ hooks/ stores/ api/ contexts/`）。
- 後端 `src/report_language.py` 的 `normalize_report_language` 把 `zh-tw` 視為 `zh`；全後端有 22 處 `== "zh"` 比較與多處 `in ("en", "ko")` 分支。韓文支援（commit 043c6037）改了 37 個檔案、新增 1,049 行，代表「新增一個完整獨立語言」的成本。
- 上游為 ZhuLinsen/daily_stock_analysis，使用者的 fork 需要能持續合併上游。

## Goals / Non-Goals

**Goals:**

- Web 介面新增 `zh-TW`，台灣使用者預設看到繁體與台灣用語。
- AI 報告與通知可輸出台灣繁體。
- 不改變 `zh` / `en` / `ko` 既有輸出。
- 讓之後合併上游時衝突集中在少數檔案。

**Non-Goals:**

- 不把 `zh-TW` 做成與 `ko` 同等的「獨立語言分支」（不複製一份所有 `== "zh"` 判斷）。
- 不翻譯後端日誌、CLI 輸出、`docs/` 文件、`strategies/*.yaml`。
- 不改桌面端（`apps/dsa-desktop`）殼層文字；桌面端載入的 Web 介面自然取得 `zh-TW`。
- 不處理 Bot 指令的回覆文字（釘釘 / 飛書使用者以中國大陸為主）。
- 不做 UI 改版；版面優化另開變更。
- 不轉換「原始輸入資料」：`analysis_history` 的 `context_snapshot`（報告頁「資料追溯 → 分析快照」顯示的原始 JSON）、已存的新聞原文。這些是送給模型的實際輸入，改寫會破壞追溯性（2026-11-16 驗收時使用者確認）。
- 不回溯轉換本變更前已存的紀錄（例如舊的「大盤覆盤」紀錄）；新紀錄才套用轉換。
- 不處理「未依語言判斷、直接寫死」的中文（例如 `pages/ChatPage.tsx` 的範例問題、`components/settings/LLMChannelEditor.tsx`、`components/settings/llmProviderTemplates.ts`、`pages/PortfolioPage.tsx`、`utils/decisionAction.ts`、`api/error.ts`；排除測試與註解後約 1,000 行，2026-11-16 以 grep 統計）。這些在 `zh` 與 `en` 介面下本來就都顯示簡體，留給後續變更並與 UI 改版一起重寫。

## Decisions

### zh-TW 文案由簡體自動轉換加覆寫表產生

以 OpenCC `s2twp`（簡→台灣正體，含詞彙轉換）從 `zh` 產生 `zh-TW`，再套用人工覆寫表 `apps/dsa-web/src/i18n/zhTwOverrides.ts`（處理金融用語：止损→停損、止盈→停利、市盈率→本益比、市净率→股價淨值比、筹码→籌碼、做多→作多、空仓→空手 等）。轉換在開發時由腳本執行並把結果寫入生成檔，執行期不載入 OpenCC。

替代方案：(a) 手寫整份繁體文案——約 2,000 個 key，上游每次新增 key 都要人工補，否決。(b) 執行期用 `opencc-js` 即時轉換——增加約 1 MB 前端 bundle 且每次渲染轉換，否決。

### 內嵌三元式改走 `pickText` helper

新增 `pickText(language, { zh, en })`：`en` 回傳 `en`，`zh` 回傳 `zh`，`zh-TW` 從生成的查表 `zhTwInline.generated.ts`（key 為簡體原文、value 為繁體）取值，查不到時回傳 OpenCC 未轉換的原文並在開發模式 `console.warn`。生成腳本掃描原始碼中 `pickText(` 的 `zh` 字串字面值產生查表。元件的機械式改寫：`language === 'en' ? A : B` → `pickText(language, { en: A, zh: B })`。

替代方案：把 1,300 行內嵌文案全部抽成 `uiText` key——符合 AGENTS.md「文案走 i18n」但 diff 極大、與上游衝突嚴重，留待上游自行收斂；本變更採可機械回推的最小改寫。

### 後端 zh-TW 是 zh 的輸出變體，不是新語言分支

`normalize_report_language` 對 `zh-TW` 仍回傳 `zh`，所有決策邏輯、護欄、22 處 `== "zh"` 比較不動。新增 `get_report_script(language) -> Literal["hans", "hant-tw"]` 判斷輸出字體。只在三個點使用：

1. 提示詞語言指示（`src/analyzer.py` 中 `### 输出语言要求（最高优先级）` 區塊）：`hant-tw` 時改為要求台灣繁體與台灣金融用語。
2. 輸出邊界轉換：新增 `to_report_script(text, language)`，`hant-tw` 時以 OpenCC `s2twp` 加後端覆寫表轉換；套用於分析結果存入 `analysis_history` 前的文字欄位、Markdown 報告渲染結果、通知送出內容。
3. 解析：操作建議 / 趨勢等 canonical map 查表前，先把輸入以 OpenCC `t2s` 轉回簡體再查，因此 觀望 → 观望 → `watch`。

替代方案：比照 `ko` 新增獨立語言碼並修改所有分支——37 檔級別改動且與上游高度衝突，否決。

### 前後端共用同一份金融用語覆寫表內容

前端 `zhTwOverrides.ts` 與後端 `src/report_language_zh_tw.py` 的**金融用語**覆寫保持相同內容（前端另有介面用的一般台灣用語，例如 账号、代码、参数、当前、获取，只影響介面文字，後端報告不需要）；新增前端測試與後端測試各自斷言 10 組代表詞彙結果相同，避免兩邊漂移。

### 報告區標籤：介面為 zh-TW 且報告為 zh 時顯示繁體

報告區標籤原本依「報告語言」決定（`getReportText(normalizeReportLanguage(reportLanguage))`），後端會把 `zh-TW` 正規化為 `zh`，因此只靠報告語言無法得知要顯示繁體。新增 `resolveReportTextLanguage(uiLanguage, reportLanguage)`：報告語言為 `en`/`ko` 時回傳報告語言；為 `zh` 且介面為 `zh-TW` 時回傳 `zh-TW`；其餘回傳 `zh`。報告區所有取標籤處改用此函式；`MarketStructureCard`、`AnalysisContextSummary`、`ReportDiagnostics` 這類自帶 `TEXT.zh`/`TEXT.en` 物件的元件，其 `zh` 物件由產生腳本產生 `zh-TW` 版本。

替代方案：讓後端在 API 回傳 `zh-TW` 作為報告語言——需要改 API 契約與歷史資料，且舊報告仍是 `zh`，否決。

## Implementation Contract

**Behavior**

- 台灣瀏覽器首次開啟 Web 介面看到繁體台灣用語；語言切換器有「简体 / 繁體 / EN」三項。
- `REPORT_LANGUAGE=zh-TW`（或 Web 設定頁選「台灣繁體中文」）後，新產生的個股報告、大盤復盤、通知內容皆為繁體；舊歷史紀錄不回溯轉換。

**Interface / data shape**

- 前端：`type UiLanguage = 'zh' | 'zh-TW' | 'en'`；`UI_TEXT['zh-TW']` 型別 `Record<UiTextKey, string>`；`pickText(language: UiLanguage, texts: { zh: string; en: string }): string`。
- 前端腳本：`apps/dsa-web/scripts/generate-zh-tw.mjs`，指令 `npm run i18n:zh-tw`，產生 `src/i18n/uiText.zhTW.generated.ts`、各 locales 的 `*.zhTW.generated.ts`、`src/i18n/zhTwInline.generated.ts`。生成檔標頭註明「自動產生，勿手改」。
- 後端：`normalize_report_language("zh-TW") == "zh"`；`get_report_script("zh-TW") == "hant-tw"`，其餘語言回傳 `"hans"`；`to_report_script(text: str, language: str) -> str`。
- 設定：`REPORT_LANGUAGE` 選項新增 `{"label": "Traditional Chinese (Taiwan)", "value": "zh-TW"}`。

**Failure modes**

- 後端 OpenCC 套件匯入失敗：`to_report_script` 記錄一次 warning 並回傳原文（報告仍可產生，為簡體）。
- 前端 `pickText` 查表缺字：回傳簡體原文；`npm run test` 中的完整性測試會因缺字失敗。

**Acceptance criteria**

- `npx vitest run src/i18n` 通過，含：`zh-TW` key 完整性、覆寫詞彙、瀏覽器語系對照表（spec 中的 Example 表格逐列）。
- `python -m pytest tests/test_report_language_zh_tw.py` 通過，含：別名正規化、`t2s` 解析、輸出邊界轉換、`zh/en/ko` 輸出不變。
- `npm run lint && npm run build` 通過。
- 手動：`REPORT_LANGUAGE=zh-TW` 分析 PLTR，報告頁與 `reports/report_YYYYMMDD.md` 皆無簡體字（以 `t2s` 後與原文比對差異字元檢查）。

**Scope**

- In：Web 介面文字、AI 報告文字欄位、Markdown 報告、通知內容、設定選項、`.env.example` 與 `docs/full-guide.md` 說明、CHANGELOG。
- Out：見 Non-Goals。

## Risks / Trade-offs

- [OpenCC 詞彙轉換誤判，例如專有名詞被轉錯] → 覆寫表修正；Quinn 驗收時檢查主要頁面。
- [`pickText` 機械改寫遺漏某些三元式] → 生成腳本同時輸出「仍含 `language === 'en' ?` 且第二分支含中文」的清單，任務完成條件為清單為空。
- [合併上游時 `uiText.ts` 新增 key 未重新生成] → 完整性測試失敗提醒；README 不改，於 `docs/full-guide.md` 記錄 `npm run i18n:zh-tw`。
- [LLM 偶爾仍輸出簡體] → 輸出邊界轉換會一併修正，因為 `s2twp` 對已是繁體的文字不變。
