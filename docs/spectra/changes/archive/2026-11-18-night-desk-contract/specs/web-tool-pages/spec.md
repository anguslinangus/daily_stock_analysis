## MODIFIED Requirements

### Requirement: Desk empty states across the app

Every empty, no-result, not-configured, or failed state that uses the shared `EmptyState` component SHALL get its single desk rendering, and no `<EmptyState` call in the application source SHALL pass `variant` or `icon`. Each empty, no-result, not-configured, or failed state on the tool pages SHALL state what will appear there and offer the next action when one exists. The `EmptyState` component SHALL accept `titleAs` with values `h1`, `h2`, or `h3`, defaulting to `h3`. The `DashboardStateBlock` component SHALL accept `align` with values `center` (default, current rendering unchanged) and `start` (left-aligned text, no icon circle).

#### Scenario: No variant or icon passed to EmptyState

- **WHEN** the governance test parses every `<EmptyState` opening tag in `apps/dsa-web/src` outside tests, including tags that span several lines
- **THEN** no tag contains a `variant` or an `icon` attribute

#### Scenario: Backtest without results

- **WHEN** `/backtest` is rendered with no backtest results
- **THEN** the results area shows an empty state with `data-variant="desk"` whose description tells the user to pick a stock and dates and run the backtest

## REMOVED Requirements

### Requirement: Tool page governance guard

**Reason**: The guard listed the tool page paths one by one, so files outside the list (for example `components/run-flow/`, `components/theme/`, and `components/i18n/`) were not checked. It is replaced by the app-wide guard.
**Migration**: Use the `web-visual-theme` requirement "App-wide night desk governance guard", which applies the same pattern, the small-text rule, and the `index.css` tint and resting-shadow rules to every source file and selector. The night `--settings-surface` opacity check is no longer needed because the `--settings-*` tokens are removed (`web-visual-theme` requirement "Legacy tokens, classes, and components removed").

## ADDED Requirements

### Requirement: Settings setup checks and import area are plain rows

The first-run setup panel on `/settings` SHALL list its checks as one list inside the panel: each check is a row with a 6px status dot (`--success` for the `configured` and `inherited` statuses, `--warning` for `needs_action`, `--muted-text` for `optional`), the check title in 14px `--foreground`, the status word (the existing `settings.setupStatus*` text) in 12px text of the dot's color with no background or border, and the message and next step as 12px `--secondary-text` lines; rows are separated by a 1px `--border` top rule. The list SHALL NOT render a bordered card per check, a status icon, or a status pill. The intelligent import area SHALL be one row with the supported-input hint and the choose-image and choose-file buttons, followed by the paste field and its parse button; at rest it SHALL have no dashed border and no border of its own, and while a file is dragged over it SHALL show a 1px solid `--ring` border on a `--hover` background. Dropping, choosing, and pasting SHALL keep their current behavior.

#### Scenario: Setup checks as a list

- **WHEN** `/settings` shows the setup panel with four checks whose statuses are configured, inherited, needs_action, and optional
- **THEN** the panel contains one list of four rows, no row has its own border box or an icon, and the needs_action row's status word color equals `--warning`

#### Scenario: Import area during drag

- **WHEN** a file is dragged over the intelligent import area
- **THEN** the area's computed border style is `solid`, its border color equals `--ring`, and when the drag leaves the area has no visible border
