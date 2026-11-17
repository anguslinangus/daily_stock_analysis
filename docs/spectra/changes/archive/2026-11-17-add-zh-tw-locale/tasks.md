## 1. 前端語言基礎（Supported interface languages / Initial language selection）

- [x] 1.1 （Supported interface languages、Initial language selection）`UiLanguage` 擴充為 `'zh' | 'zh-TW' | 'en'`，`normalizeUiLanguage` 接受 `zh-TW`，瀏覽器語系依 spec 對照表判定（`zh-TW`/`zh-HK`/`zh-MO`/`zh-Hant*`/裸 `zh` → `zh-TW`；`zh-CN`/`zh-SG`/`zh-Hans*` → `zh`；`en*` → `en`；其他 → `zh-TW`）。驗證：`apps/dsa-web/src/utils/__tests__/uiLanguage.test.ts` 逐列覆蓋 spec 的 Example 表格 7 列，`npx vitest run src/utils` 通過。
- [x] 1.2 （Supported interface languages）語言切換器 `UiLanguageToggle` 顯示 简体 / 繁體 / EN 三項並可切換，選擇寫入 localStorage `dsa.uiLanguage`。驗證：元件測試斷言三個選項存在且點擊「繁體」後 `localStorage.getItem('dsa.uiLanguage') === 'zh-TW'`。

## 2. 繁體文案產生（Traditional Chinese text source）

- [x] 2.1 （Traditional Chinese text source；設計：zh-TW 文案由簡體自動轉換加覆寫表產生）新增 devDependency `opencc-js` 與腳本 `apps/dsa-web/scripts/generate-zh-tw.mjs`（`npm run i18n:zh-tw`），以 `s2twp` 轉換 `uiText.ts` 的 `zh` 文案並套用 `src/i18n/zhTwOverrides.ts`，輸出 `src/i18n/uiText.zhTW.generated.ts`；`UI_TEXT['zh-TW']` 指向生成結果。驗證：執行腳本兩次輸出相同（冪等，`git diff --exit-code` 於第二次執行後無差異）；`npx tsc -b --noEmit` 通過。[after: 1.1]
- [x] 2.2 （Traditional Chinese text source）`zhTwOverrides.ts` 收錄金融用語覆寫（止损→停損、止盈→停利、市盈率→本益比、市净率→股價淨值比、筹码→籌碼、做多→作多、空仓→空手 等至少 10 組）。驗證：`src/i18n/__tests__/zhTw.test.ts` 斷言含止损的 key 在 `zh-TW` 中為停損，並斷言每個 `zh` key 都有 `zh-TW` 值，缺 key 時錯誤訊息列出 key 名稱。[after: 2.1]
- [x] 2.3 `locales/featureText.ts`、`locales/screening.ts`、`locales/settingsHelp.ts`、`utils/systemConfigI18n.ts`、`utils/reportLanguage.ts` 的 `zh` 結構同樣由腳本產生 `zh-TW` 版本並接上取用函式，切到繁體時這些區塊顯示繁體。驗證：各檔對應的既有測試加一個 `zh-TW` 案例並通過。[after: 2.1]

## 3. 內嵌文案遷移（No Simplified text leaks in zh-TW）

