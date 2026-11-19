## ADDED Requirements

### Requirement: Alert form errors are tied to fields

When the `/alerts` rule form is submitted with invalid or missing values, every invalid field SHALL be reported at once: each invalid field SHALL carry `aria-invalid="true"` and `aria-describedby` pointing to its own 12px `--destructive` error text placed directly below the field, and focus SHALL move to the first invalid field instead of the page body. An empty price threshold SHALL be reported together with any other missing field in the same submit. The error text of a field SHALL disappear as soon as that field holds a valid value. After a rule is created, the success announcement SHALL name the rule by its `name`; when the created rule has no name, it SHALL name it by its target stock code followed by the display label of its alert type as shown in the form's type selector (for `price_cross`, the label of that option), and the text SHALL never show an unfilled placeholder such as `{name}`.

#### Scenario: Submitting an empty form

- **WHEN** the user submits the alert form with the stock code and the price threshold empty
- **THEN** both fields have `aria-invalid="true"` and an error text linked through `aria-describedby`, and the stock code field has focus

#### Scenario: Created rule without a name

- **WHEN** the API returns a created rule for PLTR of type `price_cross` and an empty `name`
- **THEN** the success toast names the rule as `PLTR` followed by the `price_cross` type label, and contains no `{` character

##### Example: Success text for created rules

| `name` | Target | Alert type | Announced rule label |
| ------ | ------ | ---------- | -------------------- |
| `PLTR 突破` | PLTR | `price_cross` | `PLTR 突破` |
| empty string | PLTR | `price_cross` | `PLTR` + the `price_cross` type label |
| absent | AAPL | `volume_spike` | `AAPL` + the `volume_spike` type label |

---

### Requirement: Usage period switch shows loading

On `/usage`, choosing another period SHALL mark the new period tab as selected immediately and SHALL, until that period's data arrives, set `aria-busy="true"` on the usage figures region and replace every figure and date range of the previous period with a flat `--hover` bar of the same height, keeping labels and headers in place so the layout does not shift. The previous period's numbers SHALL NOT be shown under the new period's tab. Activating 重新整理 for data already on screen SHALL keep the current figures visible, show the button's pending state, and update the freshness time when the data arrives. A failed load SHALL be shown inside the figures region per the action-result rule with a 重試 action.

#### Scenario: Switching from this month to today

- **WHEN** the user on `/usage` with 本月 selected activates 今日 and the request takes 1.5 seconds
- **THEN** within 100ms the 今日 tab is selected, the figures region has `aria-busy="true"`, no 本月 figure or date is visible, and after the response the 今日 figures appear
