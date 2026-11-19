## MODIFIED Requirements

### Requirement: WCAG AA contrast for theme tokens

In each theme, foreground, secondary, and muted text tokens SHALL have a contrast ratio of at least 4.5:1 against `--background`, `--card`, and `--hover`. `--foreground` and `--secondary-text` SHALL also have at least 4.5:1 against `--pressed`, because a pressed control keeps its label. `--primary-foreground` SHALL have at least 4.5:1 against `--primary`, `--primary-hover`, and `--primary-active`. `--primary-text` SHALL have at least 4.5:1 against `--card`, `--hover`, and `--primary-subtle`. `--background` SHALL have at least 4.5:1 against `--foreground`, because the inverse primary button draws background-colored text on a foreground-colored fill. `--success`, `--warning`, `--destructive`, `--market-up`, and `--market-down` SHALL each have at least 4.5:1 against `--card`, `--background`, and `--hover`, because signed figures and status text appear on selected rows. `--input` (form control boundaries and the hover outline of selectable rows) SHALL have at least 3:1 against `--card` and `--background`. `--ring` SHALL have at least 3:1 against `--background`, `--card`, and `--hover`. The token test SHALL compute these ratios from the HSL values in `apps/dsa-web/src/index.css` using the WCAG 2.x relative luminance formula.

#### Scenario: Muted text passes in night theme

- **WHEN** the token test computes `--muted-text` against `--hover` in the night theme
- **THEN** the ratio is at least 4.5:1

##### Example: Selected computed ratios

| Pair | Night | Day |
| ---- | ----- | --- |
| `--foreground` / `--card` | 17.27 | 18.89 |
| `--muted-text` / `--hover` | 4.61 | 4.61 |
| `--secondary-text` / `--pressed` | 4.99 | 5.07 |
| `--foreground` / `--pressed` | 11.40 | 12.76 |
| `--market-down` (red) / `--hover` | 4.61 | 4.78 |
| `--market-up` (green) / `--hover` | 5.36 | 4.77 |
| `--ring` / `--hover` | 3.94 | 3.89 |
| `--input` / `--card` | 3.90 | 3.61 |

#### Scenario: A token edit that breaks contrast fails the test

- **WHEN** a contributor changes the day `--input` to `240 3% 70%`
- **THEN** the token test fails because the ratio against `--background` drops below 3:1

#### Scenario: Status text on a selected row

- **WHEN** the token test computes the day `--destructive` against the day `--hover`
- **THEN** the ratio is at least 4.5:1

---

### Requirement: Market direction and status colors are separate tokens

The theme SHALL define `--market-up` and `--market-down` for signed financial values, separately from `--success`, `--warning`, and `--destructive` for system status. The web app SHALL use green-up, red-down coloring: `--market-up` SHALL be a green hue (130–160 degrees) and `--market-down` SHALL be a red hue (350–10 degrees) in both themes. Every colored signed price, change percentage, return, profit and loss, and up/down indicator SHALL use `--market-up` for positive values and `--market-down` for negative values; this covers the report overview change, the stock history trend drawer change, the screening hotspot leading-strength label, the backtest actual return column, the portfolio unrealized profit and loss amount and percentage, and the decision signal timeline bullish and defensive points. Zero or missing values SHALL NOT be colored with either market token. System status indicators (success and failure icons, win and loss counts, stop-loss and target-price labels, hit and miss rates) SHALL keep `--success` and `--destructive`. Values that are uncolored before this change SHALL remain uncolored.

#### Scenario: PLTR negative change renders red

- **WHEN** the PLTR report with a change of `-2.09%` is shown in either theme
- **THEN** the change text's computed color equals `--market-down` and its hue is within 350–10 degrees

#### Scenario: Positive change renders green

- **WHEN** the report overview renders a change percentage of `1.5`
- **THEN** the change text's color is `hsl(var(--market-up))` and the computed hue is within 130–160 degrees

#### Scenario: Zero change is uncolored

- **WHEN** the report overview renders a change percentage of `0`
- **THEN** the change text has no market color applied

#### Scenario: Backtest and portfolio use market tokens

- **WHEN** the backtest table shows an actual return of `+3.2%` and the portfolio table shows an unrealized profit and loss of `-120`
- **THEN** the return cell uses `--market-up` and the profit and loss cell uses `--market-down`

##### Example: Market token values

