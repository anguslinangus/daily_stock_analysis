## Context

上一案 report-native-marks（`docs/spectra/changes/archive/2026-11-19-report-native-marks/`）把網頁的 emoji 換成 `StatusMark`（實心方＝通過、空心方＝待查、菱形＝不符），並在 Non-Goals 寫明推播「純文字訊息裡 emoji 是唯一的視覺層級，維持原樣」，還用 `tests/test_notification_output_unchanged.py` 的 SHA-256 鎖住推播輸出。使用者否決這個取捨：「推播也拿掉，整個專案都要處理」。

盤點方法：對 HEAD 325d7235 的 `git ls-files` 逐行比對 `\p{Extended_Pictographic}` 加 Dingbats U+2700–U+27BF，排除與網頁 `EMOJI_PATTERN` 相同的文字符號（©®™、U+2190–U+21FF 箭頭、圈數字、U+2794–U+27BF、▪▫▶◀ 等）。實測 1886 行／141 檔；分區數字見 proposal.md。抽查重點：

- **資料契約（機器解析 emoji 的地方）**：`NotificationService` 的檢查清單篩選與 `report_renderer` 的 `failed_checks`（行首 ❌／⚠️）；`share_image` 的清單前綴正則與 `_marker_color`（從大盤 🟢🔴 推漲跌色）；網頁 `utils/reportMarks.ts`；`main.py` 以 `# 🎯 大盘复盘` 判斷 LLM 是否已輸出標題。
- **LLM 契約**：`src/analyzer.py` 四份決策提示詞與 `src/agent/executor.py` 兩份要求清單前綴 `✅/⚠️/❌` 與 `signal_type` 值 `🟢买入信号/🟡持有观望/🔴卖出信号/⚠️风险警告`；`src/agent/orchestrator.py` 的 `_signal_to_signal_type` 也寫出同樣的值。`signal_type` 唯一的程式讀取者是 `_is_significant_structural_risk`（只比對文字關鍵字），網頁不讀。
- **大盤復盤提示詞**明文要求「emoji 僅在標題處少量使用（每個標題最多1個）」（中英各一句）。
- **網頁漏網**：`DecisionSignalDisplay` 直接顯示 `watch_conditions`，而 `decision_signal_extractor._watch_conditions` 在缺少 phase 觀察條件時會拿原始 `action_checklist`，所以決策訊號頁目前仍可能印出 ✅⚠️❌。
- **桌面版** `apps/dsa-desktop` 與網頁 `apps/dsa-web/src`（非測試）目前為 0。
- **改動前的推播樣本**已輸出到 `.claude/reviews/project-native-marks/before/`（單股、儀表盤、Markdown／企業微信／精簡模板，各 1 份，zh、減倉訊號）。

推播管道的 Markdown 能力（`src/notification_capabilities.py`）：企業微信 `wechat_markdown`、飛書 `lark_md`、釘釘／Gotify／PushPlus／Server醬 `markdown`、Telegram `markdown_v2`、郵件 `html`、Discord、Slack `mrkdwn`；Pushover、ntfy、AstrBot 為 `plain_text`（Markdown 語法被剝掉）。

## 設計依據

技能衝突時：可用性與資料可信度 > 專案既有 token 與規則（`docs/web-design-system.md` 的「狀態記號與 emoji」章節）> skill 美學偏好。

| 規則（原文） | 出處 | 用在 |
| --- | --- | --- |
| 「Unicode glyphs or emoji standing in for an icon system」列為禁止 | impeccable `reference/craft-floor.md` | 推播不用 emoji；分享圖拿掉 ◎▥⌁✓✦! 字元圖示 |
| 「Operate: … Scanability, consistency, native expectations … outrank expression. Brand lives in precise details.」 | impeccable SKILL.md Modes | 推播是每天掃讀的工作訊息：層級靠標題與順序，不靠圖示 |
| 「No emoji, no gradient blobs, no decorative shapes」 | design-taste-frontend SKILL.md House rules | 全專案輸出去 emoji |
| 「One status mark per row」；「The sign lives in the text, not in the colour」 | design-taste-frontend `references/app-screens.md` §7.5–7.6 | 每列最多一個狀態記號；漲跌改帶正負號的數字，取代 🟢🔴 |
| 「Colour goes on data, not chrome.」 | app-screens.md 原則 1 | 純文字沒有顏色可用：記號只放在「狀態」這種資料上，不拿來裝飾標題 |
| 「Name the tell. Forbid it. Prescribe nothing.」；無意義 emoji 為 AI tell | ai-design-tells；`.claude/agents/ui-ux-designer.md` | 守門測試只禁止 emoji，不規定替代裝飾；不發明新的 ★、→ 類裝飾 |
| 通過＝實心方、待查＝空心方、不符＝菱形；三種形狀在灰階下可分辨 | report-native-marks design「狀態記號用 CSS 幾何形狀加文字」 | 文字管道用同形狀的 Unicode 幾何字元 ■□◆，與網頁一一對應 |

