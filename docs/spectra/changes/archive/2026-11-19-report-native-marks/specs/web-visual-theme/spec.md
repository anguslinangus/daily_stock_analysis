## ADDED Requirements

### Requirement: No emoji or icon tiles in application source

Application source under `apps/dsa-web/src` (every `.ts` and `.tsx` file except files under `__tests__` and `*.test.*`, including `*.generated.ts`, plus `index.css`) SHALL contain no literal emoji: no character matched by the renderer's `EMOJI_PATTERN` (`\p{Extended_Pictographic}` and the Dingbats block U+2700–U+27BF, for example ✅ ❌ ⚠ ✕ ✓, and regional-indicator flags), excluding text symbols such as © ® ™, the arrows block, circled digits and U+2794–U+27BF. Code that must recognize such characters in backend or LLM text SHALL write them as `\u{…}` escapes and SHALL keep them in `apps/dsa-web/src/utils/reportMarks.ts`; an emoji escape (`\u{1F…}`, `\u{26…}`, `\u{27…}`, or a U+D83C–U+D83E surrogate) anywhere else is a violation. UI text sources (`src/i18n/uiText.ts`, `src/locales/*.ts`) are covered by the same rule. Application source SHALL also contain no icon tile: an element whose class list (all string literals of one `className={…}` or `cn(…)` expression, across lines) combines a fixed square size (`h-N w-N` with equal N including arbitrary values, or `size-N`), centered content (`items-center` and `justify-center`, or `place-items-center`), and an unprefixed translucent status or selection background (`bg-success/N`, `bg-warning/N`, `bg-danger/N`, `bg-destructive/N`, `bg-primary/N`, `bg-market-up/N`, `bg-market-down/N`, with numeric or arbitrary opacity, or an arbitrary `bg-[…--success…/…]` value). Interaction-state prefixes such as `hover:` and `active:` are outside this rule. `apps/dsa-web/tests/ui_governance.test.ts` SHALL enforce both rules app-wide with no allow-list, reporting each violation with its file path, line number, and the offending text, and SHALL include a deliberate-violation unit case for each rule.

#### Scenario: Emoji literal in a component

- **WHEN** a component under `src/components` contains the JSX text `✅ 通過`
- **THEN** the governance test fails and names that file, its line, and the character ✅

#### Scenario: Escaped matcher is allowed

- **WHEN** `src/utils/reportMarks.ts` declares the pass emoji as `'\u{2705}'`
- **THEN** the governance test passes

#### Scenario: Icon tile

- **WHEN** a component renders `<div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius)] bg-success/10">` around an icon
- **THEN** the governance test fails and names that file and line as an icon tile

#### Scenario: Hover tint on a close button

- **WHEN** a button's class list is `flex h-7 w-7 items-center justify-center hover:bg-warning/15`
- **THEN** the icon tile rule does not report it