- [x] 3.1 （No Simplified text leaks in zh-TW）新增 `pickText(language, { zh, en })` 與生成查表 `src/i18n/zhTwInline.generated.ts`（腳本掃描 `pickText(` 的 `zh` 字面值）；腳本另輸出「仍含 `language === 'en' ?` 且分支含中文」的殘留清單。驗證：`pickText` 單元測試覆蓋三種語言與查表缺字回傳原文。[after: 2.1]
- [x] 3.2 遷移 `components/settings/`、`utils/systemConfigI18n.ts` 以外的 settings 相關內嵌三元式到 `pickText`。驗證：殘留清單中 settings 目錄為 0；NotificationTestPanel 在 `zh-TW` 顯示 企業微信 / 飛書 / 釘釘 / 郵件（元件測試）。[after: 3.1]
- [x] 3.3 （Report area labels follow Traditional Chinese interface；No Simplified text leaks in zh-TW）新增 `resolveReportTextLanguage(uiLanguage, reportLanguage)` 並讓報告區所有 `getReportText(...)` 取用處改用它；`components/report/` 內自帶 `TEXT.zh`/`TEXT.en` 的元件（`MarketStructureCard`、`AnalysisContextSummary`、`ReportDiagnostics`、`MarketReviewReportView`）由產生腳本產生 `zh-TW` 文字並在 zh-TW 介面使用；同時遷移 `components/report/`、`pages/HomePage.tsx`、`pages/ChatPage.tsx` 中的內嵌三元式。驗證：`resolveReportTextLanguage` 單元測試逐列覆蓋 spec Example 表 5 列；元件測試斷言 zh-TW 介面加 zh 報告時顯示 停損價位、籌碼；殘留清單中這些路徑為 0；`npx vitest run src/components/report src/pages` 通過。[after: 3.2]
- [x] 3.4 遷移其餘頁面與元件（portfolio、alerts、screening、backtest、data center、usage、api/error.ts 等）。驗證：殘留清單整體為 0；`npm run lint && npm run build` 通過。[after: 3.3]

## 4. 後端報告語言（Traditional Chinese (Taiwan) report language）

- [x] 4.1 （Traditional Chinese (Taiwan) report language；設計：後端 zh-TW 是 zh 的輸出變體，不是新語言分支）`src/report_language.py`：`zh-TW` 及別名 `zh_tw`/`zh-hant`/`zh_hant`/`tw` 經 `normalize_report_language` 仍回傳 `zh`；新增 `get_report_script` 回傳 `hant-tw`/`hans`；新增 `to_report_script(text, language)` 以 `opencc-python-reimplemented` `s2twp` 加 `src/report_language_zh_tw.py` 覆寫表轉換，套件匯入失敗時記錄一次 warning 並回傳原文。驗證：`tests/test_report_language_zh_tw.py` 覆蓋別名、script 判定、轉換、匯入失敗 fallback。
- [x] 4.2 canonical map 查表前先以 `t2s` 轉回簡體，使 觀望 → `watch`、繁體趨勢詞對應同一 key。驗證：同測試檔新增解析案例；`tests/test_report_language.py` 既有案例不變且通過。[after: 4.1]
- [x] 4.3 `src/analyzer.py` 的輸出語言指示在 `hant-tw` 時要求台灣繁體與台灣金融用語；`zh`/`en`/`ko` 指示文字不變。驗證：`tests/test_report_language_prompt_directives.py` 新增 `zh-TW` 案例並斷言既有語言 prompt 字串與變更前相同。[after: 4.1]
- [x] 4.4 （Traditional Chinese (Taiwan) report language）在輸出邊界套用 `to_report_script`：分析結果文字欄位存入 `analysis_history` 前、Markdown 報告渲染結果、通知送出內容、大盤復盤報告。驗證：測試以假 LLM 回應（含簡體 fallback 文字）跑 `zh-TW`，斷言儲存與渲染結果含 資金流資料不可用；`python -m pytest -m "not network" tests/test_report_language*.py` 通過。[after: 4.2]
- [x] 4.5 `src/core/config_registry.py` 的 `REPORT_LANGUAGE` 選項與說明加入 `zh-TW`；`requirements.txt` 加入 `opencc-python-reimplemented`；`.env.example` 註解列出 `zh-TW`。驗證：`tests/test_system_config_service.py` 通過；Web 設定頁報告語言下拉出現「台灣繁體中文」。[after: 4.1]

