## Context

使用者要求「不要有 AI emoji 跟風格，用我們網站風格打造我們自己的元件」，附三張截圖：作戰計畫檢查清單的 `❌／✅／⚠️ 檢查項N`、報告分頁兩張帶彩色圖示方塊的「操作建議／趨勢預測」卡片、完整報告 Markdown 的 emoji 標題。盤點（HEAD 55cb36ec，函式名稱為準；計數以 `rg` 與 Node `\p{Extended_Pictographic}` 掃描實測）：

| 來源 | 位置 | 數量 | 會出現在 |
| --- | --- | --- | --- |
| 前端直接印出 LLM 清單原文 | `ReportPlanPanel` 的清單區塊 | 1 處 | 作戰計畫分頁（截圖 1） |
| 圖示方塊卡片 | `ReportOverview` 的操作建議、趨勢預測 | 2 個 | 報告分頁（截圖 2） |
| 圖示方塊錯誤狀態 | `ReportMarkdownDrawer`、`ReportMarkdownPanel`、`MarketReviewReportView` 的載入失敗 | 3 個 | 完整報告／大盤復盤載入失敗 |
| 網頁報告 Markdown 產生器 | `HistoryService._generate_single_stock_markdown`（含 `get_bias_status_emoji`、籌碼健康、訊號圓點） | 37 行 | 完整報告、分享圖（截圖 3 的標題與 🟠） |
| LLM 自由文字 | `src/analyzer.py` 四份決策儀表盤提示詞要求「用 ✅⚠️❌ 明確顯示」「風險點要醒目標出」 | 4 份提示詞 | 截圖 3 的 ⚠️／✅ 日期條目、問股回答 |
| 前端字元當圖示 | `LLMChannelEditor` 的 `▶` 展開與 `✕` 刪除、`uiText` 的 `settings.llm.expand`（zh、en） | 4 處 | 設定 → AI 通道 |
| 後端說明文字前綴 | `src/services/empty_news.py` 的 `⚠️` 新聞缺失說明 | 6 句（zh／en／ko 各 2） | 首頁報告的新聞缺失說明 |
| 推播專用 | `src/notification.py`（106 行）、`templates/*.j2`（53 行） | — | Telegram／企業微信等推播，網頁不經過 |
| 儲存的大盤復盤 Markdown | `src/market_analyzer.py` 產出後存入資料庫 | 3 行來源 | 大盤復盤報告 |

已有可沿用的基礎：右欄 `EntryChecklistPanel` 已把 ✅⚠️❌ 轉成「通過／待查／不符」文字（但用的是漲跌色）、`RiskCatalystPanel` 與大盤復盤標題已用 `stripLeadingEmoji`。`docs/web-design-system.md` 與 `ui_governance.test.ts` 目前沒有任何 emoji 或圖示方塊規則。

瀏覽器盤點：本次以程式碼與資料流定位（每個截圖元素都對到唯一的渲染位置）；子代理環境連不到 127.0.0.1:8001（`curl` 回 000），前後截圖由任務 4.2 的 Uma／Quinn 補上。

## 設計依據

技能之間衝突時：可用性與資料可信度 > 專案既有 token 與元件（`docs/web-design-system.md`）> skill 美學偏好。

