## MODIFIED Requirements

### Requirement: Desk empty state on research pages

The shared `EmptyState` component SHALL have a single rendering: left-aligned content inside a 1px solid `--border` box with `var(--radius)` corners on `--card`, a 14px semibold title, an optional 13px `--secondary-text` description, an optional action row aligned left, and no icon. The rendered root SHALL carry `data-variant="desk"`. The component SHALL NOT accept a `variant` or an `icon` prop. Every empty, no-result, and not-configured state on `/chat`, `/decision-signals`, and `/portfolio` SHALL use `EmptyState`, and each SHALL say what will appear and offer the next action when one exists.

#### Scenario: Single rendering

- **WHEN** `EmptyState` is rendered with a title, a description, and an action
- **THEN** its root has `data-variant="desk"`, its computed `text-align` is `left` or `start`, its border style is solid, and it contains no icon element

#### Scenario: Desk empty state on research pages

- **WHEN** `/decision-signals` is rendered with no signals
- **THEN** the empty state has `data-variant="desk"`, its text is left-aligned, its border style is solid, and it contains no icon tile

## REMOVED Requirements

### Requirement: Research page governance guard

**Reason**: The guard listed the research page paths one by one, so new or unlisted files were not checked. It is replaced by the app-wide guard, which applies the same pattern to every source file.
**Migration**: Use the `web-visual-theme` requirement "App-wide night desk governance guard"; the research-page CSS prefixes (`.chat-`, `.session-item`, `.quick-question`, `.skill-desc`) are covered by its `index.css` tint and resting-shadow rules for every selector.

## ADDED Requirements

### Requirement: Portfolio risk details in one panel

The risk detail section of `/portfolio` SHALL be one panel titled by the new `riskDetailsTitle` entry of `PORTFOLIO_TEXT` in `apps/dsa-web/src/locales/featureText.ts` (zh 风险明细, zh-TW 風險明細, en "Risk details") instead of separate panels for drawdown, stop loss, scope, and AI risk signals. The panel SHALL list its facts as a definition list in four groups headed by the existing labels `drawdownMonitor`, `stopLossWarning`, `scope`, and `aiRiskSignals` of `PORTFOLIO_TEXT` (zh-TW 回撤監控, 停損接近預警, 口徑, AI 風險訊號), each group a 12px `--secondary-text` heading followed by rows with the label on the left and the value as a right-aligned `data-figure` on the right. The risk API reports drawdown as a non-negative loss ((peak − equity) / peak × 100), so drawdown values SHALL be shown in the loss direction: the value is negated before formatting and then follows the signed-figures rule (U+2212, `--market-down` for a drawdown above zero, `0.00%` in `--muted-text` for no drawdown); unavailable values SHALL be `—`; the 是／否 alert values and the unavailable note SHALL be plain text with no status color except `--warning` text on the AI risk unavailable note. From 768px the groups SHALL sit in two columns and from 1180px in four columns; below 768px they SHALL stack in one column. The panel SHALL keep every fact and value shown before this change.

#### Scenario: Four groups in one panel

- **WHEN** `/portfolio` is rendered at 1440×900 with risk data
- **THEN** the risk detail section contains exactly one panel, titled 風險明細, whose four group headings read 回撤監控, 停損接近預警, 口徑, and AI 風險訊號

#### Scenario: Drawdown values are signed

- **WHEN** the risk data has a maximum drawdown of 3.2 percent and a current drawdown of 0.4 percent (the API reports drawdown as a non-negative loss)
- **THEN** the rows read `−3.20%` and `−0.40%` with U+2212, both in `--market-down`
