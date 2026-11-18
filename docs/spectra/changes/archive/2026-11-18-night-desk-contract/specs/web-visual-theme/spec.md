## MODIFIED Requirements

### Requirement: No glow or decorative gradients

Rendered views SHALL NOT use glow effects: no box-shadow, drop-shadow, or blurred element whose color has an RGB channel spread of 40 or more. Rendered views SHALL NOT use gradients on backgrounds, buttons, cards, borders, or text. Rendered views SHALL NOT use translucent blurred surfaces: no element SHALL have a computed `backdrop-filter` other than `none`, and the application source under `apps/dsa-web/src` SHALL NOT contain `backdrop-blur` or `backdrop-filter`. Cards, panels, list rows, and controls at rest and on hover SHALL NOT cast a shadow and SHALL NOT move (no `transform` on hover); they SHALL be separated from the page by one lightness step and a 1px `--border` edge. Shadows SHALL be limited to floating elements (menus, popovers, tooltips, dialogs, drawers, the autocomplete list, the mobile tab bar sheet) and SHALL use black with low opacity. The Tailwind configuration SHALL NOT define a `boxShadow` token, and `index.css` SHALL NOT define a shadow custom property for resting surfaces (`--shadow-soft-card`, `--shadow-soft-card-strong`, `--home-panel-shadow`, `--terminal-card-shadow`, and similar). The application source under `apps/dsa-web/src`, excluding test files and the `:root` and `.dark` token blocks of `index.css`, SHALL NOT contain the legacy names or literals `cyan`, `purple`, `violet`, `fuchsia`, `indigo`, `glow`, `bg-gradient`, `primary-gradient`, `drop-shadow-[`, `rgba(0, 212, 255`, `#00d4ff`, `#a855f7`, `hsl(247 84%`, `hsl(190 100%`, or `hsl(193 100%`, nor quoted hex color literals; `apps/dsa-web/tests/ui_governance.test.ts` SHALL enforce this together with the `backdrop-blur` and `backdrop-filter` ban.

#### Scenario: Settings view has no gradient, glow, or blur

- **WHEN** the settings view is rendered in either theme
- **THEN** no element's computed `background-image` contains `gradient`, no element's computed `box-shadow` contains a color with an RGB channel spread of 40 or more, and no element's computed `backdrop-filter` is other than `none`

#### Scenario: Reintroducing a glow class fails governance

- **WHEN** a source file under `apps/dsa-web/src` adds the class `shadow-glow-cyan`
- **THEN** the governance test fails and names that file

#### Scenario: Reintroducing a blur class fails governance

- **WHEN** a source file under `apps/dsa-web/src` adds the class `backdrop-blur-sm`
- **THEN** the governance test fails and names that file and line

#### Scenario: Hovered report card does not lift

- **WHEN** the pointer hovers a hoverable `Card` in the report overview in either theme
- **THEN** the card's computed `transform` is `none` and its computed `box-shadow` is `none`

---

### Requirement: Selection hue limited to selection lines, focus, links, and the main data series

The selection hue (`--primary`) SHALL be used only for: the 1px line that marks the current navigation item, tab, range, or selected row; the focus indicator; text links; and the main data series of a chart. On every route of the workbench (the shell, `/`, `/chat`, `/screening`, `/portfolio`, `/decision-signals`, `/backtest`, `/alerts`, `/data`, `/usage`, `/settings`, the login screen, the not-found screen, and the route error screen), in every state (including no data, loaded data, a selected row, the 歷史趨勢 view of home, the run-flow view, and every open drawer, popover, menu, and dialog), no rendered element SHALL have a computed background color equal to `--primary` or `--primary-subtle`, or equal to `--primary` at any partial opacity, except the largest bar of the portfolio allocation list, which is that chart's main data series. A selection line SHALL be drawn either as a 1px border or as a 1px `::after` or `::before` pseudo-element whose background is `--primary`; such a line is not a background fill of the element. The selected option of the theme and language menus SHALL be marked by a check icon and `--foreground` text on a neutral background. The primary action of a view SHALL be an inverse neutral button whose background is `--foreground` and whose text is `--background`. Secondary and outline buttons SHALL use neutral tokens with a `--input` border; ghost buttons SHALL have no visible border at rest and SHALL show a `--input` border on hover. The `Button` component SHALL offer exactly the variants `primary`, `secondary`, `outline`, `ghost`, `danger`, and `danger-subtle`. The active navigation item SHALL use `--foreground` text, and its only accent SHALL be a 1px `--primary` line on the edge of the item.

