## Why

使用者是台灣投資人，但 Web 介面只有簡體中文與英文，AI 報告也只輸出簡體中文（`REPORT_LANGUAGE=zh-tw` 目前被當成 `zh` 處理）。簡體字與大陸用語（数据、默认、止损）會增加閱讀負擔，也讓報告不像給台灣使用者看的產品。

## What Changes

- Web 介面新增第三種語言 `zh-TW`（台灣繁體中文），保留既有 `zh`（簡體）與 `en`；瀏覽器語系為 `zh-TW` / `zh-HK` / `zh-Hant` 時預設選用 `zh-TW`，語言切換器可在三者之間切換。
- `zh-TW` 文案由簡體文案經 OpenCC `s2twp`（簡體→台灣正體並轉換台灣慣用詞）產生，再以人工覆寫表修正金融用語（例如止损→停損、市盈率→本益比）。
- 元件中以 `language === 'en' ? 英文 : 中文` 寫死的文案改走共用 helper，使 `zh-TW` 也能取得繁體版本。
- 後端 `REPORT_LANGUAGE` 新增 `zh-TW`：LLM 提示詞要求以台灣繁體與台灣金融用語輸出；系統產生的固定文字（模板、fallback、佔位值）在輸出邊界轉為台灣繁體；解析 LLM 回傳的操作建議、趨勢等欄位時同時接受繁體寫法。
- Web 設定頁的報告語言選項新增「台灣繁體中文」。

## Non-Goals (optional)

（見 design.md 的 Goals / Non-Goals）

## Capabilities

### New Capabilities

- `ui-localization`: Web 工作台介面語言的支援範圍、預設語言判定、切換與持久化、繁體文案來源規則。

### Modified Capabilities

- `ai-decision-report`: 報告輸出語言新增 `zh-TW`，規範提示詞語言指示、固定文字轉換與繁體欄位解析。

## Impact

- 前端：`apps/dsa-web/src/i18n/uiText.ts`、`apps/dsa-web/src/utils/uiLanguage.ts`、`apps/dsa-web/src/contexts/UiLanguageContext.tsx`、`apps/dsa-web/src/locales/`、`apps/dsa-web/src/utils/systemConfigI18n.ts`、`apps/dsa-web/src/utils/reportLanguage.ts`、語言切換元件，以及約 60 個含寫死中文的頁面與元件檔（實測：排除測試與註解後約 1,300 行含中文）。
- 後端：`src/report_language.py`、`src/analyzer.py`（語言指示段落）、`src/core/config_registry.py`（設定選項）、`src/notification.py` 與報告渲染輸出路徑。
- 依賴：前端 devDependency `opencc-js`（僅產生文案用）；後端新增 `opencc-python-reimplemented`（純 Python，Apache-2.0）。
- 文件：`.env.example`、`docs/full-guide.md`、`docs/CHANGELOG.md`。
- 既有 `zh` / `en` / `ko` 行為不變。
