## ADDED Requirements

### Requirement: Navigation landmarks have distinct names

The shell SHALL expose exactly one navigation landmark per navigation surface, and the two surfaces SHALL have different accessible names: the icon rail's `<nav>` SHALL be named by the key `layout.railNav` (zh-TW 主導覽, en "Main navigation") and the bottom tab bar's `<nav>` SHALL be named by the key `layout.tabBarNav` (zh-TW 底部導覽, en "Bottom navigation"). The element that holds the icon rail SHALL NOT itself be a landmark (it SHALL NOT be an `<aside>`, and it SHALL NOT carry `role` or `aria-label`). The 更多 sheet SHALL keep its dialog name and SHALL NOT add a third navigation landmark with either of these names.

#### Scenario: Desktop exposes the rail landmark only

- **WHEN** the app is rendered at 1440×900 in zh-TW and the accessibility tree is read
- **THEN** it contains one navigation landmark named 主導覽, no landmark named 底部導覽, and no complementary landmark that wraps the rail

#### Scenario: Phone exposes the tab bar landmark only

- **WHEN** the app is rendered at 390×844 in en and the accessibility tree is read
- **THEN** it contains one navigation landmark named "Bottom navigation" and none named "Main navigation"

---

### Requirement: Top bar titles derive from the navigation list

Each entry of `NAV_ITEMS` in `apps/dsa-web/src/components/layout/navItems.ts` SHALL carry the uiText key of its page title (`titleKey`) beside its navigation label key. `ShellHeader` SHALL resolve the current page title by matching the current path against `NAV_ITEMS` (`to` as the path, `exact` as the end flag) and SHALL NOT keep a separate route list. A path that matches no entry SHALL show `layout.appFallbackTitle`.

#### Scenario: Adding a route needs one entry

- **WHEN** the shell header test renders `/alerts/rules/12` in zh-TW
- **THEN** the top bar title equals the text of `NAV_ITEMS`' alerts entry `titleKey` (警示)

##### Example: Title resolution

| Path | Title key |
| ---- | --------- |
| `/` | `layout.route.home.title` |
| `/chat/abc` | `layout.route.chat.title` |
| `/settings` | `layout.route.settings.title` |
| `/unknown` | `layout.appFallbackTitle` |

---

### Requirement: Icon rail is the only sidebar rendering

`SidebarNav` SHALL render only the icon rail and SHALL NOT accept a `variant` or `collapsed` prop. `ThemeToggle` and `UiLanguageToggle` SHALL accept only the `default` (top bar) and `nav` (更多 sheet) variants and SHALL NOT accept a `collapsed` prop. The uiText keys that served the removed drawer (`layout.collapseSidebar`, `layout.expandSidebar`, `layout.openNav`, `layout.navMenu`) SHALL be removed.

#### Scenario: Drawer prop rejected by the type checker

- **WHEN** a source file renders `<SidebarNav collapsed />`
- **THEN** `npm run build` fails with a type error naming that file

---

### Requirement: Application icon

`apps/dsa-web/index.html` SHALL link `/favicon.svg` as the page icon with `type="image/svg+xml"` and SHALL set the document title to `DSA`. `apps/dsa-web/public/favicon.svg` SHALL be a DSA mark drawn in the night theme's resolved colors only: a square ground of `#161618` (`--background` 240 4% 9%) with corners of 6/32 of its side, one candlestick (wick and body) in `#f4f4f5` (`--foreground` 240 5% 96%), and one 2px line in `#4888d5` (`--primary` 213 63% 56%) under the candle; it SHALL contain no text, gradient, filter, or opacity. `apps/dsa-web/public/vite.svg` SHALL NOT exist.

#### Scenario: Icon file is referenced and self-contained

- **WHEN** the shell test reads `index.html` and `public/favicon.svg`
- **THEN** `index.html` contains `href="/favicon.svg"` and no `vite.svg`, and the SVG contains no `<text>`, `gradient`, `filter`, or `opacity`, and its fill and stroke colors are a subset of `#161618`, `#f4f4f5`, and `#4888d5`