#### Scenario: No accent fills on the home view

- **WHEN** the home view is rendered at 1440×900 in the night theme and in the day theme, once with no report, once with a stock report selected and the 分析選項 popover open, and once with the 歷史趨勢 view open and a record selected
- **THEN** zero elements have a computed background color equal to the resolved `--primary` or `--primary-subtle` color or to `--primary` at a partial opacity

#### Scenario: No accent fills on any route

- **WHEN** each route listed in this requirement is rendered at 1440×900 and 390×844 in both themes, with the theme menu open once on `/settings`
- **THEN** zero elements have a computed background color equal to `--primary`, `--primary-subtle`, or `--primary` at a partial opacity, apart from the largest bar of the portfolio allocation list

#### Scenario: Primary action is inverse neutral

- **WHEN** the Analyze button is rendered in either theme
- **THEN** its computed background color equals `--foreground` and its text color equals `--background`

#### Scenario: Active navigation item marked by a line

- **WHEN** the user is on the home route at 1440×900
- **THEN** the "首頁" rail item's text color equals `--foreground`, its background has an RGB channel spread under 40, and it shows a 1px line whose color equals `--primary`

#### Scenario: Legacy button variant rejected by the type checker

- **WHEN** a source file renders `<Button variant="settings-primary">`
- **THEN** `npm run build` fails with a type error naming that file

---

### Requirement: Night desk typography

The web workbench SHALL set text in Public Sans. The figures of the shell market clock and every numeric figure on every route of the workbench (prices, changes, open/high/low/close, volume, chart ticks and tooltip values, scores, confidences, key level values and distances, counts, dates and times, durations, quantities, money values, profit and loss, percentages, weights, ranks, and summary values) SHALL be set in IBM Plex Mono with `font-variant-numeric: tabular-nums` and SHALL carry the `data-figure` attribute, and the `font-mono` utility SHALL itself emit `tabular-nums`. Both Latin families SHALL be bundled with the application from local font files, and rendering a view SHALL NOT request any font from `fonts.googleapis.com` or `fonts.gstatic.com`. Traditional Chinese text SHALL fall back to system faces in the order PingFang TC, Microsoft JhengHei, Noto Sans TC, and the generic `sans-serif`, and the application SHALL NOT bundle a CJK font file. Body text SHALL be at least 13px (the current body size is 14px), and no visible text on any route SHALL be smaller than 11px.

#### Scenario: Figures use the mono face

- **WHEN** the report quote header shows the price `167.99`
- **THEN** the price element's computed `font-family` starts with `"IBM Plex Mono"` and its `font-variant-numeric` includes `tabular-nums`

#### Scenario: Research page figures use the mono face

- **WHEN** `/portfolio` shows a holding with market value 12,345.60 and `/decision-signals` shows a signal with confidence 64.5%
- **THEN** both figure elements carry `data-figure`, their computed `font-family` starts with `"IBM Plex Mono"`, their `font-variant-numeric` includes `tabular-nums`, and no text element on either route has a computed font size under 11px

#### Scenario: No external font requests

- **WHEN** the home view is loaded with network logging enabled
- **THEN** no request goes to `fonts.googleapis.com` or `fonts.gstatic.com`, and `document.fonts.check('13px "Public Sans"')` returns true after load

#### Scenario: CJK fallback order

- **WHEN** the computed `font-family` of the body text is read
- **THEN** it lists `Public Sans`, then `PingFang TC`, `Microsoft JhengHei`, `Noto Sans TC`, and ends with `sans-serif`

## ADDED Requirements

### Requirement: Signed and missing figures

Every negative figure shown on any route SHALL use the minus sign U+2212 (`−`) and every positive change SHALL carry `+`, produced by `formatSignedNumber` in `apps/dsa-web/src/utils/signedNumber.ts` or by a formatter built on it; a value that rounds to zero at its display precision SHALL show no sign. A change figure (price change, change percent, drawdown, profit and loss) SHALL take its color from `signedToneClass`: `--market-up` above zero, `--market-down` below zero, `--muted-text` at zero or when missing. Drawdown, which the risk API reports as a non-negative loss, SHALL be shown in the loss direction: it is negated before formatting and coloring, so a drawdown above zero reads with U+2212 in `--market-down`. A missing or not-applicable figure SHALL be shown as a single em dash `—` in `--muted-text` at the size of the surrounding label, never as `--` or `-`. Application source under `apps/dsa-web/src` outside tests SHALL NOT contain the string literal `'--'`, `"--"`, `'-'`, or `"-"` used as a display value.

