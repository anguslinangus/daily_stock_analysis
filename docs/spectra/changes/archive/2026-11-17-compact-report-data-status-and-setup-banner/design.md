## Context

- 報告頁由 `apps/dsa-web/src/components/report/ReportSummary.tsx` 依序渲染 `ReportOverview` → `ReportStrategy` → `ReportNews` → `AnalysisContextSummary` → `ReportDiagnostics` → `ReportDetails`。資料狀態卡（`AnalysisContextSummary`）因此落在新聞之後，使用者讀完結論才看到「資料其實缺一塊」。
- `AnalysisContextSummary` 目前用 `<details>` 包一張 `Card`：收合列含 cyan 圖示方塊、字距加寬的小標「資料上下文」、標題、說明句、品質分徽章與每種狀態一顆徽章（缺失為 danger 紅）、觸發來源 chip、「本次分析輸入」chip；展開後再重複一次標題、計數、資料限制、告警，然後是 2 欄卡片格，每張卡顯示來源字串與「說明：…（診斷碼：xxx）」。
- 資料形狀（`apps/dsa-web/src/types/analysis.ts` 的 `AnalysisContextPackOverview`）：`blocks[]`（`key`、`label`、`status`、`source`、`warnings[]`、`missingReasons[]`）、`counts`、`dataQuality`（`overallScore`、`level`、`blockScores`、`limitations[]`）、`warnings[]`、`metadata`（`triggerSource`、`newsResultCount`）、`subject.market`。實際 PLTR 報告（history id 7）的 blocks：quote=fallback（warning `realtime_provider_fallback`）、daily_bars=available、technical=partial（warning `intraday_realtime_overlay`）、chip=missing（reason `chip_distribution_missing`）、fundamentals=available、news=available；`dataQuality.level=usable`、`overallScore=82`。
- 後端 `src/services/analysis_context_builder.py` 的 `_build_chip_block` 在 metadata 含 `chip_not_supported` 時會回 `not_supported` + `chip_not_supported`，但目前沒有任何程式設定該 metadata，所以美股籌碼一律是 `missing`。美股行情的 yfinance fallback 也與真正的降級共用 `fallback` 狀態與 `realtime_provider_fallback` 告警，payload 無法區分「預期」與「異常」。
- 首頁設定橫幅在 `apps/dsa-web/src/pages/HomePage.tsx`：`systemConfigApi.getSetupStatus()` 取得 `SetupStatusResponse`，`isComplete=false` 時渲染 `InlineAlert variant="warning"`，標題 `home.setupIncomplete`、訊息 `home.setupMissingWithLabels`、按鈕 `home.goSettings` 導到 `/settings`。`SettingsPage` 已支援 `?category=<key>` 切換分類（分類鍵：base、ai_model、data_source、notification、system、agent、backtest），而 `SetupStatusCheck.category` 的值域（base、ai_model、agent、notification、system）全部包含在內。
- 文案：報告區文案在 `apps/dsa-web/src/locales/reportComponents.ts`（zh 原文）→ `npm run i18n:zh-tw` 產生 `reportComponents.zhTW.generated.ts`；en / ko 寫在元件內的 `TEXT` 表。首頁文案在 `apps/dsa-web/src/i18n/uiText.ts`（`zh`、`en` 物件）→ 同一指令產生 `uiText.zhTW.generated.ts`。`ui-localization` 規格要求報告區標籤跟隨報告語言（含 ko）。
- 主題：只用既有 token class（`bg-card`、`border-subtle`、`bg-hover`、`text-foreground`、`text-secondary-text`、`text-muted-text`、`ring-ring`、`StatusDot` 的 tone），不用 `cyan` / `bg-cyan/10` 等品牌色，讓之後的「中性灰黑 + 單一品牌色」改色不必再改這兩個元件。
- 改版前截圖（本地，不入庫）：`.claude/reviews/ui-audit/20261117/01-before-setup-banner-desktop-dark.png`、`02-before-datacontext-collapsed-desktop-dark.png`、`03-before-datacontext-expanded-desktop-dark.png`、`04-before-setup-banner-desktop-light.png`、`05-before-datacontext-expanded-desktop-light.png`、`06-before-setup-banner-mobile-dark.png`、`07-before-datacontext-expanded-mobile-dark.png`、`08-before-setup-banner-mobile-light.png`、`09-before-datacontext-collapsed-mobile-light.png`。設定橫幅截圖是以瀏覽器端攔截 `/api/v1/system/config/setup/status` 回傳 `is_complete=false` 模擬（本機實際設定已完成）。

## Goals / Non-Goals

**Goals:**

- 報告第一屏就能用一行讀懂資料品質，且美股的常態缺項不以紅色呈現。
- 逐項明細一次點擊或一個按鍵可得；工程代碼保留但收進「進階」。
- 設定提醒在桌面與 390 寬手機都是一行，可在本次工作階段關閉，並直接帶到缺項所屬的設定分類。
- 所有新文案有 zh / zh-TW / en（報告區另有 ko），zh-TW 由產生腳本得到。