| 規則（原文） | 出處 | 用在 |
| --- | --- | --- |
| 「Unicode glyphs or emoji standing in for an icon system. Icons are drawn, from a real library or authored SVG, in one consistent stroke and weight.」 | impeccable `reference/craft-floor.md` 禁止清單 | 狀態不用 emoji 也不用 ✓✗ 字元；`StatusMark` 以 CSS 畫形狀；`▶`／`✕` 換成 lucide 圖示 |
| 「Gradients, glass, generic icon tiles … are the gap wearing chrome」 | impeccable `reference/new-work.md` | 移除 5 個圖示方塊；守門測試禁止圖示方塊 |
| 「KPIs are type, not tiles. No screen puts an icon in a coloured circle on a KPI」；「Nothing else. No icon in a coloured circle (0 of 23), no sparkline (0 of 23), no tinted tile.」；「Label above the value … labels grey … sentence case」 | design-taste-frontend `references/app-screens.md` 原則 2 與 KPI 規則 | 判讀格：灰色句首大寫標籤在上、值在下，無圖示、無底色 |
| 「Colour goes on data, not chrome.」 | app-screens.md 原則 1 | 只有操作建議的動作字上狀態色；趨勢預測、標籤保持中性 |
| 「The sign lives in the text, not in the colour」 | app-screens.md §7.5 | 「看空」用文字表達方向，不額外上漲跌色 |
| 「use the pale pair or a 6px dot with an ink label instead」；「One status mark per row.」；「A chip is never squeezed … `flex: none; white-space: nowrap`」 | app-screens.md §7.6 Status pills | 6px 形狀＋文字標籤；每列一個記號；記號不換行不壓縮 |
| 「No emoji, no gradient blobs, no decorative shapes」；「No tiny uppercase letter-spaced labels.」；「No icon-topped feature cards」 | design-taste-frontend `SKILL.md` House rules | 移除 Markdown emoji；判讀格標籤改 12px 句首大寫、去字距 |
| 「Exactly three feature cards in a row, each with an icon above」為結構性 tell；「Name the tell. Forbid it. Prescribe nothing.」 | ai-design-tells | 守門測試只禁止 tell（emoji、圖示方塊），不規定新配色 |
| `Badge` 沒有底色、狀態色文字＋邊框；狀態色與漲跌色分開；圓角只用 `var(--radius)`／`2px`／`full`／`0` | `docs/web-design-system.md` §4、§6；web-visual-theme「Market direction and status colors are separate tokens」 | `StatusMark` 不加底色方塊；檢查清單由漲跌色改狀態色；形狀用 0 圓角 |
| 空、失敗狀態一律用 `EmptyState`（靠左、無圖示） | `docs/web-design-system.md` §6 | 三個載入失敗狀態 |

自檢（ai-design-tells）：方向一句話——「夜盤交易台：狀態是一個小幾何記號加一個字，顏色只落在資料上」。最接近的 tell 是「彩色圖示方塊卡片」，改為純標籤＋值。可辨識元素：三種形狀（實心方、空心方、菱形）在灰階下仍可分辨。

## Goals / Non-Goals

**Goals:**

- 網頁報告（報告、作戰計畫、右欄、完整報告、大盤復盤、分享圖）與問股回答不再顯示任何 emoji 或圖示方塊。
- 新增可重用的 `StatusMark`，並讓狀態只用狀態 token。
- 歷史報告也乾淨：模板部分靠即時重建，LLM 文字部分靠渲染層清理。
- 守門測試防止 emoji 字元與圖示方塊回到前端原始碼。

**Non-Goals:**

- 推播通知（`src/notification.py`、`templates/*.j2`、`report_renderer.py`）：不同媒介，純文字訊息裡 emoji 是唯一的視覺層級，維持原樣。
- 不改 `src/market_analyzer.py` 與已儲存的大盤復盤 Markdown（與推播共用來源），只在網頁渲染層清理。
- 不回寫資料庫中的 LLM 原文；「複製 Markdown」「下載」仍給原文。
- 不改 `RiskCatalystPanel` 的 −／+ 記號、不改相關板塊的 `label-uppercase`（另案）。
- 不改英文提示詞「Check N:」前綴的解析（`parseChecklistItem` 只剝中文前綴，屬既有行為）。

## Decisions

### 狀態記號用 CSS 幾何形狀加文字

`StatusMark` 三種形狀：通過＝實心 6×6 方塊、待查＝1px 空心方塊、不符＝實心方塊旋轉 45°（菱形）；面板中附 12px 文字標籤。形狀而非單純色點，是為了色覺差異者在 Markdown（只有形狀、無標籤）裡仍能分辨。替代方案：(a) lucide `Check`／`X`／`AlertTriangle` 圖示——三種不同輪廓會變成新的裝飾，且 11–13px 列中與數字搶位；(b) 沿用 `Badge` 外框標籤——右欄窄、6 列外框太重，且違反「一列一個記號」的輕量要求；(c) 純文字標籤——面板可行，但 Markdown 中「⚠️【日期】風險」需要不增加字的記號。採 CSS 形狀。

