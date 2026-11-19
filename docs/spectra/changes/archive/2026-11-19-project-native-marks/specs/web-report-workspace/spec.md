## ADDED Requirements

### Requirement: Native mark prefixes are parsed like status emoji

The web checklist parser `parseChecklistItem` and the Markdown plugin `remarkReportMarks` in `apps/dsa-web/src/utils/` SHALL treat a leading `■`, `□`, or `◆` (written as `\u{25A0}`, `\u{25A1}`, `\u{25C6}` escapes in source), optionally followed by the label 通过/通過/待查/不符/Pass/Check/Fail, as the states pass, check, and fail, exactly as they treat ✅, ⚠️, and ❌, and SHALL also accept the word prefixes alone. In Markdown, a native mark SHALL become a `StatusMark` only when it starts a list item or paragraph; elsewhere the character is kept as text. The decision signal view (`DecisionSignalDisplay`) SHALL render watch conditions through the same parser, showing a labelled `StatusMark` and the stripped body, so neither legacy emoji nor native mark characters are printed raw.

#### Scenario: New-format checklist on the plan tab

- **WHEN** the selected report's checklist is `["◆ 檢查項1：多頭排列", "■ 檢查項2：乖離率合理", "□ 檢查項3：量能配合"]`
- **THEN** the plan tab shows 不符 多頭排列, 通過 乖離率合理, 待查 量能配合 with `data-status` fail, pass, check, and no ■, □, or ◆ character is visible

#### Scenario: Decision signal watch conditions

- **WHEN** a decision signal's watch conditions are `["✅ 检查项1：多头排列", "□ 检查项2：量能配合"]`
- **THEN** the view shows a pass mark with 多头排列 and a check mark with 量能配合, and its text contains no ✅ or □

### Requirement: Share poster carries no glyph icons or emoji

The share poster HTML built by `src/share_image.py` SHALL render section headings as text only, without the glyph icons ◎, ▥, ⌁, ✓, ✦, or !. Checklist and plan items SHALL have their leading state removed through `parse_checklist_item`. Market index colors SHALL be derived from the sign of the change and `MARKET_REVIEW_COLOR_SCHEME`; legacy 🟢/🔴 markers in stored market review Markdown SHALL still be honoured, matched through escape sequences.

#### Scenario: Poster without markers

- **WHEN** a poster is built from a market review whose index row reads `+1.23%` with no colored marker under `MARKET_REVIEW_COLOR_SCHEME=green_up`
- **THEN** the index value uses the positive (green) tone and the poster HTML contains no character matched by `EMOJI_RE` and no section icon element