自檢（ai-design-tells）：方向一句話——「交易台的電報：狀態是一個幾何字元加一個字，其餘都是字」。最接近的 tell 是「每個標題前一個 emoji」，改為純標題；可辨識元素是與網頁同形的 ■□◆。

## Goals / Non-Goals

**Goals:**

- 推播（所有管道、所有渲染路徑）、聊天機器人回覆、大盤復盤、價格警報、分享圖、命令列與日誌、API 範例、產品文件、`.github` 訊息不再含 emoji。
- 文字管道的狀態語彙與網頁 `StatusMark` 一致：■ 通過、□ 待查、◆ 不符。
- LLM 檢查清單契約改為 ■/□/◆ 前綴；所有解析端同時認舊 emoji，歷史資料不回寫也能正確顯示。
- `tests/test_no_emoji_governance.py` 守住上述範圍，例外清單為空。

**Non-Goals:**

- `docs/CHANGELOG.md` 的歷史條目、`docs/spectra/`（規格與封存文件會引用舊 emoji 來描述相容規則）、`.claude/`、`.agents/` 不改、不納入守門。
- `tests/` 不納入守門：相容測試必須餵入舊 emoji。
- 不回寫資料庫中的 LLM 原文與已存的大盤復盤 Markdown；網頁「複製 Markdown」仍給原文。
- 不改 `MARKET_REVIEW_COLOR_SCHEME` 設定本身；它改為只影響有顏色的出口（網頁、分享圖）。
- 不重做推播版面結構（段落順序、欄位、截斷長度不變），只換記號與標題文字。
- 不改網頁 `StatusMark` 外觀與網頁守門規則；網頁只擴充解析。
- 不做真實推播發送；Telegram／企業微信實機外觀不在驗收內（見風險）。

## Decisions

### 文字管道的記號語彙

**Supersedes**: report-native-marks / 提示詞保留檢查清單前綴

| 意義 | 文字管道（推播、機器人、Markdown 檔） | 網頁 | 說明 |
| --- | --- | --- | --- |
| 通過 | `■ 通過`（U+25A0） | 實心方塊 | 檢查清單、乖離「安全」 |
| 待查 | `□ 待查`（U+25A1） | 1px 空心方塊 | 檢查清單、乖離「警戒」 |
| 不符 | `◆ 不符`（U+25C6） | 菱形 | 檢查清單、乖離「危險」 |
| 無狀態 | 不加記號，只留文字 | em dash | 清單本身有項目符號，em dash 在文字列中是雜訊 |
| 訊號等級 | `【減碼】`；英文 `[Reduce]` | 動作字＋狀態色 | 文字，不配形狀 |
| 漲跌 | `+1.23%`／`-0.45%` | 帶號數字＋漲跌色 | 取代 🟢🔴⚪、📈📉🔼🔽 |
| 標題 | Markdown 標題或粗體，無前綴 | 同 | 取代 📊📰🎯… |
| 是／否 | `是`／`否` | — | 取代 ✅ 是／❌ 否 |

標籤文字依報告語言：zh `通过／待查／不符`、zh-TW `通過／待查／不符`、en `Pass／Check／Fail`、ko `통과／확인 필요／불일치`，放在 `src/report_language.py` 的標籤表。