### 檢查清單改用狀態色

現行規格把通過／不符畫成 `--market-up`／`--market-down`，與 web-visual-theme「漲跌色與狀態色分開」矛盾，且在綠漲紅跌之外的使用者語境下會被讀成漲跌。改為 `--success`／`--warning`／`--destructive`。

### 判讀格取代圖示卡片

一個面板、兩格 `<dl>`，標籤在上、值在下；操作建議的值取動作字（`actionLabel`），用 `getDecisionActionTone` 上色，完整建議句另起一行次要色。不加左側色條（避免和選取線語彙混淆，`--primary` 線只代表選取），不加 hover（不可點）。

### 來源修正與渲染清理分工

網頁單股 Markdown 是每次請求從 `raw_result` 即時重建，所以修 `_generate_single_stock_markdown` 就同時修好所有歷史報告的模板部分；LLM 原文與已儲存的大盤復盤 Markdown 才需要渲染層清理。替代方案「只做渲染層清理」可行但會讓產生器繼續輸出錯誤內容並影響分享圖；「只修來源」無法處理歷史 LLM 文字。兩者都做。

### 清理外掛只對應意義明確的 emoji

✅✔️☑️／❌✖️／⚠️⚠🚨❗ 對應到記號；🟢🟡🟠🔴⚪ 在 `market_analyzer` 中代表漲跌（且依中國慣例紅漲）、在報告中代表訊號等級，意義不一，一律移除；其他裝飾 emoji 移除。外掛自己遞迴走訪 mdast，不新增 `unist-util-visit` 依賴；記號節點以 `data.hName = 'span'` 與 `data-status-mark` 屬性輸出，`ReportMarkdownBody` 與 `ChatPage` 的 `components.span` 見到該屬性就渲染 `StatusMark`。字元集為 `\p{Extended_Pictographic}` 加 Dingbats U+2700–U+27BF，排除 ©（U+00A9）、®（U+00AE）、™（U+2122）與箭頭區 U+2190–U+21FF，以免誤刪一般文字符號。

### 提示詞保留檢查清單前綴

`✅/⚠️/❌` 前綴是資料契約（`parseChecklistItem`、推播 `report_renderer` 的 `startswith("❌")`）。改成文字前綴會破壞推播並讓歷史資料有兩種格式。只在提示詞加「其他自由文字欄位用文字表達重要性，不用 emoji 或裝飾符號」，並把「醒目標出」改為「依重要性排序」。

### 守門以跳脫字元區分比對碼與顯示碼

比對後端／LLM 文字所需的 emoji 一律以 `\u{2705}` 形式寫在 `utils/reportMarks.ts`；守門只掃描字面字元，因此不需要例外清單。圖示方塊規則以「固定方形尺寸＋`items-center`＋`justify-center`＋無前綴的狀態／選取色半透明底」判定，`hover:`／`active:` 前綴屬互動回饋，不在此規則內。

## Implementation Contract

**行為**

- 作戰計畫分頁與右欄進場檢查：每列為「`StatusMark`（含標籤）＋去除 emoji 與檢查項前綴的文字」，標題通過數不變。
- 報告分頁：操作建議／趨勢預測為一個面板內的兩個判讀格，768px 以上左右並排、以下上下堆疊。
- 完整報告、大盤復盤、問股回答：渲染後不含任何 emoji；狀態 emoji 變成無標籤 `StatusMark`。
- 新聞缺失說明：`check` 記號＋去前綴文字。
- 三個載入失敗：`EmptyState`，標題為現有失敗訊息；完整報告面板與抽屜保留現有「關閉」按鈕作為動作，大盤復盤目前沒有按鈕，維持無動作。
- AI 通道設定：展開用 lucide `ChevronRight`（展開時旋轉 90°），刪除用 lucide `X`，按鈕名稱來自 uiText；`settings.llm.expand` 文案去掉 `▶`。
- 後端 `get_markdown_report`：輸出不含產生器自己寫的 emoji；推播輸出不變。

