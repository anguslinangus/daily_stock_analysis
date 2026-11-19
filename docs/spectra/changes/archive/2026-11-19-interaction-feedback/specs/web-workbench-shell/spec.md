## ADDED Requirements

### Requirement: Action results are announced

The shell SHALL mount one `ToastViewport` for the whole app, rendered from a toast store in `apps/dsa-web/src/stores/toastStore.ts`. The viewport SHALL be a live region with `role="status"` and `aria-live="polite"` that is always mounted, SHALL float above the page without pushing the layout, and SHALL show each success toast for 5 seconds, pausing while the pointer is over it or focus is inside it; a toast SHALL carry at most one follow-up action (for example 查看報告). Toasts SHALL use the neutral popover surface (`--popover` background, 1px `--border` edge, a low-opacity black shadow as a floating element) and SHALL NOT use `--primary` fills, blur, or gradients.

A failed action SHALL be reported inside the block that started it, through `ApiErrorAlert` with `role="alert"`, and SHALL show: what failed in plain words, the next step for the error's `category` (from `uiText` keys such as `errors.nextStep.upstream_timeout`), and a 重試 action that repeats the same request. The backend's raw message SHALL appear only as secondary detail. When the same action later succeeds, or a new attempt starts, the earlier error for that action SHALL be removed.

These rules SHALL cover at least: 加入自選 on the report header, 分析 on home (the accepted 202 response announces 已送出分析，完成後會出現在歷史清單 and the task panel's state changes are announced politely), 大盤復盤, sending a chat message, running a screening, creating an alert, saving settings, and the `/portfolio` submit actions. The home task panel SHALL expose its task status text through a polite live region.

#### Scenario: Add to watchlist succeeds

- **WHEN** 加入自選 succeeds for PLTR
- **THEN** a toast reading 已加入自選：PLTR appears inside the `role="status"` viewport, no element of the page above or beside the button moves, and the toast disappears after 5 seconds

#### Scenario: Analysis request fails with a timeout

- **WHEN** the 分析 request fails with an error whose category is `upstream_timeout`
- **THEN** an alert with `role="alert"` appears in the home analysis block with the next-step text for `upstream_timeout` and a 重試 button, and activating 重試 sends the same request again

#### Scenario: A later success clears the old error

- **WHEN** 大盤復盤 failed once and the user activates 重試 and the request succeeds
- **THEN** the earlier error alert is no longer rendered

---

### Requirement: Shell menus support the keyboard

The theme menu (`ThemeToggle`) and the interface language menu (`UiLanguageToggle`) SHALL behave as ARIA menus with `menuitemradio` items through one shared hook in `apps/dsa-web/src/hooks/useMenuKeyboard.ts`: opening the menu with Enter, Space, or ArrowDown SHALL move focus to the checked item; ArrowDown and ArrowUp SHALL move focus to the next and previous item, wrapping at the ends; Home and End SHALL move to the first and last item; Enter or Space SHALL choose the focused item and close the menu; Escape or Tab SHALL close the menu, and Escape SHALL return focus to the trigger button. The trigger SHALL carry `aria-haspopup="menu"` and `aria-expanded`. The highlighted item SHALL use a `--hover` background (no longer `bg-foreground/10`), and the checked item SHALL keep its check icon and `--foreground` text.

#### Scenario: Choose the day theme with the keyboard

- **WHEN** the theme trigger is focused, the night theme is checked, and the user presses ArrowDown, then ArrowUp, then Enter
- **THEN** the menu opens with focus on 夜盤, focus moves to 日盤, the day theme is chosen, the menu closes, and focus returns to the trigger

##### Example: Theme menu key sequence (items in order 日盤, 夜盤, 跟隨系統; 夜盤 checked)

| Key pressed | Menu state after the key | Focused element |
| ----------- | ------------------------ | --------------- |
| ArrowDown (on trigger) | open | 夜盤 |
| ArrowDown | open | 跟隨系統 |
| ArrowDown | open | 日盤 (wraps) |
| End | open | 跟隨系統 |
| Home | open | 日盤 |
| Enter | closed, 日盤 chosen | trigger |
| Escape (while open) | closed, nothing chosen | trigger |

#### Scenario: Escape closes the language menu

- **WHEN** the interface language menu is open and the user presses Escape
- **THEN** the menu closes and the trigger button has focus

---

### Requirement: More tab marks the open drawer

At phone widths, while the 更多 drawer is open, the bottom tab bar's 更多 item SHALL be marked as the current item in the same way as the active route item (`--foreground` text and its 1px `--primary` line) and SHALL carry `aria-expanded="true"`; when the drawer closes, the marking SHALL return to the item of the current route. When the current route is one of the routes listed inside the drawer, the 更多 item SHALL be marked as current even while the drawer is closed.

#### Scenario: Drawer open on home

- **WHEN** the user on `/` at 390×844 opens the 更多 drawer
- **THEN** the 更多 tab item shows the current-item marking and `aria-expanded="true"`, and the 首頁 item no longer shows it until the drawer closes