**Non-Goals:**

- 全站改色（中性灰黑 + 單一品牌色）——下一個 change。
- 改後端 payload 或 API：美股籌碼回 `not_supported`、美股行情預期性 fallback 的標記，均為「需後端配合」，不在本次。
- `ReportDiagnostics`（執行診斷）卡片的改版。
- 設定頁「首次啟動配置檢查」卡片與側欄導覽的改動（不加側欄提示點）。
- `SetupStatusCheck.title` 由後端提供的簡體字串在 zh-TW 下的轉換（例如「数据库 / 本地存储」）。
- 大盤復盤報告（`MarketReviewReportView`）——它不渲染 `AnalysisContextSummary`。

## Decisions

### 四級資料分級取代八種狀態徽章

前端把八種 `AnalysisContextPackBlockStatus` 歸成四級：正常（available）、有限制（fallback / stale / estimated / partial）、未取得（missing / fetch_failed / 未知值）、不適用（not_supported）。摘要列只報各級數量；明細列才顯示更細的白話狀態。替代方案：沿用八種徽章只改顏色——一行放不下，且「降級」「部分可用」對投資人沒有差別意義。

### 摘要列色調採用後端 dataQuality.level

狀態圓點色調取自 `dataQuality.level`：good→success、usable→neutral、limited→warning、poor→danger；缺 level 時，有任何未取得→warning，否則 neutral。摘要列不出現任何 danger 徽章。理由：品質等級是後端綜合判斷，前端不另造規則；PLTR 這類 usable 報告因此呈中性灰，不再嚇人。替代方案：前端依區塊重要度（行情、日線為核心）自行算色——等於在前端複製後端評分邏輯。

### 不適用的判定只信任 not_supported 狀態

前端只在 `status === 'not_supported'` 時顯示「不適用」，不依 `subject.market` 推論。美股籌碼目前回 `missing`，所以本次上線後 PLTR 仍會顯示「1 項未取得」（中性色調）；後端設定 `chip_not_supported` metadata 後會自動變成「1 項不適用」，前端不需再改。替代方案：前端以 `market === 'us' && key === 'chip'` 硬改——會讓 Web 與 Markdown 報告、通知說法不一致，且屬 AGENTS.md 禁止的寫死環境差異邏輯。

### 摘要列移到報告最上方並以按鈕控制展開

`ReportSummary` 把 `AnalysisContextSummary` 移到 `ReportOverview` 之前。摘要列改用 `<button aria-expanded aria-controls>` 搭配 React state，不再用 `<details>`，以便精確控制焦點樣式、`aria-expanded` 與切換報告時重置。展開狀態以 `useState(false)` 保存，並以報告 `recordId`（透過新 prop `recordId`）作為重置依據：`recordId` 改變時收合。替代方案：放在 `ReportOverview` 卡片內的日期列旁——展開明細會把核心結論往下推並與卡片內部版面耦合。

### 工程代碼收進進階子區塊

逐項明細的說明文字用既有 `MISSING_REASON_LABELS` / `STATUS_FALLBACK_GUIDANCE` 白話句，但去掉目前 `formatMissingReason` 附加的「（診斷碼：xxx）」尾巴。來源字串、各區塊告警碼與原因碼、overview 告警、資料限制、觸發來源、新聞結果數、品質分與各項分數，全部移到明細底部的原生 `<details>`「進階：來源與診斷碼」，預設收合。代碼以 `font-mono text-xs` 顯示（真正的代碼，可用等寬字）。

### 報告區新文案放 reportComponents.ts 而非 uiText.ts

報告區新文案加在 `ANALYSIS_CONTEXT_TEXT_ZH`（zh 原文），zh-TW 由 `npm run i18n:zh-tw` 產生，en / ko 加在 `AnalysisContextSummary.tsx` 的 `TEXT.en` / `TEXT.ko`。理由：`ui-localization` 規格「Report area labels follow Traditional Chinese interface」要求 ko 報告顯示韓文標籤，`uiText.ts` 沒有 ko；沿用該元件既有文案來源也避免平行實作。首頁設定提醒列的文案則放 `uiText.ts`（首頁不是報告區）。

### 設定提醒列改為中性單行並可於本工作階段關閉

新元件 `SetupReminderBar` 取代首頁的 `InlineAlert`：中性表面（`bg-card/60 border-subtle`），只用一顆 warning `StatusDot` 表示需處理；文字用 `text-foreground`，不再整條警示色（淺色主題下橘字配米底對比不足，見 `04-before-setup-banner-desktop-light.png`）。關閉鍵寫入 `sessionStorage['dsa.setupReminder.dismissed']`，值為排序後 `requiredMissingKeys` 以逗號串接；讀寫都包 try/catch，失敗時退回元件內 state（本頁存活期間有效）。替代方案：localStorage 依缺項簽章長期關閉並在側欄「設定」加提示點（選項 B）；不可關閉、只做精簡單行（選項 C）。**使用者已於 2026-11-17 確認採選項 A：只在目前分頁的工作階段內關閉。**

