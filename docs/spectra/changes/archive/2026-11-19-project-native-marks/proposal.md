## Summary

把 emoji 從整個專案的產出移除：推播通知、聊天機器人回覆、LLM 提示詞、命令列與日誌、分享圖、產品文件與 GitHub 工作流程訊息，改用與網頁 `StatusMark` 同一套語彙的純文字記號（■ 通過／□ 待查／◆ 不符）與文字訊號等級，並以一支 pytest 守門測試防止 emoji 回到原始碼。

## Motivation

上一案 report-native-marks（已封存）只清了網頁，刻意保留推播 emoji。使用者回覆「推播也拿掉，整個專案都要處理」。盤點（HEAD 325d7235，以 Unicode `Extended_Pictographic` 加 Dingbats 掃描 `git ls-files`，排除 ©®™、箭頭等文字符號，實測）共 1886 行、141 個檔案帶 emoji，其中產品執行期輸出約 700 行：

| 區域 | 行數（檔案數） | 會出現在 |
| --- | --- | --- |
| 推播組裝 `src/notification.py` | 110（1） | 所有推播管道 |
| 推播模板 `templates/*.j2` | 56（4） | 模板推播（Markdown、企業微信、精簡版） |
| 訊號／乖離記號 `src/report_language.py` | 14（1） | 推播的訊號行、乖離欄 |
| 各管道標題 `src/notification_sender/*` 與 `src/formatters.py` | 15（9） | 郵件主旨、Pushover/ntfy/Gotify 標題、分頁標記、飛書引用 |
| 大盤復盤標題與漲跌點 `src/core/market_review.py`、`main.py`、`src/market_analyzer.py` | 17（3） | 大盤復盤推播與存檔 |
| 警報與其他推播文字 `src/agent/events.py`、`src/services/empty_news.py`、`src/services/etf_rotation_service.py` | 10（3） | 價格警報、新聞缺失說明、ETF 輪動 |
| 分享圖 `src/share_image.py` | 7（1）＋ 6 個字元圖示（◎▥⌁✓✦!） | 分享海報 |
| LLM 提示詞與餵給 LLM 的上下文 | 278（11） | `src/analyzer.py` 166、`src/agent/*` 46、`src/stock_analyzer.py` 37、`strategies/emotion_cycle.yaml` 10、`src/search_service.py` 7、`src/services/social_sentiment_service.py` 7、`src/core/pipeline.py` 與 `src/storage.py` 各 4；大盤復盤提示詞另有 2 句「emoji 僅在標題處少量使用」 |
| 聊天機器人 `bot/` | 58（11） | 指令回覆、說明、狀態 |
| 命令列與日誌 `scripts/`、`data_provider/`、`main.py` | 52（7） | 終端機輸出、日誌 |
| API 範例 `api/v1/schemas/history.py` | 1（1） | OpenAPI 文件 |
| 產品文件 `README.md`、`docs/*.md`（不含 CHANGELOG 與 spectra） | 221（15） | GitHub 與文件站 |
| GitHub `.github/` | 181（9） | Actions 摘要、Issue 模板、發版說明 |
| 測試 `tests/` | 220（35） | 斷言 emoji 的測試 |
| 桌面版 `apps/dsa-desktop`、網頁 `apps/dsa-web/src`（非測試） | 0 | — |

推播是使用者每天實際收到的版本，emoji 在這裡比網頁更密集（一份儀表盤 30 個以上）；而且 LLM 檢查清單前綴 ✅⚠️❌ 與訊號 🟢🟡🔴 是資料契約，網頁、推播、分享圖都在解析，只改顯示層會讓同一份資料在不同出口有兩套記號。

## Proposed Solution