U+25A0、U+25A1、U+25C6 的 Unicode 屬性 `Emoji=No`、`Extended_Pictographic=No`（以 `regex` 的 `\p{Emoji}` 實測），所以 iOS、Android、Windows、macOS 不會套 emoji 字型，在 Telegram、企業微信、飛書都以一般文字字型繪製；它們在 CJK 字型中是全形，與中文同寬。替代方案：(a) ●○◆——● 與「項目符號」語意重疊；(b) ✓✗——Dingbats，部分平台會以 emoji 呈現，且網頁守門已把它當 emoji；(c) 只用文字「通過」——可行但失去與網頁一致的形狀，色覺之外的第二條辨識線也沒了。

形狀只給「狀態」用：訊號等級若也用 ◆，「賣出」會被讀成「不符」。

### 訊號等級用全形括號文字，所有管道同一格式

`【減碼】` 在 Markdown 與純文字管道都成立（Pushover／ntfy 剝掉 `**` 後仍有邊界），黃金測試只需一種格式。儀表盤統計行改為 `買入 0 · 觀望 0 · 賣出 1`（U+00B7 間隔）。`get_signal_level` 保留三元組簽名，第二個值由 emoji 改為 `【…】` 括號文字，呼叫端不改結構；模板變數 `signal_emoji` 改名 `signal_badge`。替代方案「只用粗體」在純文字管道會失去邊界。

### 共用模組 src/report_marks.py 作為後端唯一的解析與比對來源

- `MARKS = {"pass": "■", "check": "□", "fail": "◆"}`。
- `parse_checklist_item(text) -> tuple[state, body]`：state 為 `pass`／`check`／`fail`／`none`；依序認 (1) 新記號 ■□◆（含其後的「通過」等標籤字）、(2) 文字前綴 通过／通過／待查／不符／Pass／Check／Fail（後接 `：`、`:`、空白）、(3) 舊 emoji ✅✔☑✓→pass、⚠→check、❌✖✗🚨❗→fail；容許前置 `- `、`**`；body 去掉 `检查项N：`／`檢查項N：`／`Check N:` 前綴。與網頁 `parseChecklistItem` 行為一致。
- `EMOJI_RE`：以明確碼位範圍編譯的 `re` 樣式，涵蓋 Extended_Pictographic、Dingbats、國旗、鍵帽、ZWJ 與選擇符，排除清單與網頁 `TEXT_SYMBOLS` 相同。不用 `regex` 套件，因為它不在 `requirements.txt`（目前只是間接安裝）。`tests/test_report_marks.py` 在 `regex` 可匯入時比對 `EMOJI_RE` 與 `\p{Extended_Pictographic}` 的覆蓋一致，否則略過該案例。
- `strip_emoji(text)`、`render_mark(state, language, with_label=True)`。
- 舊 emoji 在此檔與 `share_image` 的相容碼一律寫成 `\U`／`\u` 跳脫，守門測試只掃字面字元，因此不需例外清單（沿用上一案「守門以跳脫字元區分比對碼與顯示碼」）。

### 推播由解析後的狀態渲染，不回顯 LLM 前綴

`NotificationService` 與 `templates/*.j2` 對每個清單項目呼叫 `parse_checklist_item`，輸出 `- {mark} {label} {body}`；`report_renderer` 的 `failed_checks` 改為 state ∈ {fail, check}。結果：LLM 寫 ✅、■ 或「通過：」都產生同一行推播。替代方案「直接把 ✅ 字串替換成 ■」無法處理文字前綴與夾在 `**` 後的記號。

### LLM 檢查清單前綴遷移到 ■/□/◆（先擴充解析，再改提示詞）

**Supersedes**: report-native-marks / 提示詞保留檢查清單前綴

提示詞範例改為 `"■/□/◆ 检查项1：多头排列"`，並加一行圖例「■=通过 □=待查 ◆=不符」；「用 ✅⚠️❌ 明确显示」改為「用 ■□◆ 標明」；`signal_type` 範例改為 `买入信号/持有观望/卖出信号/风险警告`；提示詞中 `## 📈 技术面数据` 等段落標題、❓ 問題清單、✅⚠️❌ 條件清單一律改為純文字或 `-`。順序依 expand → migrate：解析端（後端、網頁、分享圖、推播）先認新記號，提示詞最後改，任何時點部署都不會出現無法解析的清單。替代方案「改成文字前綴」見 proposal。