### 前往設定直接帶入缺項分類

連結目標為 `/settings?category=<checks 中第一個 required 且 status=needs_action 的 category>`，沒有這種 check 時為 `/settings`。`SettingsPage` 已會忽略不存在的分類，所以無需額外防護。

## 設計依據

每列：決策 → 來源 skill → 該 skill 內的原則或章節名稱（原文引用）→ 證據（改版前截圖在 `.claude/reviews/ui-audit/20261117/`；程式位置以改版前程式碼為準，行號只作定位）。「專案限制」表示依據來自規格、AGENTS.md 或既有程式，而不是 skill。skill 路徑：impeccable = `~/.claude/skills/impeccable/reference/*.md`；taste = design-taste-frontend 的 `references/app-screens.md`（app screens 路線）；tells = ai-design-tells `SKILL.md`。

| # | 決策 | 來源 | 原則 / 章節（原文） | 證據 |
| --- | --- | --- | --- | --- |
| 1 | 卡片改為報告頂部一行摘要 | taste | §12 The phone：「Blocks that carry an action move up, not down: … becomes a one-line summary row above the list」；§2.2 Name the screen's one question：決定「what is biggest / what comes first / what is left out」 | `02-before-datacontext-collapsed-desktop-dark.png`（收合 118px，位於新聞之後）、`09-before-datacontext-collapsed-mobile-light.png`（收合 224px）；`ReportSummary.tsx` 中 `<AnalysisContextSummary` 排在 `<ReportNews` 之後（約第 77–80 行） |
| 1b | 同上（移除重複標題與計數） | impeccable | distill.md › Information Architecture：「Progressive disclosure」「Remove redundancy: If it's said elsewhere, don't repeat it here」 | `03-before-datacontext-expanded-desktop-dark.png`：展開後再出現一次「資料上下文 / 輸入資料塊」與狀態計數；`AnalysisContextSummary.tsx` 第 294–301 行與第 343–368 行重複渲染 |
| 2 | 八種狀態歸成四級 | impeccable | clarify.md › Audit the language：「vague labels, outcomes, and system states」「internal jargon or assumed knowledge」；distill.md › Content Simplification：「Remove jargon: Plain language always wins」 | `07-before-datacontext-expanded-mobile-dark.png`：「降級 / 部分可用 / 缺失」三種徽章並列，對投資人無行動差異；`AnalysisContextSummary.tsx` 的 `STATUS_STYLE`（第 29–38 行） |
| 2b | 「不適用」用中性灰、不算問題 | taste | §11 Empty, zero, loading and error states：「Missing or not applicable is a grey dash」；§13 Banned：「Status colour on a zero or undefined change → Grey」 | `analysis_context_builder.py` `_build_chip_block`（約第 320 行）已有 `not_supported` 分支 |
| 3 | 摘要列不用紅色徽章，圓點色調取自 `dataQuality.level` | taste | §11：「Red is a signal, not a texture: one red mark per object at most, on the overdue or failing fact」；§7.6 Status pills：「One status mark per row」 | `02-before-datacontext-collapsed-desktop-dark.png`：收合列 5 顆徽章含紅色「缺失 1」；`AnalysisContextSummary.tsx` 第 31 行 `missing: { variant: 'danger' }`、第 317 行 `summaryCounts.map` |
| 3b | 同上（降低整體色彩強度） | impeccable | quieter.md › Color Refinement：「Neutral dominance: Let neutrals do more work, use color as accent」；operate.md › Product constraints：「Heavy color or full-saturation accents on inactive states」 | 同上；色調由後端 `dataQuality.level` 判斷屬**專案限制**（不在前端複製評分邏輯，AGENTS.md「优先复用现有模块…不新增平行实现」） |
| 3c | 移除 cyan 圖示方塊與字距加寬小標 | taste | §13 Banned：「An icon in a coloured circle or tinted square on every KPI or card」；§13 Allowed 的 Small labels 限制：「At most one tracked uppercase label on a screen」 | `AnalysisContextSummary.tsx` 第 297、343 行 `bg-cyan/10 text-cyan`；第 301、368 行 `label-uppercase` |
| 4 | 整行是按鈕，Enter / Space 可操作，`aria-expanded` | impeccable | harden.md › Accessibility Resilience：「All functionality accessible via keyboard」「Announce dynamic changes」；operate.md › Components：「Every interactive component has: default, hover, focus, active, disabled, loading, error」 | 改版前是 `<details>`（第 294 行），收合列內含多個徽章與 chip，整列沒有可見 focus 樣式 |
| 5 | 問題項排前（未取得 → 有限制 → 不適用 → 正常） | impeccable / taste | clarify.md › Set the message hierarchy：「1. the one fact the user needs now」；taste §2.2：決定「what comes first in the reading order」。兩者講的是訊息層級，不是清單排序規則；排序本身是由此延伸的設計判斷 | `03-before-datacontext-expanded-desktop-dark.png`：籌碼（缺失）排在第 4 格，行情（降級）與日線（可用）同權重並列 |
| 6 | 每項一句白話說明，不附診斷碼 | impeccable | clarify.md › Errors and permissions：「Do not expose internal codes as the primary message」；distill.md › Content Simplification：「Remove jargon」 | `AnalysisContextSummary.tsx` `formatMissingReason`（約第 251 行）把「（診斷碼：xxx）」接在說明後；`03-before-…desktop-dark.png` 可見 `chip_distribution_missing` |
| 7 | 工程代碼收進「進階：來源與診斷碼」 | impeccable / taste | clarify.md › Help and instructional text：「Use progressive disclosure for uncommon detail」；distill.md：「Progressive disclosure: Hide complexity behind clear entry points」；taste §13 Allowed：「Monospace: IDs, keys and code」（代碼用 `font-mono`） | `03-before-datacontext-expanded-desktop-dark.png`：`realtime_provider_fallback`、`intraday_realtime_overlay`、`storage.get_analysis_context` 直接露出 |
| 8 | 390px 單行：截斷計數文字，隱藏前綴與品質分；觸控目標 44px | impeccable / taste | harden.md › Text Overflow & Wrapping（`.truncate` 單行省略）；adapt.md › Mobile Adaptation：「Progressive disclosure (don't show everything at once)」「Touch targets 44x44px minimum」；taste §12 The phone：「touch targets at least 44px tall」「When a strip collapses, drop the item least relevant to the screen's main action」 | `07-before-datacontext-expanded-mobile-dark.png`：標題擠成「輸入…」、說明一字一行。本次重讀 skill 時發現原規格寫 40px，已改為 `< sm` 44px（`min-h-11` / `h-11`） |
| 9 | `SetupReminderBar`：中性單行底色 + 一顆 warning 圓點，取代整條警示色；`role="status"` | taste / impeccable | taste §11 Error（house rule）：「never as a full-screen banner … The negative colour only on a small icon or in the pill pair」；impeccable craft-floor.md：「On colored surfaces tint secondary text from that hue or the foreground; never gray」與 body text ≥4.5:1 對比要求；quieter.md：「Neutral dominance」 | `01-before-setup-banner-desktop-dark.png`（62px 整條警示色）、`04-before-setup-banner-desktop-light.png`（淺色主題橘字配米底對比不足）、`06-before-setup-banner-mobile-dark.png`（約 130px）；`HomePage.tsx` 第 1681–1684 行 `InlineAlert variant="warning"`；`InlineAlert.tsx` 第 30 行 `role="alert"` |
| 10 | 「前往設定」帶入第一個待處理必填項的分類 | impeccable / taste | clarify.md › Set the message hierarchy：「2. the action available next」；clarify.md › Actions and navigation：「Use a specific verb and object」；taste 開頭：「The most frequent job is one click from the first screen (§2.2)」 | `HomePage.tsx` 第 1696 行 `navigate('/settings')` 不帶分類；`SettingsPage.tsx` 第 820–821 行已支援 `?category=`（**專案限制**：沿用既有能力） |
| 11 | 關閉只在目前分頁工作階段有效，缺項組合改變時重新出現 | 使用者決定 + impeccable（部分） | onboard.md › Contextual Tooltips：「Dismissable」；onboard.md Avoid：「Show same tooltip repeatedly (respect dismissals)」。**skill 原文主張「尊重關閉、不重複顯示」，本決策在新工作階段會再出現，與該原則只部分一致**；採用理由是使用者確認（選項 A，2026-11-17）與「未完成設定會讓分析失敗」的產品風險，不是 skill | `06-before-setup-banner-mobile-dark.png`：改版前無法關閉；使用者於 2026-11-17 確認選項 A |
| 12 | 報告區文案放 `locales/reportComponents.ts`，首頁文案放 `uiText.ts` | **專案限制（無 skill 依據）** | `docs/spectra/specs/ui-localization/spec.md` Requirement「Report area labels follow Traditional Chinese interface」（第 529 行起）要求 ko 報告顯示韓文標籤；`uiText.ts` 第 3 行 `UiLanguage = 'zh' \| 'zh-TW' \| 'en'` 無 ko；AGENTS.md「优先复用现有模块…不新增平行实现」 | `AnalysisContextSummary.tsx` 既有 `TEXT` 已含 `ko`；`reportComponents.ts` `REPORT_COMPONENT_TEXT_ZH_SOURCE` 已列入 `scripts/generate-zh-tw.mjs` 產生流程 |
| 13 | 只在 `status === 'not_supported'` 時顯示「不適用」，不依市場推論 | **專案限制（無 skill 依據）** | AGENTS.md §1 硬規則「不写死…环境差异逻辑」（第 52 行）；AGENTS.md §8.1「同一业务语义在 runtime、Web/API… 中表现不一致」視為低品質 | `analysis_context_builder.py` 約第 320 行：`chip_not_supported` metadata 目前無任何程式設定 → 需後端配合 |
| 14 | 新元件只用既有中性 token（`bg-card`、`border-subtle`、`ring-ring`），不用 `cyan` | **專案限制** + impeccable | 使用者已定案「中性灰黑 + 單一品牌色，改色另開 change」；impeccable operate.md › Color：「Accent color used for primary actions, current selection, and state indicators only, not decoration」 | `tailwind.config.js` 中 `cyan` 對映 `--primary`（品牌色），下一個 change 會改 |

**自檢（ai-design-tells › Self-check）**：一句話方向——「工作台內的安靜狀態列：中性表面、單一狀態圓點、文字說明，顏色只留給真正需要處理的事」。最接近的 tell 是 Structural tells 的「Evenly distributed color with no dominant hue」（改版前五色徽章並列）；本設計改為中性為主、只有一顆狀態圓點帶色。Current tells（米色底、襯線標題、鼠尾草綠）與 Legacy tells（靛紫漸層）均未使用；字體沿用專案既有設定，不在本 change 範圍。

## Implementation Contract

### A. 報告資料摘要列（`AnalysisContextSummary`）

**位置與介面**

- 元件仍匯出 `AnalysisContextSummary`，props 改為 `{ overview?: AnalysisContextPackOverview | null; language?: ReportLanguage; recordId?: number }`。根節點 `data-testid="analysis-context-summary"`（沿用，測試與既有選擇器不斷）。
- `ReportSummary` 在非 market_review 分支中把它渲染為 `space-y-5` 容器的第一個子元素，位於 `ReportOverview` 之前，並傳入 `recordId={report.meta.id}`。

**分級函式（純函式，同檔匯出供測試）**

- `getDataStatusTier(status: string): 'ok' | 'limited' | 'unavailable' | 'notApplicable'`，對照表見 Decisions「四級資料分級取代八種狀態徽章」。
- `summarizeDataStatus(overview)` 回傳 `{ ok, limited, unavailable, notApplicable, total, tone }`，數量由 `overview.blocks` 計算（不讀 `overview.counts`），`ok+limited+unavailable+notApplicable === blocks.length`；`tone` 依 Decisions「摘要列色調採用後端 dataQuality.level」。

**收合列（default）**

- 外層 `<section aria-label={text.summaryRegionLabel}>`。
- `<button type="button" aria-expanded={expanded} aria-controls={detailsId}>`，`detailsId` 由 `useId()` 產生。class：`flex w-full min-h-11 sm:min-h-10 items-center gap-2 rounded-xl border border-subtle bg-card/60 px-3 py-2 text-left text-sm transition-colors`。
- 內容由左到右：`StatusDot tone={tone} className="h-2 w-2"`；前綴 `<span className="hidden shrink-0 text-secondary-text sm:inline">{text.summaryPrefix}</span>`（zh-TW「分析資料：」）；計數 `<span className="min-w-0 flex-1 truncate text-foreground">`，各段以分隔字串串接，數量為 0 的段落省略（ok 段永遠顯示；全部正常時改用 `summaryAllOk`）；品質分 `<span className="hidden shrink-0 text-xs tabular-nums text-muted-text sm:inline">`（僅 `overallScore` 為數字時）；`ChevronDown` `h-4 w-4 shrink-0 text-muted-text transition-transform`，展開時加 `rotate-180`，`aria-hidden`。
- 收合列不得含 `Badge`、不得含 cyan 圖示方塊、不得含 `label-uppercase` 小標。
- **hover**：`hover:bg-hover`。**focus-visible**：`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-0`。**active**：`active:bg-subtle-active`。**reduced motion**：`motion-reduce:transition-none`（箭頭旋轉與底色）。
- **loading**：不適用——元件只在報告資料已載入後渲染。**empty**：`overview` 為空或 `blocks.length === 0` → `return null`。**error / 未知狀態值**：歸入未取得，明細列狀態文字顯示 `statusLabel.unknown`，原始值只出現在「進階」。

**展開明細（expanded）**

- `<div id={detailsId} className="mt-2 rounded-xl border border-subtle bg-card/60 px-3 py-3">`，只在 `expanded` 時渲染。
- 第一行說明 `text-xs text-muted-text`：`text.scopeNote`。
- 逐項清單 `<ul className="mt-2 divide-y divide-subtle">`；排序：未取得 → 有限制 → 不適用 → 正常，同級依 `blocks` 原順序。
- 每列 `<li className="grid grid-cols-[5.5rem_1fr] gap-x-3 gap-y-1 py-2 sm:grid-cols-[6rem_8rem_1fr]">`：區塊名稱（`BLOCK_LABELS[lang][key] || block.label`，`text-sm text-foreground`）；狀態（`StatusDot` + `statusLabel[status]`，`text-sm text-secondary-text`；色調：ok→success、limited→warning、unavailable→warning（fetch_failed 為 danger）、notApplicable→neutral）；說明（非 ok 才有，`text-xs leading-5 text-muted-text`，手機 `col-span-2`、`sm:col-span-1`），文字為 `MISSING_REASON_LABELS[reason]` 或 `STATUS_FALLBACK_GUIDANCE[status]` 或 `UNKNOWN_REASON_DETAILS`，**不附診斷碼**。
- 「進階」：`<details className="mt-3 group/advanced">`，`<summary>` 為 `text-xs text-secondary-text cursor-pointer`、具 focus-visible ring，文字 `text.advancedTitle`。內容 `text-xs text-muted-text space-y-1`：品質分與等級、觸發來源、新聞結果數、資料限制（沿用 `formatLimitation`）、overview 告警碼；接著每個區塊一行：`區塊名稱 — 來源：<source 或 sourceUnavailable>；告警代碼：<warnings>；原因代碼：<missingReasons>；分數：<blockScores[key]>`，代碼部分以 `<code className="font-mono">` 呈現，空值整段省略。
- 切換報告（`recordId` 改變）時 `expanded` 重設為 false。

**響應式**

- `< sm`（< 640px）：隱藏前綴與品質分，計數段落 `truncate`；按鈕高度最少 44px（`min-h-11`，觸控目標），`≥ sm` 為 40px（`sm:min-h-10`）。明細每列兩欄（名稱 + 狀態），說明換到下一行跨兩欄。390×844 下收合列必須是一行、無水平捲動。
- `≥ sm`：顯示前綴與品質分；明細三欄。

**文案（`ANALYSIS_CONTEXT_TEXT_ZH` 新增鍵；zh-TW 為產生結果，驗收以此為準）**

| 鍵 | zh 原文 | zh-TW（產生） | en | ko |
| --- | --- | --- | --- | --- |
| `summaryRegionLabel` | 本次分析资料状态 | 本次分析資料狀態 | Data status for this analysis | 이번 분석 데이터 상태 |
| `summaryPrefix` | 分析资料： | 分析資料： | Data: | 분석 데이터: |
| `summaryOk` | {count} 项正常 | {count} 項正常 | {count} OK | {count}개 정상 |
| `summaryLimited` | {count} 项有限制 | {count} 項有限制 | {count} limited | {count}개 제한 |
| `summaryUnavailable` | {count} 项未取得 | {count} 項未取得 | {count} unavailable | {count}개 미수집 |
| `summaryNotApplicable` | {count} 项不适用 | {count} 項不適用 | {count} not applicable | {count}개 해당 없음 |
| `summaryAllOk` | {count} 项全部正常 | {count} 項全部正常 | All {count} OK | {count}개 모두 정상 |
| `summarySeparator` | ・ | ・ | ` · ` | ` · ` |
| `qualityShort` | 品质 {score}/100 | 品質 {score}/100 | Quality {score}/100 | 품질 {score}/100 |
| `scopeNote` | 仅列出进入本次 AI 分析的资料，不代表资料源运行状态 | 僅列出進入本次 AI 分析的資料，不代表資料源執行狀態 | Lists only the data included in this AI analysis, not provider run status | 이번 AI 분석에 포함된 데이터만 표시하며 데이터 소스 실행 상태와는 다릅니다 |
| `advancedTitle` | 进阶：来源与诊断码 | 進階：來源與診斷碼 | Advanced: sources and diagnostic codes | 고급: 출처 및 진단 코드 |
| `warningCodes` | 告警代码 | 告警代碼 | Warning codes | 경고 코드 |
| `reasonCodes` | 原因代码 | 原因代碼 | Reason codes | 원인 코드 |
| `blockScore` | 分数 | 分數 | Score | 점수 |
| `statusLabel.available` | 正常 | 正常 | OK | 정상 |
| `statusLabel.fallback` | 使用备用来源 | 使用備用來源 | Backup source | 대체 소스 |
| `statusLabel.stale` | 资料可能过时 | 資料可能過時 | May be outdated | 오래된 데이터일 수 있음 |
| `statusLabel.estimated` | 估算值 | 估算值 | Estimated | 추정치 |
| `statusLabel.partial` | 部分取得 | 部分取得 | Partial | 일부만 수집 |
| `statusLabel.missing` | 未取得 | 未取得 | Unavailable | 미수집 |
| `statusLabel.fetch_failed` | 取得失败 | 取得失敗 | Fetch failed | 수집 실패 |
| `statusLabel.not_supported` | 不适用 | 不適用 | Not applicable | 해당 없음 |
| `statusLabel.unknown` | 状态不明 | 狀態不明 | Unknown status | 알 수 없는 상태 |

插值用 `formatUiText`（`apps/dsa-web/src/i18n/uiText.ts` 已匯出）。不再被使用的既有鍵（`eyebrow`、`title`、`counts`、`inputScope`）保留不刪，避免影響 `REPORT_COMPONENT_TEXT_ZH_SOURCE` 以外的引用；若 `npm run lint` 無引用警告則可於後續清理。

### B. 首頁設定提醒列（`SetupReminderBar`）

**介面**：`apps/dsa-web/src/components/home/SetupReminderBar.tsx` 匯出 `SetupReminderBar: React.FC<{ status: SetupStatusResponse; onNavigate: (to: string) => void; onDismissed?: () => void }>`。`HomePage` 在 `setupStatus && !setupStatus.isComplete` 時渲染，取代原本的 `InlineAlert` 區塊，外層保留 `px-3 pb-2 md:px-4`；`onNavigate` 傳 `navigate`；`onDismissed` 把焦點移到 `dashboardScrollRef.current`（該容器加 `tabIndex={-1}`，`focus({ preventScroll: true })`）。

**行為**

- 缺項標籤：`checks.filter(c => c.required && c.status === 'needs_action').map(c => c.title).slice(0, 3)`，zh/zh-TW 以「、」連接，en 以「, 」連接；沒有時用 `home.setupReminderGeneric`。
- 連結目標：見 Decisions「前往設定直接帶入缺項分類」。
- 關閉：見 Decisions「設定提醒列改為中性單行並可於本工作階段關閉」；簽章 = `[...requiredMissingKeys].sort().join(',')`。渲染時若 sessionStorage 內簽章與目前相同則 `return null`。
- pending（`setupStatus === null` 且請求未完成）與請求失敗：維持現狀，不渲染。

**樣式**

- 根節點 `<div role="status" data-testid="setup-reminder-bar" className="flex min-h-11 sm:min-h-10 items-center gap-2 rounded-xl border border-subtle bg-card/60 py-1 pl-3 pr-1 text-sm">`（`role="status"` 取代原 `role="alert"`，避免每次進首頁被螢幕報讀器強制打斷）。
- `StatusDot tone="warning" className="h-2 w-2"`；訊息 `<p className="min-w-0 flex-1 line-clamp-2 break-words leading-5 text-foreground sm:line-clamp-none sm:truncate" title={完整訊息}>`。`≥ sm` 顯示完整句（`hidden sm:inline`）；`< sm` 只顯示 `home.setupReminderMissingShort`（「缺少 {labels}」，`sm:hidden`、`aria-hidden`），完整句另以 `sr-only sm:hidden` 提供給螢幕報讀器；無缺項標籤時手機也顯示 `home.setupReminderGeneric`。
- 「前往設定」：`<a href={target}>`，點擊時 `preventDefault` 並呼叫 `onNavigate(target)`（保留中鍵／新分頁開啟能力）。class：`inline-flex h-11 sm:h-8 shrink-0 whitespace-nowrap items-center gap-1 rounded-lg px-2 text-sm font-medium text-foreground underline-offset-4 hover:bg-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`；尾端 `ArrowRight` `h-3.5 w-3.5` `aria-hidden`。
- 關閉鍵：`<button type="button" aria-label={t('home.setupReminderDismiss')}>`，`X` 圖示 `h-4 w-4`；class：`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-text hover:bg-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`；`< sm` 時 `h-11 w-11`（44px 觸控目標）。
- 不使用 `InlineAlert`、`warning` 底色或 `shadow-soft-card`。

**響應式**：`≥ sm` 為單行、訊息截斷；`< sm`（含 390×844）省略「設定未完成：」前綴，訊息最多兩行（`line-clamp-2`），不以單行截斷，確保缺項名稱可讀。連結與關閉鍵永不截斷、永不換行，維持 44px，無水平捲動。桌面 1440 寬時與上方搜尋列等寬。（2026-11-17 依 Quinn QA 修訂：原「390 單行截斷」會把「LLM 主渠道」截成「LLM…」，觸控裝置看不到 `title`，證據 `.claude/reviews/ui-audit/20261117/after-06-setup-banner-mobile-dark.png`、`after-08-setup-banner-mobile-light.png`。）

**文案（`uiText.ts` 新增鍵）**

| 鍵 | zh 原文 | zh-TW（產生） | en |
| --- | --- | --- | --- |
| `home.setupReminderWithLabels` | 设置未完成：缺少 {labels} | 設定未完成：缺少 {labels} | Setup incomplete: missing {labels} |
| `home.setupReminderGeneric` | 设置未完成，部分功能暂不可用 | 設定未完成，部分功能暫不可用 | Setup incomplete; some features are unavailable |
| `home.setupReminderAction` | 前往设置 | 前往設定 | Open settings |
| `home.setupReminderDismiss` | 暂时隐藏设置提醒 | 暫時隱藏設定提醒 | Hide setup reminder for now |
| `home.setupReminderMissingShort`（`< sm` 用） | 缺少 {labels} | 缺少 {labels} | Missing {labels} |

既有 `home.setupIncomplete`、`home.setupMissingGeneric`、`home.setupMissingWithLabels`、`home.goSettings` 若改版後在 `src/` 中已無引用即刪除（zh 與 en 兩處），並重新產生 zh-TW；`HomePage.test.tsx` 的對應斷言改用新鍵文案。

### 驗收條件（Quinn 以截圖與測試驗證）

1. 1440×900 深色與淺色：開啟 PLTR 報告，報告區第一個元素是一行摘要，文字「分析資料：3 項正常・2 項有限制・1 項未取得」與「品質 82/100」，圓點為中性灰，畫面上無紅色徽章；收合列高度 ≤ 44px。
2. 390×844 深色與淺色：同一報告摘要列為單行、無水平捲動，顯示「3 項正常・2 項有限制・1 項未取得」（無前綴與品質分）。
3. 鍵盤：Tab 到摘要列可見 focus ring；Enter 展開、Space 收合；`aria-expanded` 隨之改變。
4. 展開後列序為 籌碼、行情、技術、日線、基本面、新聞；畫面上看不到 `chip_distribution_missing`、`realtime_provider_fallback`、`storage.get_analysis_context`；打開「進階：來源與診斷碼」後才看得到。
5. 切到另一份報告，摘要列回到收合。
6. 介面 zh-TW + 報告 en：摘要列為 `Data: 3 OK · 2 limited · 1 unavailable`；介面 zh-TW + 報告 ko：摘要列為韓文。
7. 設定提醒（以攔截 setup status 模擬 `is_complete=false`、缺 `llm_primary`）：1440 為單行，文字「設定未完成：缺少 LLM 主渠道」、「前往設定」；390 顯示完整的「缺少 LLM 主渠道」（最多兩行、不截斷缺項名稱）與「前往設定」；點擊前往 `/settings?category=ai_model` 且設定頁停在 AI 模型分類；按關閉後提醒消失、焦點落在報告捲動區；同分頁內切到設定再回首頁仍不出現；開新分頁時再出現。
8. `cd apps/dsa-web && npm run i18n:zh-tw -- --check && npm run lint && npm run build && npx vitest run` 全數通過。

**範圍內**：上述兩個元件、`ReportSummary` 的排列順序、文案與測試、`docs/CHANGELOG.md` 一行 `[改进]`。**範圍外**：後端、API、`ReportDiagnostics`、設定頁、側欄、全站色票。

## Risks / Trade-offs

- [美股籌碼在後端修正前仍顯示「1 項未取得」] → 色調由 `dataQuality.level` 決定，PLTR 為中性；後端設定 `chip_not_supported` 後自動轉成「不適用」，已列為需後端配合。
- [摘要列移到頂部後，概覽區往下約 60px（估計：收合列 40px + `space-y-5` 20px，以改版後 1440×900 截圖量測確認）] → 換來的是首屏可見資料品質；舊卡片（118px）同時從下方移除，報告總高度下降。
- [sessionStorage 關閉在每個新分頁重置，常開多分頁的使用者會反覆看到] → 單行中性樣式的打擾成本低；使用者已確認接受此取捨（選項 A）。若日後要改為長期關閉並加側欄提示點，另開 change（側欄目前不持有 setup status）。
- [`role="alert"` 改 `role="status"` 後，螢幕報讀器不會主動中斷播報] → 設定未完成並非即時錯誤；分析時的實際錯誤仍由既有錯誤提示處理。
- [新增 ko 文案由非母語撰寫] → 沿用該元件既有 ko 用語（예: 미수집 對應既有 수집 실패），PR 中標註請 ko 使用者複核。

## Migration Plan

純前端、無資料遷移。回滾：還原 `AnalysisContextSummary.tsx`、`ReportSummary.tsx`、`HomePage.tsx`、兩個文案來源與產生檔，刪除 `apps/dsa-web/src/components/home/`。sessionStorage 鍵 `dsa.setupReminder.dismissed` 在回滾後無人讀取，無副作用。

## Open Questions

- 美股行情預期性 fallback 的標記方式（新狀態、或 `fallback` 加特定 warning code）待後端決定；前端屆時只需把該標記對映到「正常」或「不適用」。