**介面**

- `apps/dsa-web/src/components/common/StatusMark.tsx`：`type StatusMarkState = 'pass' | 'check' | 'fail' | 'none'`；`StatusMark({ state, showLabel?, className? })`；根元素 `data-status`；`flex-none whitespace-nowrap`；形狀 class：pass `h-1.5 w-1.5 bg-success`、check `h-1.5 w-1.5 border border-warning`、fail `h-1.5 w-1.5 rotate-45 bg-danger`；標籤 `text-xs font-medium` 加 `text-success`／`text-warning`／`text-danger`；none 為 `MISSING_FIGURE` 於 `text-muted-text`。由 `components/common/index.ts` 匯出。
- `apps/dsa-web/src/utils/reportMarks.ts`：`STATUS_EMOJI`（跳脫字元 → 狀態）、`EMOJI_PATTERN`（含排除規則）、`parseChecklistItem`、`stripLeadingEmoji`、`splitStatusEmoji(text): Array<string | { status: StatusMarkState }>`；`utils/reportDesk.ts` 改為從此模組重新匯出或改用其匯入，`ChecklistState` 的 `unknown` 對應 `none`。
- `apps/dsa-web/src/utils/remarkReportMarks.ts`：`remarkReportMarks()` unified 外掛，略過 `code`／`inlineCode`。
- `EntryChecklistPanel.tsx` 匯出 `ChecklistRows({ items })` 供 `ReportPlanPanel` 共用。
- `index.css`：刪除 `.home-insight-card`、`.home-insight-icon`、`.home-insight-title`、`.home-insight-body` 及其 `.dark` 規則（census 要求）。
- `ui_governance.test.ts`：`findEmojiLiterals(files)`、`findIconTiles(files)`，各回傳 `檔案:行 文字`。

**失敗模式**

- 未知 emoji：一律移除，不留空白開頭。
- 清單項目沒有狀態前綴：`none` 記號（em dash）＋原文。
- LLM 未遵守新提示詞仍輸出 emoji：渲染層清理照常處理，無錯誤訊息。

**驗收**

- `cd apps/dsa-web`：`npx tsc -b --noEmit`、`npm run lint`、`npx vitest run tests/ui_governance.test.ts tests/theme-palette-tokens.test.ts tests/zh_literal_governance.test.ts src/i18n/__tests__/zhTw.test.ts`、`npm run i18n:zh-tw -- --check`、`npm run build`、`npm test` 全綠。
- 後端：`python -m pytest tests/test_analysis_history.py tests/test_history_share_image.py tests/test_report_language_zh_tw.py tests/test_signal_attribution_e2e.py tests/test_signal_attribution_real_paths.py` 通過，且推播相關既有測試不改斷言即通過。
- 瀏覽器：1440×900 與 390×844、夜盤與日盤，報告／作戰計畫／完整報告／大盤復盤／問股頁以 `evaluate_script` 計數 `\p{Extended_Pictographic}` 字元為 0、圖示方塊為 0；前後截圖存 `.claude/reviews/report-native-marks/<YYYYMMDD>/before|after/`（不入庫）。

**範圍**

- 範圍內：上述前端元件、`history_service` 單股 Markdown、四份提示詞、治理測試、`docs/web-design-system.md`、`docs/CHANGELOG.md`。
- 範圍外：推播、`templates/*.j2`、`market_analyzer.py`、`empty_news.py` 的字串（與推播共用，前端去前綴）、資料庫回寫、`RiskCatalystPanel` 記號、`label-uppercase`。

## Risks / Trade-offs

- [移除 🔴🟢 後大盤復盤少了一層視覺提示] → 數字本身帶正負號與漲跌色（既有 signed-figure 規則），訊號文字仍在。
- [`\p{Extended_Pictographic}` 誤殺一般符號] → 明確排除 ©®™ 與箭頭區，並以單元測試涵蓋「©、→、↑」保留。
- [提示詞改動影響 LLM 輸出品質] → 只加一條限制、保留結構範例；新增 `tests/test_analyzer_prompt_plain_text.py` 斷言四份提示詞仍含清單範例與新規則（目前 `tests/` 沒有任何提示詞內容測試，已以 `rg` 確認）。
- [後端測試中有 12 行斷言 emoji] → 任務 3.1 一併更新；推播測試不動以證明推播未受影響。