### 大盤復盤方向用正負號，顏色只留在有顏色的出口

`MarketAnalyzer._get_index_change_arrow` 不再產生 🟢🔴⚪，表格只寫帶號百分比；大盤復盤提示詞的 emoji 句改為「標題不使用 emoji 或裝飾符號」。`share_image` 改由正負號＋`MARKET_REVIEW_COLOR_SCHEME` 決定顏色，舊 🟢🔴 只作為歷史 Markdown 的相容輸入（跳脫碼）。標題 `🎯 大盘复盘` 改為 `大盘复盘`（zh／zh-TW／en／ko），`main.py` 的標題去重同時認新舊標題。

### 黃金輸出測試取代位元組鎖定

刪除 `tests/test_notification_output_unchanged.py`，新增 `tests/test_push_golden_output.py` 與 `tests/fixtures/push_golden/*.md`：沿用同一份減倉樣本（`build_reduce_result` 移到 `tests/fixtures/push_samples.py`），對 `generate_single_stock_report`、`generate_dashboard_report`、`generate_wechat_dashboard`、`generate_wechat_summary`、`generate_brief_report`、`generate_daily_report`、`report_renderer.render` 的 markdown／wechat／brief 輸出做時間戳正規化後的全文比對；另外三條斷言：(1) 輸出不符 `EMOJI_RE`；(2) 清單分別以舊 emoji、新記號、文字前綴輸入時，推播全文相同；(3) zh、zh-TW、en 三種語言各有一份 markdown 模板黃金檔。更新方式：設 `UPDATE_PUSH_GOLDEN=1` 重寫黃金檔，改動需在 PR 中人工審閱 diff。

### 守門測試範圍與比對

`tests/test_no_emoji_governance.py` 以 `git ls-files` 取檔（不掃 `node_modules`、建置產物），範圍：`src/`、`bot/`、`api/`、`data_provider/`、`templates/`、`scripts/`、`strategies/`、根目錄 `*.py`、`apps/dsa-desktop/`（不含 `package-lock.json`）、`README.md`、`docs/`（不含 `docs/CHANGELOG.md`、`docs/spectra/`）、`.github/`；副檔名限文字檔。命中時列出 `檔案:行 字元`。`ALLOWLIST: dict[str, str] = {}` 保留為「路徑 → 理由」結構但為空，另一個案例斷言它為空，新增例外必須改測試並說明。附故意違規的單元案例（暫存檔含 🚀 會被報出、含 `"\U0001F680"` 跳脫不報、含 ■□◆ 不報、含 © → 不報）。

## Implementation Contract

**行為**

- 任一推播（`generate_single_stock_report`、`generate_dashboard_report`、`generate_daily_report`、`generate_wechat_dashboard`、`generate_wechat_summary`、`generate_brief_report`、`generate_aggregate_report`、`build_stock_summary`、模板三種、大盤復盤、`main.py` 合併推播、`src/agent/events.py` 價格警報、`build_simple_alert`、新聞缺失說明）全文不含 `EMOJI_RE` 命中字元。
- 檢查清單每列為 `{mark} {label} {body}`（none 時只有 body）；乖離欄為 `{mark} {乖離狀態}`；訊號為 `【{訊號}】`；統計行為 `買入 N · 觀望 N · 賣出 N`；漲跌為帶號數字。
- 管道標題：郵件主旨、Pushover／ntfy／Gotify／PushPlus／Server醬標題、自訂 webhook 內容為 `股票智能分析报告 - {日期}` 這類純文字；分頁標記為 `\n\n({i}/{n})`，`PAGE_MARKER_SAFE_BYTES`／`PAGE_MARKER_SAFE_LEN` 依新字串重算；飛書引用改為 `> ` 的替代 `「{quote}」`；飛書檔案標頭去 📄。
- 系統提醒 `NotificationService.build_simple_alert`：`【提醒】`／`【注意】`／`【錯誤】`／`【完成】` 加粗體標題（依語言）。
- 機器人：所有回覆去 emoji；狀態值用「已啟用／未啟用」；策略清單的 ✅／⬜ 改為「（啟用中）」文字；錯誤回覆前綴「錯誤：」；歷史會話角色用「使用者」「助理」。
- 命令列：`scripts/check_env.py` 用「已配置／未配置」與「錯誤／警告／資訊」前綴；`scripts/test.sh` 用 PASS／FAIL；其他腳本的 ✓ 改為文字。
- 分享圖：段落標題只有文字；清單前綴與大盤漲跌色走 `report_marks` 與正負號。
- 網頁：`parseChecklistItem` 與 `remarkReportMarks` 把行首 ■□◆（及其後的標籤字）當成狀態記號；`DecisionSignalDisplay` 的觀察條件以 `ChecklistRows` 或 `parseChecklistItem` 渲染，不再印出原始前綴。
- 提示詞：見 Decisions；`tests/test_analyzer_prompt_plain_text.py` 改斷言新範例、圖例、純文字 `signal_type`，且提示詞全文不符 `EMOJI_RE`。