1. 新增後端共用模組 `src/report_marks.py`：記號語彙、`parse_checklist_item`（同時認新記號、文字前綴與舊 emoji）、`EMOJI_RE`（以明確碼位範圍編譯，不依賴 `regex` 套件）與 `strip_emoji`。舊 emoji 只以 `\U` 跳脫碼出現。
2. 推播改成「記號只表狀態、訊號用字、方向用正負號」：檢查清單、乖離狀態用 ■□◆＋字；訊號等級用文字（Markdown 管道粗體、純文字管道【】）；標題去 emoji；漲跌用帶正負號的數字。推播由解析後的狀態重新渲染，不回顯 LLM 原始前綴。
3. LLM 契約遷移：提示詞的檢查清單前綴改為 ■/□/◆（附圖例），`signal_type` 改為純文字，其他段落標題去 emoji；所有解析端（推播、網頁、分享圖）向下相容舊 emoji，歷史資料不需回寫。
4. 機器人、命令列、日誌、API 範例、分享圖、產品文件與 `.github` 訊息改純文字。
5. 守門：`tests/test_no_emoji_governance.py` 掃描 `src/`、`bot/`、`api/`、`data_provider/`、`templates/`、`scripts/`、`strategies/`、根目錄 Python 檔、`apps/dsa-desktop`、`README.md`、`docs/`（不含 `docs/CHANGELOG.md` 與 `docs/spectra/`）、`.github/`，例外清單為空。推播的 SHA 位元組鎖定測試改為新格式的黃金輸出測試。

## Non-Goals (optional)

見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- 只改顯示層、提示詞保留 ✅⚠️❌：資料庫與複製 Markdown 仍是 emoji，網頁、推播、分享圖各自轉換，新舊兩套記號永遠並存。不採用。
- 檢查清單前綴改成文字（通過／待查／不符）：可讀，但要隨報告語言（zh、zh-TW、en、ko）翻譯並經簡繁轉換，解析器需維護多語關鍵字。採記號為主、文字前綴為解析容錯。

## Impact

- Affected specs: notification-delivery, ai-decision-report, chat-bot, daily-analysis-run, web-report-workspace, project-text-governance（新）
- Affected code:
  - New: src/report_marks.py, tests/test_report_marks.py, tests/test_no_emoji_governance.py, tests/test_push_golden_output.py, tests/fixtures/push_golden/
  - Modified: src/notification.py, src/report_language.py, src/services/report_renderer.py, templates/report_markdown.j2, templates/report_wechat.j2, templates/report_brief.j2, templates/_macros.j2, src/formatters.py, src/notification_sender/email_sender.py, src/notification_sender/custom_webhook_sender.py, src/notification_sender/feishu_sender.py, src/notification_sender/gotify_sender.py, src/notification_sender/ntfy_sender.py, src/notification_sender/pushover_sender.py, src/notification_sender/pushplus_sender.py, src/notification_sender/serverchan3_sender.py, src/core/market_review.py, src/market_analyzer.py, main.py, src/agent/events.py, src/services/empty_news.py, src/services/etf_rotation_service.py, src/share_image.py, src/analyzer.py, src/agent/executor.py, src/agent/orchestrator.py, src/agent/agents/decision_agent.py, src/agent/agents/portfolio_agent.py, src/stock_analyzer.py, src/search_service.py, src/services/social_sentiment_service.py, src/core/pipeline.py, src/storage.py, strategies/emotion_cycle.yaml, bot/commands/*.py, bot/models.py, scripts/check_env.py, scripts/test.sh, scripts/fetch_tushare_stock_list.py, scripts/generate_index_from_csv.py, scripts/generate_stock_index.py, data_provider/__init__.py, data_provider/tushare_fetcher.py, api/v1/schemas/history.py, apps/dsa-web/src/utils/reportMarks.ts, apps/dsa-web/src/utils/remarkReportMarks.ts, apps/dsa-web/src/components/decision-signals/DecisionSignalDisplay.tsx, README.md, docs/*.md, .github/, tests/ 中斷言 emoji 的測試
  - Removed: tests/test_notification_output_unchanged.py