## Migration Plan

純展示層與產生器文字變更，無資料遷移。部署後歷史單股報告立即以新格式重建；回滾即還原程式碼，資料不受影響。

## Open Questions

無阻擋實作的問題。待使用者確認的取捨（不阻擋）：推播通知是否也要另開一案改成無 emoji 的純文字格式。

## Implementation Notes

- 額外收斂（使用者在套用時追加）：
  - `HomePage.tsx` 重複任務提示的關閉鈕由 `hover:bg-warning/15` 改為第 9 節中性回饋 `enabled:hover:bg-hover active:bg-pressed`（狀態色只落在資料上，互動回饋一律中性）。
  - `ReportOverview` 相關板塊的 `label-uppercase` 改為與判讀格一致的 12px `text-xs text-secondary-text` 句首大寫標籤；英文 `boardLinkage` 文案由 `BOARD LINKAGE` 改為 `Board linkage`（不再有 uppercase 轉換時避免全大寫）。原 Non-Goals「不改相關板塊的 `label-uppercase`」據此撤銷。
  - `parseChecklistItem` 同時剝掉英文提示詞的 `Check N:` 前綴（不分大小寫，`：`／`:` 皆可），與中文 `檢查項N：` 一致。原 Non-Goals「不改英文提示詞 Check N: 前綴的解析」據此撤銷；`reportMarks.test.ts` 有對應案例。
- 偏離與釐清：
  - 決定：reduce 用 danger（減碼顯示 `--destructive`；spec Scenario 與 tasks 2.3 已改）。判讀格配色照 Decisions 寫的「依既有 `getDecisionActionTone`」實作，該函式把 `reduce`／`sell` 對到 `danger`，所以 `action: 'reduce'` 的「減碼」顯示 `--destructive`，不是 spec Scenario「Reduce advice with a bearish trend」寫的 `--warning`；`--warning` 用於 watch／avoid／alert（測試以 觀望 驗證）。另外 `getDecisionActionTone` 的文字比對只認簡體關鍵字，只有繁體 `actionLabel` 且無 `action` 欄位時為中性 `--foreground`。是否要讓 reduce 改走 warning 屬既有語意，留待使用者決定，未改 helper。
  - `settings.llm.collapse` 的 `▼` 一併移除（與 `▶` 同屬字元當圖示；`▼` U+25BC 不在 Extended_Pictographic，守門不會攔，但違反同一條規則）。
  - `parseChecklistItem` 對開頭的非狀態 emoji（例 📌）也會移除，狀態為 `unknown`（`none` 記號），確保列內不留 emoji。
  - 失敗狀態的 `EmptyState` 動作沿用原本的 `home-surface-button` 關閉鈕（不換成 `Button`），維持最小 diff。
  - `REPORT_REMARK_PLUGINS`（`[remarkGfm, remarkReportMarks]`）放在 `utils/remarkReportMarks.ts`，`MarkdownSpan` 由 `ReportMarkdownBody.tsx` 匯出給 `ChatPage` 共用，避免在元件檔匯出非元件常數（react-refresh 規則）。
  - 任務 0.1 的「改動前」截圖以 HEAD 的 scratch worktree＋mock API 拍攝，與程式改動並行進行（不影響基準，因為 worktree 固定在 HEAD）。
  - 3.1：產生器插入的共用新聞缺失說明（`empty_news_disclosure()`，開頭 `⚠️ `）在 `history_service.py` 以區域 helper `_strip_leading_pictographs` 去掉前綴；`empty_news.py`、API 的 `empty_news_disclosure` 欄位與推播仍保留原文。僅被此產生器使用的 `HistoryService._get_signal_level` 已刪除。zh 記錄的訊號列為 `减仓 | 看空`，zh-TW 記錄經 `to_report_script` 為 `減碼 | 看空`。
  - 3.1：新增 `tests/test_notification_output_unchanged.py`，以改動前擷取的 SHA-256 鎖定 `NotificationService.generate_single_stock_report`、`generate_dashboard_report` 與 `report_renderer.render("markdown")`（`templates/report_markdown.j2`）三條推播輸出逐位元組不變，並斷言 🟠 仍在減倉訊號前。
  - 3.2：`src/agent/executor.py` 的問股代理提示詞也有「风险点要醒目标出」，不在本案四份提示詞範圍內，未改（問股回答由前端清理外掛處理 emoji）。
  - 4.3 驗收發現大盤復盤的段落標題（`一、盤面總覽 📊` 這類，由 `MarketReviewReportView` 以純文字切段、不經 remark）仍帶尾端 emoji；新增 `reportMarks.ts` 的 `stripEmoji` 套在 `localizeSectionTitle`，並補 `reportMarks.test.ts`、`MarketReviewReportView.test.tsx` 案例。