| Theme | `--market-up` (green) | `--market-down` (red) | up / card | down / card | up / hover | down / hover |
| ----- | --------------------- | --------------------- | --------- | ----------- | ---------- | ------------ |
| night | `153 48% 47%` | `350 73% 66%` | 7.06 | 6.08 | 5.36 | 4.61 |
| day   | `152 71% 25%` | `352 64% 43%` | 6.37 | 6.37 | 4.77 | 4.78 |

---

### Requirement: Status badges stay readable on hovered rows

The shared `Badge` component SHALL draw no background fill in any variant. The `success`, `warning`, and `danger` variants SHALL use the status token as text color with a 1px border of the same token at 40% opacity; the `default`, `info`, and `history` variants SHALL use `--secondary-text` text with a 1px `--input` border. Badge corners SHALL be 2px. In both themes, the text color of every variant SHALL have a contrast ratio of at least 4.5:1 against `--card` and against `--hover`, so a badge stays readable on a hovered or selected row.

#### Scenario: Danger badge on a hovered day row

- **WHEN** the token test computes the contrast of the day `--destructive` against the day `--hover`
- **THEN** the ratio is at least 4.5:1

##### Example: Measured contrast of badge text (interaction-feedback token values)

| Theme | Variant | Against `--hover` | Against `--card` |
| ----- | ------- | ----------------- | ---------------- |
| day | success | 4.77 | 6.37 |
| day | warning | 4.73 | 6.31 |
| day | danger | 4.78 | 6.37 |
| night | success | 5.36 | 7.06 |
| night | warning | 6.36 | 8.38 |
| night | danger | 4.61 | 6.08 |

## ADDED Requirements

### Requirement: Hover and pressed surface steps

Both the `:root` (day) and `.dark` (night) blocks of `apps/dsa-web/src/index.css` SHALL define `--hover` and a new `--pressed` token as neutral HSL triplets (saturation at most 8%). `--hover` SHALL differ from `--popover` and from `--elevated` in each theme. Computed with the WCAG 2.x relative luminance formula, the contrast ratio between `--hover` and each of `--card`, `--background`, and `--popover` SHALL be at least 1.2 in each theme; between `--hover` and `--elevated` it SHALL be at least 1.1; and between `--pressed` and `--hover` it SHALL be at least 1.1. The `--pressed` step SHALL lie on the far side of `--hover` from `--card` (lighter than `--hover` at night, darker than `--hover` by day), so pressing reads as a deeper version of hovering. `apps/dsa-web/tests/theme-palette-tokens.test.ts` SHALL assert these thresholds and SHALL fail when any of them is broken.

#### Scenario: Night hover is visible on every surface

- **WHEN** the token test computes the night `--hover` against `--card`, `--background`, and `--popover`
- **THEN** each ratio is at least 1.2

#### Scenario: Equal hover and popover fails

- **WHEN** a contributor sets the night `--popover` to the same triplet as the night `--hover`
- **THEN** the token test fails and names `--hover` and `--popover`

##### Example: Interaction token values and steps

| Theme | `--hover` | `--pressed` | `--popover` | `--elevated` | hover / card | hover / background | hover / popover | pressed / hover |
| ----- | --------- | ----------- | ----------- | ------------ | ------------ | ------------------ | --------------- | --------------- |
| night | `240 4% 17%` | `240 4% 21%` | `240 4% 10%` | `240 4% 13%` | 1.32 | 1.26 | 1.23 | 1.15 |
| day | `240 6% 88%` | `240 6% 84%` | `0 0% 100%` | `0 0% 100%` | 1.33 | 1.22 | 1.33 | 1.11 |

---

### Requirement: Pointer cursor on every interactive control

The base layer of `apps/dsa-web/src/index.css` SHALL set `cursor: pointer` on enabled `button`, `[role="button"]`, `[role="tab"]`, `[role="menuitem"]`, `[role="menuitemradio"]`, `[role="option"]`, `[role="switch"]`, `summary`, `select`, `a[href]`, and `label` elements that contain a checkbox or radio input, and SHALL set `cursor: not-allowed` on the same elements when they are `:disabled` or `[aria-disabled="true"]`. The plot area of the report K-line chart SHALL use `cursor: crosshair`. No component SHALL override these with `cursor: default` or `cursor: auto` on an enabled control.

#### Scenario: Every enabled control shows a pointer