#### Scenario: Portfolio drawdown is signed and colored

- **WHEN** `/portfolio` shows a current drawdown of 0.40 percent (the API reports drawdown as a non-negative loss)
- **THEN** the figure text is `−0.40%` with U+2212, its color equals `--market-down`, and it carries `data-figure`

#### Scenario: Missing weight shows an em dash

- **WHEN** `/portfolio` has no concentration data
- **THEN** the Top1 weight figure reads `—` in `--muted-text`

##### Example: Signed formatting

| Value | Decimals | Text | Tone class |
| ----- | -------- | ---- | ---------- |
| -0.4 | 2 | −0.40 | text-market-down |
| 1.234 | 2 | +1.23 | text-market-up |
| -0.004 | 2 | 0.00 | text-muted-text |
| null | 2 | — | text-muted-text |

---

### Requirement: Status badges stay readable on hovered rows

The shared `Badge` component SHALL draw no background fill in any variant. The `success`, `warning`, and `danger` variants SHALL use the status token as text color with a 1px border of the same token at 40% opacity; the `default`, `info`, and `history` variants SHALL use `--secondary-text` text with a 1px `--input` border. Badge corners SHALL be 2px. In both themes, the text color of every variant SHALL have a contrast ratio of at least 4.5:1 against `--card` and against `--hover`, so a badge stays readable on a hovered or selected row.

#### Scenario: Danger badge on a hovered day row

- **WHEN** the token test computes the contrast of the day `--destructive` against the day `--hover`
- **THEN** the ratio is at least 4.5:1

##### Example: Measured contrast of badge text (2026-11-18 token values)

| Theme | Variant | Against `--hover` | Against `--card` |
| ----- | ------- | ----------------- | ---------------- |
| day | success | 4.81 | 5.67 |
| day | warning | 5.06 | 5.96 |
| day | danger | 4.71 | 5.55 |
| night | success | 6.07 | 7.06 |
| night | warning | 7.20 | 8.38 |
| night | danger | 4.60 | 5.35 |

---

### Requirement: Legacy tokens, classes, and components removed

Every custom property declared in `apps/dsa-web/src/index.css` SHALL be referenced at least once, either through `var(<name>)` in `index.css` or by name in a `.ts` or `.tsx` file under `apps/dsa-web/src` or in `apps/dsa-web/tailwind.config.js`. Every class selector in `index.css` SHALL be used as a class name in a `.ts` or `.tsx` file under `apps/dsa-web/src`; a class whose name starts with a template-literal prefix found in source (for example `chat-progress-dot-${state}`) counts as used. Every key in the `zh` table of `apps/dsa-web/src/i18n/uiText.ts` SHALL be referenced from application source as a quoted literal or through a template-literal prefix. The names `--settings-`, `--chat-avatar-`, `--shell-sidebar-border`, `--nav-indicator-`, `--surface-1`, `--surface-2`, `--surface-3`, `--overlay-hover`, `--overlay-selected`, `shadow-soft-card`, `glass-card`, `glass-panel`, `terminal-card-hover`, `home-accent-`, and `dashboard-card` SHALL NOT appear in application source or `index.css`. The components `PageHeader`, `StatCard`, `Toolbar`, `Collapsible`, `ParticleBackground`, and `ReportStrategy` SHALL NOT exist. The governance test SHALL report each unused token, class, and key by name.

#### Scenario: Unused token reported

- **WHEN** the census helper is given an `index.css` that declares `--chat-avatar-ai-bg` and no file references it
- **THEN** it returns `--chat-avatar-ai-bg`

#### Scenario: Template-literal class counts as used

- **WHEN** the census helper is given `index.css` with `.chat-progress-dot-running` and a source file containing `` `chat-progress-dot-${state}` ``
- **THEN** it does not report `chat-progress-dot-running`

---

### Requirement: App-wide night desk governance guard

`apps/dsa-web/tests/ui_governance.test.ts` SHALL check every `.ts` and `.tsx` file under `apps/dsa-web/src` outside tests, with no per-page path list, and SHALL fail with `file:line match` for each of the following:

