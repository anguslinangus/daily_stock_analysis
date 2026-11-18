## ADDED Requirements

### Requirement: Minimum readable text size

No visible text in the web workbench SHALL render smaller than 11px in either theme. The Tailwind configuration SHALL NOT define a font size below 11px, application sources SHALL NOT use arbitrary font size utilities below 11px, and `index.css` SHALL NOT set a `font-size` below 11px.

#### Scenario: No text below 11px

- **WHEN** any route of the workbench is rendered at 1440×900 and 390×844 in the night and day themes
- **THEN** every element with visible text has a computed `font-size` of at least 11px