- **WHEN** the measurement script `.claude/reviews/ux-test/20261119/raw/audit.js` runs on each workbench route at 1440×900 in both themes
- **THEN** every enabled element it reports that is not a text field (`input` of a text-like type or `textarea`) has `cursor` equal to `pointer`, except the K-line plot area whose cursor is `crosshair`

#### Scenario: Disabled control shows not-allowed

- **WHEN** the 分析 button on the home route is disabled because the stock code field is empty
- **THEN** its computed `cursor` is `not-allowed`

---

### Requirement: Shared controls give hover, pressed, and focus feedback

Every variant of the shared `Button` component (`primary`, `secondary`, `outline`, `ghost`, `danger`, `danger-subtle`) and the shell top-bar slot button class (`SHELL_SLOT_BUTTON_CLASS`) SHALL change its appearance on hover, on press, and on keyboard focus, using only background, border, and text color, the 2px focus outline, and opacity: neutral variants SHALL show a `--hover` background on hover and a `--pressed` background with a `--foreground` border at 40% opacity while pressed; `primary` and `danger` SHALL step their fill on hover and step it further while pressed. Pressed styles SHALL use the `:active` pseudo-class without a hover media query, so they also appear on touch screens where hover never applies. Keyboard focus on these controls SHALL use the global 2px `--ring` outline; `SHELL_SLOT_BUTTON_CLASS` SHALL NOT replace it with a 1px ring. Text links SHALL underline on hover and keep their color, instead of changing to a lower-contrast color. Hover and pressed states SHALL NOT use `transform`, `box-shadow` other than an `inset` 1px line, `backdrop-filter`, or a `--primary` fill.

#### Scenario: Pressing an outline button on a phone

- **WHEN** the 加入自選 outline button is pressed at 390×844 with touch emulation in the night theme
- **THEN** while pressed its computed background equals `--pressed`, and its computed `transform` is `none`

#### Scenario: Shell slot focus uses the global outline

- **WHEN** the 介面語言 top-bar button receives keyboard focus
- **THEN** its computed outline is 2px solid `--ring` and its computed `box-shadow` is `none`

#### Scenario: Screening refresh link on hover

- **WHEN** the pointer hovers the 重新整理 text link on `/screening`
- **THEN** its computed `text-decoration-line` is `underline` and its color is unchanged from rest

---

### Requirement: Hover is distinct from selection

Selectable items — list rows that drive a detail view (the home history, stock bar, and watchlist rows), the settings category list at 1024px and above, the screening hotspot rows, selected tool-table rows, and toggle buttons that carry `aria-pressed` (for example the backtest 強制重跑 and 1 日驗證 toggles) — SHALL mark selection with a `--hover` background plus a 1px `--primary` line on one edge, and SHALL mark hover on an unselected item with a 1px `--input` outline (an `inset` 1px line or a border-color change) while the background stays at its rest color. Hovering a selected item SHALL NOT change its appearance. An unselected hovered item and a selected item SHALL therefore never share the same background color.

#### Scenario: Hovered history row differs from the selected row

- **WHEN** the history list shows PLTR selected and the pointer hovers the unselected AAPL row in either theme
- **THEN** the AAPL row's background equals `--card` and it shows a 1px `--input` outline, and the PLTR row's background equals `--hover` with a 1px `--primary` left edge

#### Scenario: Pressed backtest toggle

- **WHEN** the backtest 強制重跑 toggle has `aria-pressed="true"` and the 1 日驗證 toggle is unpressed and hovered
- **THEN** the pressed toggle's background equals `--hover` and the hovered toggle's background does not equal `--hover`

---

### Requirement: Underline tabs share one interaction style

Every underline tab group — the report tabs, the home 歷史／自選／今日 switch, the `/usage` period switch, the K-line range switch, and the settings category tabs below 1024px — SHALL render through the shared `UnderlineTabs` component in `apps/dsa-web/src/components/common/UnderlineTabs.tsx`. An unselected tab SHALL use `--secondary-text`; on hover its text SHALL become `--foreground` and a 1px `--input` underline SHALL appear; while pressed it SHALL show a `--pressed` background; the selected tab SHALL use `--foreground` text and a 1px `--primary` underline. Tabs SHALL be ARIA tabs (`role="tablist"`, `role="tab"`, `aria-selected`) or, when they filter rather than switch panels, buttons with `aria-pressed`; arrow keys SHALL move between tabs. Below 768px every tab SHALL be at least 44px tall and 44px wide.

