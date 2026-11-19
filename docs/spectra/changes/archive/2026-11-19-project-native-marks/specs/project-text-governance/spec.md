## Purpose

Keep emoji out of everything the project ships outside the web app: backend runtime text, bot replies, command-line and log output, prompts, templates, desktop app, product documentation, and GitHub workflow messages. It complements the web governance guard so the whole repository shares one rule for what counts as an emoji.

## ADDED Requirements

### Requirement: One backend emoji matcher

`src/report_marks.py` SHALL expose `EMOJI_RE`, compiled with the standard `re` module from explicit code-point ranges, matching Unicode Extended_Pictographic characters, Dingbats U+2700–U+27BF, regional-indicator flags, keycap sequences, ZWJ joins, and their variation selectors, and excluding the same text symbols the web `EMOJI_PATTERN` excludes (©, ®, ™, ‼, ⁉, ℹ, ⌚, ⌛, arrows U+2190–U+21FF, circled digits, U+2794–U+27BF, ⤴, ⤵, ⬅–⬇, ▪, ▫, ▶, ◀, 〰, 〽, ㊗, ㊙). The native marks ■, □, ◆ and the bullets • and · SHALL NOT match. When the `regex` package is importable, a test SHALL confirm every Extended_Pictographic code point outside the exclusions matches `EMOJI_RE`.

#### Scenario: Matcher boundaries

- **WHEN** `EMOJI_RE` is applied to each character in the example table
- **THEN** it matches exactly as listed

##### Example: characters

| Character | Matches |
| --------- | ------- |
| 🚀 | yes |
| ✅ | yes |
| ✓ | yes |
| 🇺🇸 | yes |
| ■ | no |
| □ | no |
| ◆ | no |
| © | no |
| → | no |
| • | no |

### Requirement: Repository emoji governance guard

`tests/test_no_emoji_governance.py` SHALL fail when any git-tracked text file under `src/`, `bot/`, `api/`, `data_provider/`, `templates/`, `scripts/`, `strategies/`, `apps/dsa-desktop/` (excluding `package-lock.json`), `docs/` (excluding `docs/CHANGELOG.md` and `docs/spectra/`), `.github/`, `README.md`, or a repository-root `*.py` file contains a literal character matched by `EMOJI_RE`, and SHALL report each hit as `path:line character`. Escape sequences such as `"\U0001F680"` SHALL NOT be reported. The guard SHALL keep an `ALLOWLIST` mapping of path to reason, and a separate test SHALL assert that the allowlist is empty.

#### Scenario: Literal emoji in a bot command

- **WHEN** a tracked file `bot/commands/example.py` contains the line `reply = "🚀 started"`
- **THEN** the guard fails and lists `bot/commands/example.py:<line> 🚀`

#### Scenario: Escaped legacy emoji

- **WHEN** `src/report_marks.py` maps `"✅"` to pass
- **THEN** the guard does not report it

### Requirement: Command-line and log output is plain text

Command-line scripts and log lines in scope of the guard SHALL express status in words: `scripts/check_env.py` SHALL print 已配置 / 未配置 and the level words 错误 / 警告 / 信息 instead of ✓, ✗, ⚠; `scripts/test.sh` SHALL print PASS / FAIL; log messages SHALL carry no emoji.

#### Scenario: Environment check

- **WHEN** `scripts/check_env.py` reports a configured Tushare token and a missing Gemini key
- **THEN** the lines read `Tushare Token: 已配置` and `Gemini API Key: 未配置` with no ✓ or ✗