- [x] 4.6 （設計：前後端共用同一份金融用語覆寫表內容）前端 `apps/dsa-web/src/i18n/zhTwOverrides.ts` 與後端 `src/report_language_zh_tw.py` 的金融用語覆寫（止损、止盈、市盈率、市净率、筹码、做多、做空、空仓、仓位、加仓、减仓、换手率、主力资金、利好）對應結果一致，`仓位` 統一為 `部位`。驗證：後端 `tests/test_report_language_zh_tw.py` 與前端 `src/i18n/__tests__/zhTw.test.ts` 各自斷言同一組 14 個詞的轉換結果（兩份測試內的期望表內容相同）並通過；`npm run i18n:zh-tw` 重新產生後 `npx vitest run src/i18n` 通過。[after: 3.3]
- [x] 4.7 （Traditional Chinese (Taiwan) report language）Agent 決策提示（`src/agent/agents/decision_agent.py` 中要求輸出中文的語言指示）在報告 locale 為 `zh-TW` 時改為要求台灣繁體與台灣金融用語；`zh`/`en`/`ko` 指示文字不變。驗證：新增測試斷言 zh-TW 時提示含「台灣繁體中文」、zh/en/ko 提示字串與變更前相同；`.venv/bin/python -m pytest -q tests/test_report_language*.py` 通過。[after: 4.3]

## 5. 文件與整體驗證

- [x] 5.1 `docs/full-guide.md` 記錄 `REPORT_LANGUAGE=zh-TW` 與 `npm run i18n:zh-tw` 的用途與何時重跑；`docs/CHANGELOG.md` `[Unreleased]` 加一行 `- [新功能] ...`。驗證：內容審閱，指令與檔名與實作一致。[after: 4.5]
- [x] 5.2 端對端驗收：`REPORT_LANGUAGE=zh-TW`、介面 `zh-TW`，分析 PLTR 一次，由 evidence-collector 在 1440×900 與 390×844 檢查首頁、報告、設定、問股頁無簡體字殘留（以 `document.body.innerText` 經 `t2s` 前後差異檢查）。驗證：Quinn 報告判定 PASS。[after: 3.4, 4.4]

## 變更紀錄

- 2026-11-16：3.3 範圍擴大，納入報告區「依語言挑文字物件」與報告標籤跟隨繁體介面的規則（新增 Requirement: Report area labels follow Traditional Chinese interface）。未依語言判斷、直接寫死的中文列為本變更 Non-Goal（見 design.md）。
- 2026-11-16：新增 4.6（設計已決定前後端覆寫表一致，但原任務未涵蓋；實作時發現兩邊 `仓位` 結果不同）與 4.7（Agent 問股路徑的語言指示，4.3 僅涵蓋 `src/analyzer.py`）。
- 2026-11-16：5.2 首輪驗收 NEEDS_FIX（觀望、資料狀態標籤、報告語言選項、選股「價值」），修正後複驗通過；「分析快照」原始 JSON 保留簡體為設計決定（見 design.md Non-Goals），經使用者確認。
- 2026-11-16（verify 後）：3.4 描述中列出的 `api/error.ts` 依 design.md Non-Goals 屬「未依語言判斷、直接寫死」的中文，本變更未遷移；3.4 實際範圍為依語言判斷的文字。已勾選任務描述依流程保留原文。
- 2026-11-17（review 後）：修正兩條「單次請求語言被全域 `REPORT_LANGUAGE` 覆蓋」的路徑。(1) 推播：`NotificationService` 新增 `set_report_locale()` 與 `send()`/`send_with_results()` 的 `report_locale` 參數，解析順序為「明確參數 > 結果資料 > 本次執行 locale > 全域設定」；pipeline 建立 notifier 後綁定本次 locale，大盤復盤傳入自身 locale。(2) Agent：pipeline 把 `report_locale` 放入 Agent 初始情境，orchestrator 寫入 `ctx.meta`，DecisionAgent 只在情境沒有 locale 時才讀全域設定。`AnalysisResult.to_dict()` 仍只在 zh-TW 時寫入 `report_locale`，簡體紀錄的儲存內容不變。回歸測試在 `tests/test_report_language_zh_tw.py`（全域 zh-TW + 請求 zh 的推播與 Agent 提示、pipeline 綁定、大盤復盤傳遞）。