#### Scenario: Hovering an unselected report tab

- **WHEN** the pointer hovers the unselected 新聞 report tab
- **THEN** its text color equals `--foreground` and its bottom edge shows a 1px `--input` line, while the selected tab keeps its 1px `--primary` line

#### Scenario: Report tab width on a phone

- **WHEN** the report tabs render at 390×844
- **THEN** every tab's bounding box is at least 44px wide and 44px tall

---

### Requirement: Disabled controls show why

A `Button` that is disabled for a reason the user can fix SHALL receive that reason through a `disabledReason` prop; the button SHALL then render the reason as visible 12px `--muted-text` text next to or below the button, SHALL reference it with `aria-describedby`, and SHALL keep the `disabled` attribute. Disabled buttons SHALL NOT use `pointer-events: none`, so the `not-allowed` cursor shows. Disabled controls SHALL stay legible: their label contrast against the surface SHALL be at least 3:1. The reason text SHALL come from `uiText` keys. This applies at least to: the home 分析 button, the `/portfolio` 提交交易, 提交資金流水, 提交公司行動, 解析檔案, and 提交匯入 buttons, the `/decision-signals` 查詢時間線 and 檢視股票 buttons, and the `/settings` 儲存 AI 設定 button.

#### Scenario: Empty stock code on home

- **WHEN** the home stock code field is empty
- **THEN** the 分析 button is disabled, its `aria-describedby` points to visible text that says a stock code is required, and its computed `pointer-events` is not `none`

---

### Requirement: Pending controls keep their width

While a `Button` is loading (`isLoading`), it SHALL keep the width it had at rest, or the width of its loading label if that is wider, for the whole pending period: the rest label and the loading label SHALL occupy the same grid cell so the wider one sets the width. The loading label SHALL name the action in progress (for example 加入中… for 加入自選, 送出中… for 分析) instead of the generic 處理中..., through `loadingText` and `uiText` keys. The button SHALL set `aria-busy="true"` while loading.

#### Scenario: Add to watchlist does not shift the price block

- **WHEN** 加入自選 is activated on the report header and the request is pending
- **THEN** the button's width equals its width at rest within 0.5px, the label reads 加入中…, and the price block next to it does not move

---

### Requirement: Touch targets at phone widths

Below 768px, every `Button` size, the shell top-bar slot buttons, drawer close buttons, underline tabs, and checkbox labels in the `/portfolio` and `/settings` lists SHALL present a hit area at least 44px tall and 44px wide; a checkbox whose box is smaller SHALL extend its hit area through its label or padding without changing the visible box size.

#### Scenario: Phone hit areas on home and the More drawer

- **WHEN** the home route and the 更多 drawer render at 390×844
- **THEN** the 加入自選 and 分享 buttons, every report tab, and the drawer close button each have a bounding box at least 44px tall and 44px wide

---

### Requirement: Interaction feedback governance guard

`apps/dsa-web/tests/ui_governance.test.ts` SHALL fail when: the base layer of `index.css` lacks the pointer cursor rule or the `not-allowed` rule of the pointer-cursor requirement; any `Button` variant style or `SHELL_SLOT_BUTTON_CLASS` lacks an `active:` background or border utility; any application source file under `apps/dsa-web/src` combines a `disabled:` variant with `pointer-events-none` on a button; any application source sets `cursor-default` or `cursor-auto` on an element with an `onClick` handler; an `index.css` rule for a selectable-item class (one whose name contains `item`, `row`, or `category` and that has a `-selected` or `[aria-pressed="true"]` sibling rule) sets the same background on `:hover` as on its selected rule; or a `role="tab"` element is rendered outside `UnderlineTabs`. The guard SHALL report each violation with its file and line, and SHALL NOT carry a list of known violations.

#### Scenario: A button that blocks its cursor

- **WHEN** a component adds a button with the classes `disabled:pointer-events-none disabled:opacity-50`
- **THEN** the governance test fails and names that file and line

#### Scenario: Hover painted like selection

- **WHEN** `index.css` sets `.home-history-item:hover { background: hsl(var(--hover)); }` while `.home-history-item-selected` also uses `--hover`
- **THEN** the governance test fails and names the `:hover` rule