**介面**

- `src/report_marks.py`：`MarkState = Literal["pass","check","fail","none"]`、`MARKS`、`EMOJI_RE`、`parse_checklist_item(text: str) -> tuple[MarkState, str]`、`strip_emoji(text: str) -> str`、`render_mark(state: MarkState, language: str, with_label: bool = True) -> str`。
- `src/report_language.py`：`get_signal_level(...) -> tuple[text, badge, tag]`（badge 為 `【…】`）；`get_bias_status_emoji` 改名 `get_bias_status_mark` 並回傳 ■□◆；標籤表新增 `mark_pass_label`、`mark_check_label`、`mark_fail_label`、`alert_*_label`。
- `AnalysisResult.get_emoji` 改名 `get_signal_badge`；`get_confidence_stars` 改名 `get_confidence_label`，回傳 高／中／低（依語言）。呼叫端同步改名，無相容別名（以 `rg` 確認的呼叫者：`get_emoji` 在 `main.py` 合併推播與 `tests/test_main_portfolio.py` 的 mock；`get_confidence_stars` 在 `src/notification.py` 的 `generate_daily_report`；`get_bias_status_emoji` 在 `tests/test_report_language.py`）。
- 模板變數 `signal_emoji` → `signal_badge`。

**失敗模式**

- LLM 仍輸出 ✅⚠️❌ 或文字前綴：解析成功，推播正常渲染，無錯誤。
- 清單項目無任何前綴：state `none`，只輸出 body。
- 未知 emoji 出現在 LLM 自由文字：推播組裝時對 LLM 欄位套 `strip_emoji`（只去 emoji，保留其他符號），不報錯。

**驗收**

- `REPORT_LANGUAGE=zh .venv/bin/python -m pytest tests/test_report_marks.py tests/test_push_golden_output.py tests/test_no_emoji_governance.py tests/test_analyzer_prompt_plain_text.py` 通過；`REPORT_LANGUAGE=zh .venv/bin/python -m pytest -m "not network"` 除 `tests/test_screening_daily_freshness.py` 既有 21 個失敗外全綠。
- `cd apps/dsa-web && npx vitest run --maxWorkers=3` 全綠（含 `tests/ui_governance.test.ts`）、`npx tsc -b --noEmit`、`npm run lint`。
- 改動前後推播樣本存 `.claude/reviews/project-native-marks/before|after/`（不入庫），以 mock sender 產生，不實際發送。

**範圍**

- 範圍內：proposal Impact 所列路徑。
- 範圍外：Non-Goals 所列；網頁 `StatusMark` 外觀；桌面版（目前 0 處，只納入守門）。

## Risks / Trade-offs

- [LLM 對 ■□◆ 的遵循度低於 ✅⚠️❌（估計，未量測）] → 解析端三種前綴都認，推播一律由 state 重新渲染；上線一週後以腳本統計新報告清單項目 `none` 比例（量測方法：讀 `analysis_history.raw_result` 的 `action_checklist`，計算 `parse_checklist_item` 回傳 none 的比例），若高於改動前同期則把提示詞改回文字前綴，解析端不需改。
- [□ 與 ■ 在小字號下較難分辨] → 每個記號後都跟文字標籤，記號只是第二辨識線。
- [推播少了色彩層級] → 純文字管道本來就沒有色彩，層級改由標題與 `【訊號】` 提供；`MARKET_REVIEW_COLOR_SCHEME` 對推播不再有可見效果，在 `docs/full-guide.md` 說明。
- [實機外觀未驗證] → 依 Unicode 屬性推論不會出現 emoji 呈現；使用者可自行用測試頻道確認，本案不實際發送。
- [第三方依賴推播格式的使用者（例如用自訂 webhook 解析 🟢）] → **行為變更**記在 `docs/CHANGELOG.md` 與 `docs/notifications.md`。

