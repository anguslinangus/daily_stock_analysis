## ADDED Requirements

### Requirement: Market review output without emoji

The market review SHALL produce titles, tables, and prompts without emoji. The localized titles in `src/core/market_review.py` (`root_title`, `push_title` for zh, en, ko) SHALL be plain text such as `# 大盘复盘` and `大盘复盘`. The index tables built by `MarketAnalyzer` SHALL show index change as a signed percentage without a colored marker, independent of `MARKET_REVIEW_COLOR_SCHEME`. The market review prompts (Chinese and English) SHALL instruct the model not to use emoji or decorative symbols in headings or body, replacing the current instruction that allows one emoji per heading. `main.py` SHALL treat a body that already starts with either the new plain title or the legacy title `# 🎯 大盘复盘` / `# 🎯 Market Review` (matched through escape sequences) as titled and SHALL NOT prepend a second title. The merged push headings in `main.py` (大盘复盘, 个股决策仪表盘) SHALL carry no emoji.

#### Scenario: Index change cell

- **WHEN** the index table is built for an index with `change_pct` 1.23 and another with -0.45 under `MARKET_REVIEW_COLOR_SCHEME=red_up`
- **THEN** the cells read `+1.23%` and `-0.45%` with no 🟢, 🔴, or ⚪

#### Scenario: Legacy title is not duplicated

- **WHEN** the LLM body starts with `# 🎯 大盘复盘`
- **THEN** the saved and pushed review keeps one title line