### Review / verify 修正（第二輪）

- D2：🚨 ❗ 在一般 Markdown（標題、粗體、內文）屬裝飾，直接移除、不畫記號；只在檢查清單項目（`parseChecklistItem`）開頭時對到 `fail`。Example: Emoji mapping 表已改。
- D3：`src/agent/executor.py` 兩份問股代理提示詞與 `src/agent/agents/decision_agent.py` 的英文決策提示詞改用與 analyzer 相同的「依重要性排序」與「自由文字不加 emoji」規則；`tests/test_analyzer_prompt_plain_text.py` 新增 `AgentPromptPlainTextTestCase`。
- D4：刪除鈕可及名稱改為 `settings.llm.removeChannelNamed`（「刪除通道 <通道名>」）；`LLMChannelEditor.test.tsx` 以 `skipRemove()` 名稱比對函式排除刪除鈕，維持原本以通道名稱找列的寫法。
- M1／M2／L7：`EMOJI_PATTERN` 加入國旗（regional indicator 一或兩個）、tag 序列（🏴 子區旗）、鍵帽（留下數字）；排除當文字用的符號（箭頭區、①–➓、U+2794–U+27BF、⤴⤵、⬅⬆⬇、〰、〽、㊗、㊙、‼、⁉、ℹ、⌚、⌛、▪▫、▶◀），其後的 U+FE0F 移除；✓（U+2713）→ pass、✗（U+2717）→ fail（後端 `src/stock_analyzer.py` 的 MACD 訊號寫「✓ 多头排列」）。
- M3：無標籤的 `StatusMark` 畫面上只有形狀，另輸出 `sr-only` 狀態字（形狀仍 `aria-hidden`）；spec「Native status marks」已改。
- M5：大盤復盤載入失敗改為 `danger` `InlineAlert`（`role="alert"`，該畫面沒有可用動作）；完整報告面板與抽屜保留 `EmptyState`＋關閉鈕，外層加 `role="alert"`。spec 已改。
- L6：`parseChecklistItem` 容許前置 `- `／`**`（並去掉成對 `**`）。推播 `src/services/report_renderer.py` 的 `failed_checks` 仍只認行首 ❌／⚠️，未對齊：改動會讓 `- **❌…` 這類輸入的推播內容改變，不符合「推播輸出不變」；兩端在此情形下的差異記錄於此。
- L8：守門測試改為直接引用 `EMOJI_PATTERN`、掃描 `*.generated.ts` 與 `index.css`、檢查 `reportMarks.ts` 以外的 emoji 跳脫碼；圖示方塊偵測涵蓋跨行 `cn()`、`bg-<tone>/[0.12]`、`bg-[hsl(var(--success)/.1)]`、`place-items-center` 與任意尺寸，各附故意違規案例。新規則抓到 `components/common/Input.tsx` 密碼顯示鈕的 `bg-warning/15` 啟用態，改為中性 `border-input bg-hover text-foreground`（未觸及登入頁外觀）。
- L9：連結文字只剩 emoji 時，清理後以原字元作為連結的 `aria-label`。
