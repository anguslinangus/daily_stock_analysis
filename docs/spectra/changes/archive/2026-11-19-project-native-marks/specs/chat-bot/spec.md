## ADDED Requirements

### Requirement: Bot replies carry no emoji

Every reply built under `bot/` (command replies, help, status, strategy list, history, errors from `BotResponse`) SHALL contain no character matched by `src.report_marks.EMOJI_RE`. Status values SHALL be words (已启用/未启用 in the bot's language); the active strategy marker SHALL be the text （启用中）; error replies SHALL start with the word 错误： instead of a symbol; history roles SHALL read 用户 and 助手; section headings SHALL be bold text without prefix symbols. When a bot reply embeds report text produced by the analyzer, checklist states SHALL use the native marks defined by the notification-delivery capability.

#### Scenario: Status command

- **WHEN** `/status` runs with AI configured and one notification channel disabled
- **THEN** the reply lists the AI service as 已启用 and the channel as 未启用 and contains no emoji

#### Scenario: Error reply

- **WHEN** `BotResponse.error_response("参数缺失")` is built
- **THEN** its text is `错误：参数缺失`
