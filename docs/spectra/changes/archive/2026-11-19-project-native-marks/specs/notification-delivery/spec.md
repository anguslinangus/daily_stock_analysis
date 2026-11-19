## ADDED Requirements

### Requirement: Push text uses native marks instead of emoji

Every push text produced by `NotificationService` (single stock, dashboard, daily, WeChat dashboard and summary, brief, aggregate, stock summary, simple alert), by `report_renderer` with `templates/report_markdown.j2`, `templates/report_wechat.j2`, and `templates/report_brief.j2`, by the merged push in `main.py`, by price and volume alerts in `src/agent/events.py`, and by every sender's title or subject in `src/notification_sender/` SHALL contain no character matched by `src.report_marks.EMOJI_RE`. State SHALL be shown with the native marks of the web `StatusMark`: `■` pass, `□` check, `◆` fail, each followed by its localized label (zh 通过/待查/不符, zh-TW 通過/待查/不符, en Pass/Check/Fail, ko 통과/확인 필요/불일치); an item without a state SHALL show no mark. Marks SHALL be used only for checklist items and the price bias status. Signal levels SHALL be shown as the localized signal word in full-width brackets (`【减仓】`; English `[Reduce]`), the buy/watch/sell count line SHALL read `买入 N · 观望 N · 卖出 N` in the report language, headings SHALL carry no prefix symbol, yes/no values SHALL be words, and price changes SHALL be signed numbers. Checklist lines SHALL be rendered from `parse_checklist_item` state, never by echoing the raw item prefix, so legacy emoji, native marks, and word prefixes in stored or new LLM output produce identical push text.

#### Scenario: Reduce signal dashboard

- **WHEN** `generate_dashboard_report` renders the reduce-signal sample (`operation_advice` 减仓, checklist `["❌ 检查项1：多头排列", "✅ 检查项2：乖离率合理", "⚠️ 检查项3：量能配合"]`, `bias_status` 安全) in zh
- **THEN** the output contains `【减仓】`, the lines `- ◆ 不符 多头排列`, `- ■ 通过 乖离率合理`, `- □ 待查 量能配合`, the bias cell `■ 安全`, and no character matched by `EMOJI_RE`

#### Scenario: Prefix-independent rendering

- **WHEN** the same sample is rendered three times with checklist prefixes written as legacy emoji, as `◆`/`■`/`□`, and as 不符/通过/待查 words
- **THEN** the three push texts are identical for every renderer

#### Scenario: Sender titles

- **WHEN** the email, Pushover, ntfy, Gotify, PushPlus, ServerChan3 and custom webhook senders build their title or subject for 2026-01-02
- **THEN** each title is plain text such as `股票智能分析报告 - 2026-01-02` with no emoji

### Requirement: Push output is locked by reviewed golden files

`tests/test_push_golden_output.py` SHALL compare the timestamp-normalized output of `generate_single_stock_report`, `generate_dashboard_report`, `generate_daily_report`, `generate_wechat_dashboard`, `generate_wechat_summary`, `generate_brief_report`, and `report_renderer.render` for the markdown, wechat, and brief templates against files in `tests/fixtures/push_golden/`, with markdown-template goldens for zh, zh-TW, and en. Golden files SHALL be rewritten only when `UPDATE_PUSH_GOLDEN=1` is set. The byte-digest test `tests/test_notification_output_unchanged.py` SHALL be removed.

#### Scenario: Unreviewed format drift

- **WHEN** a renderer's output changes and `UPDATE_PUSH_GOLDEN` is not set
- **THEN** the golden test fails and prints a unified diff between the golden file and the new output

### Requirement: Paging and plain-text conversion markers are plain text

Split messages SHALL end each part with the page marker `({i}/{n})` on its own paragraph, and `PAGE_MARKER_SAFE_BYTES` and `PAGE_MARKER_SAFE_LEN` SHALL reserve exactly the size of the longest marker `(9999/9999)` plus its two leading newlines. `format_feishu_markdown` SHALL convert a Markdown quote line to `「{quote}」` and SHALL not add any emoji; the Feishu file-content header SHALL carry no emoji.

#### Scenario: Page marker budget

- **WHEN** a message is split into 3 parts for a byte-limited channel
- **THEN** each part ends with `(1/3)`, `(2/3)`, `(3/3)` respectively and no part exceeds the channel byte limit