- a `bg-primary` utility (including `bg-primary/N` and `bg-primary-subtle`) that is not prefixed by `after:` or `before:`, except in `components/common/AllocationBarList.tsx`;
- `accent-primary`, `ring-primary`, or a `border-primary/N` tint;
- `rounded-xl`, `rounded-2xl`, `rounded-3xl`, or `rounded-[…]` other than `rounded-[var(--radius)]` and `rounded-[2px]`;
- `glass-card` or `glass-panel`;
- a resting shadow utility (`shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl`, `shadow-2xl`, `shadow-card`, `shadow-soft-card`, or `shadow-[…]` other than `shadow-[inset…]`), except in the floating component files `components/common/Drawer.tsx`, `components/common/ConfirmDialog.tsx`, `components/common/Tooltip.tsx`, `components/StockAutocomplete/SuggestionsList.tsx`, `components/layout/MobileTabBar.tsx`, `components/theme/ThemeToggle.tsx`, `components/i18n/UiLanguageToggle.tsx`, `components/layout/DesktopUpdateIndicator.tsx`, `components/market-review/MarketReviewRegionSelector.tsx`, `components/settings/SettingsAlert.tsx`, and `components/settings/SettingsHelpButton.tsx`; a bare `shadow`, a `[box-shadow:…]` arbitrary property, and an inline `boxShadow` style count as resting shadows, and an arbitrary shadow is allowed only when every layer is `inset`;
- `text-xxs`, `text-[Npx]` with N below 11, or `text-[Nrem]` below 0.6875rem;
- an `<EmptyState` opening tag (including multi-line tags) that passes `variant` or `icon`;
- a `title=` attribute on any lowercase (intrinsic) JSX element, including when the tag spans several lines;
- a `'--'`, `"--"`, `'-'`, or `"-"` string literal used as a display value (a dash passed to a string operation such as `replace(x, '-')` or `split('-')` is not a display value);
- a removed legacy name (`--settings-`, `--chat-avatar-`, `--shell-sidebar-border`, `--nav-indicator-`, `--surface-1/2/3`, `--overlay-hover`, `--overlay-selected`, `shadow-soft-card`, `glass-card`, `glass-panel`, `terminal-card-hover`, `home-accent-`, `dashboard-card`);
- a `bg-`, `text-`, or `border-` color class whose color is defined neither in the Tailwind theme, the default palette, nor `index.css`.

The guard SHALL also fail when `index.css` sets a `font-size` below 11px, when an `index.css` rule outside the `:root` and `.dark` token blocks sets a background or border to `--primary-subtle` or to `--primary` at a partial opacity, when an `index.css` rule that is not an interaction state (`:hover`, `:focus`, `:focus-visible`, `:focus-within`, `:active`) and does not style a floating element (a selector naming a tooltip, popover, menu, dropdown, dialog, drawer, suggestion list, or toast) sets a `box-shadow` other than `none` or an `inset` line, when a `:hover` rule sets a `transform` or a selection-hue border, and when `index.css` or application source contains one of the removed legacy names. The `::selection` rule (text selection highlight, not an element background) is exempt from the tint rule. The guard SHALL NOT carry a list of known violations.

#### Scenario: Violation on a page that had no guard before

- **WHEN** the guard helper is given `components/run-flow/RunFlowGraph.tsx` containing `className="px-3 py-2 shadow-soft-card"` on line 4
- **THEN** it returns `components/run-flow/RunFlowGraph.tsx:4 shadow-soft-card`

#### Scenario: Allowed forms pass

- **WHEN** the guard helper is given `pages/HomePage.tsx` containing `className="after:bg-primary rounded-[var(--radius)]"`, and `components/common/Drawer.tsx` containing `shadow-2xl`
- **THEN** it returns no violation

##### Example: Guard decisions

| File | Source | Reported |
| ---- | ------ | -------- |
| `components/run-flow/RunFlowEventList.tsx` | `bg-primary` | yes |
| `components/common/AllocationBarList.tsx` | `bg-primary` | no |
| `pages/SettingsPage.tsx` | `before:bg-primary` | no |
| `components/theme/ThemeToggle.tsx` | `bg-primary-subtle` | yes |
| `components/history/StockHistoryTrendDrawer.tsx` | `<p className="truncate" title={title}>` | yes |
| `components/report/KLineChart.tsx` | `rounded-[2px]` | no |
| `components/common/Loading.tsx` | `shadow-soft-card` | yes |
| `components/common/Tooltip.tsx` | `shadow-[0_8px_24px_rgba(0,0,0,0.2)]` | no |
| `pages/PortfolioPage.tsx` | `: '--'` | yes |
| `pages/AlertsPage.tsx` | `<EmptyState variant="desk"` | yes |