## Migration Plan

無資料遷移。部署順序由任務的 expand → migrate → contract 保證：解析端先上，提示詞後改，守門最後。回滾即還原程式碼；新舊資料都能被解析。

## Open Questions

無阻擋實作的問題。

## Implementation Notes

實作與審查後與上文的差異，以此節為準：

- **檢查清單前綴單一規則**（後端 `src/report_marks.py` 與網頁 `utils/reportMarks.ts` 相同）：狀態詞區分大小寫；`检查项N：`／`Check N:` 永遠是項次，不是狀態詞（`\d+\s*[：:]` 前瞻）；■□◆ 或舊 emoji 之後，狀態詞可接冒號、空白或結尾；**沒有記號時，狀態詞必須接 `：`／`:` 才算**（`Check: …`、`待查：…`），所以 `Check volume above 20-day average`、`Pass 5-day MA`、`Fail to hold MA20 support` 都是無狀態。兩邊測試共用 `tests/fixtures/checklist_prefix_cases.json`。推播的「未通過項」（`notification.py`、`report_renderer.failed_checks`）因此不再把一般英文句子算進去。
- **訊號徽章英文也用全形括號**：`【Reduce】`、系統提醒 `【Info】`／`【Warning】`／`【Error】`／`【Done】`，取代上文的 `[Reduce]`。原因：Telegram 以舊版 `parse_mode=Markdown` 發送，`[`、`]` 會被轉義成 `\[`，使用者會看到反斜線；全形括號在所有管道都不需轉義。黃金檔新增 `telegram.zh.md`／`telegram.en.md`（經 `_convert_to_telegram_markdown`）。既有的 `(`、`)` 轉義（`\(600519\)`）是改動前就有的行為，未在本案處理。
- **zh-TW 標籤**：OpenCC `s2twp` 會把「■ 通过」轉成「■ 透過」，在 `ZH_TW_TERM_OVERRIDES` 加只針對記號標籤的覆寫。
- **機器人嵌入文字**（`bot/report_text.py`）：只有真正的清單行（emoji 後接項次，或清單標題下的列表項）才轉成 ■□◆＋標籤；其他行只去 emoji，不補「通過／不符」等判斷字（「✅ 分析完成」→「分析完成」）。
- **分享圖**：`_compact_text` 處理的是計畫、理由、催化等敘述文字，不是清單資料，所以只去掉開頭的 emoji 或 ■□◆，不經 `parse_checklist_item`（避免把「Fail to hold MA20 support」截成狀態）。與 spec「清單與計畫項目經 parse_checklist_item」的字面不同；目前沒有清單欄位進入海報。
- **乖離狀態無法辨識時不加記號**：`get_bias_status_mark` 對未知值回傳空字串，只顯示原文，刻意不猜 ◆。
- **決策訊號頁**：除觀察條件外，原因、催化、風險、失效條件與持股摘要也會把 JSON 陣列字串拆成一行一句並去 emoji（瀏覽器實測時發現原樣印出 `["✅ …"]`）。
- **守門範圍擴大**：除上文所列，加入所有 repo 根目錄檔案與 `.agents/`（與 Non-Goals「`.agents/` 不納入」不同，依審查要求）；`.agents/skills/spectra-archive/SKILL.md` 的 ✓ 已改為文字。`.claude/` 仍不納入。守門同時掃描尚未 commit 的新檔（`git ls-files --others --exclude-standard`）。
- **其他**：`storage.py` 與 `core/pipeline.py` 的「震荡整理 ↔️」去掉符號；每日工作流程的設定檢查以「未配置（必填）」標示 LiteLLM／Gemini，其餘為「未配置」。
