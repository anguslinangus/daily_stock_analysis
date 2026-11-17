## Summary

把 DSA Web 的全域視覺基礎換成使用者選定的「C 夜盤 Night Desk」方向，並保留一套「日盤」淺色變體：新的夜盤／日盤色彩 token、自架 Public Sans 與 IBM Plex Mono 字型、84px 圖示軌加頂欄的外框、手機底部 5 格導覽，並移除所有半透明模糊表面。這是改版路線圖中五個 change 的第一個，完成後各頁面沿用舊版面但套上新基礎，app 可正常使用。

## Motivation

使用者認為目前介面「AI 感好重」。上一次只換配色（中性灰＋鈷藍，見 `docs/spectra/specs/web-visual-theme/spec.md`），整體觀感沒有改善。原因是外框（圓角 1.5rem 的玻璃側欄、`backdrop-blur`、軟陰影）與字型（Inter）仍是生成式介面的預設樣式。使用者在三個風格稿中選了 C 夜盤（`.claude/reviews/style-explore/20261117/c-night-desk.html`），並要求保留淺色「日盤」。

要先換全域基礎（token、字型、外框），後續的首頁三欄與各頁改版才有共同的地基；否則每個頁面都得各自處理舊玻璃外框與舊 token。

## Proposed Solution

- **夜盤／日盤 token**：沿用 `apps/dsa-web/src/index.css` 現有的 token 名稱（`--background`、`--card`、`--foreground`、`--primary`、`--market-up` 等），只換數值。
  - 夜盤：真黑中性底，卡片比底更暗。
  - 日盤：淺灰底配白卡。
  - `--primary` 改為選取色（夜盤 `213 63% 56%`，即 #4a8ad6；日盤 `212 59% 45%`，即 #2f6db5），取代原本的鈷藍品牌色。
  - 主要按鈕改為「反白中性」：前景色當底、背景色當字，不再用 `--primary` 填色。
- **字型**：用 `@fontsource/public-sans` 與 `@fontsource/ibm-plex-mono` 自架拉丁字型，由 Vite 打包，桌面端離線也能載入。中文用系統字（PingFang TC、Microsoft JhengHei、Noto Sans TC），不下載 CJK 字型檔。數字一律用 IBM Plex Mono 搭配 `tabular-nums`。
- **外框**：
  - 寬度 ≥ 768px：左側 84px 圖示軌，每格是圖示加短標籤，選取項用右緣 1px 選取線。
  - 頂欄：產品標記、目前頁名、美東／台北時間、主題切換、語言切換，另留一個頁面可填入內容的插槽。首頁的搜尋與「分析」在 change 2 才移進頂欄。
  - 寬度 < 768px：改為底部 5 格導覽（首頁、問股、選股、持股、更多）。「更多」打開底部面板，內含回測、決策訊號、告警、資料中心、用量、設定，以及主題、語言切換。此導覽取代目前的左側抽屜。
- **不透明表面**：移除 `apps/dsa-web/src` 內全部 26 處 `backdrop-blur`／`backdrop-filter`（2026-11-17 實測）。浮層（Drawer、Dialog、Tooltip）的遮罩改為不透明度固定的純色。
- **全域 focus**：維持 2px 實線 `--ring`。`--ring` 等於新的選取色，兩個主題都對背景與卡片達 3:1 以上。
- **文案**：主題選項改叫「夜盤／日盤／跟隨系統」，新增的外框文案（更多、市場時間）一律走 `apps/dsa-web/src/i18n/uiText.ts` 的 zh／en，再執行 npm run i18n:zh-tw 產生繁中。

## Non-Goals (optional)

設計細節見 design.md 的 Goals / Non-Goals。

## Alternatives Considered (optional)

- **用 Google Fonts 載入字型**：開發最省事，但桌面端（Electron）離線時會退回系統字，而且每次啟動都會對外連線。改用 `@fontsource` 自架拉丁子集，約數百 KB（估計值，以 `npm run build` 產出的 woff2 總大小確認）。
- **主題 class 改名為 `night`／`day`**：語意較貼切，但會動到 `apps/dsa-web/index.html` 的開機腳本、next-themes 設定、登入頁與桌面端，風險大於收益。決定只改介面文案。
- **保留 C 稿卡片的深陰影**：會違反現行「陰影只給浮層」的需求。夜盤卡片改用一階色差加 1px 邊框分隔，視覺差異很小。

## Impact

- Affected specs: web-visual-theme（修改）、web-workbench-shell（新增）
- Affected code:
  - Modified:
    - apps/dsa-web/src/index.css
    - apps/dsa-web/tailwind.config.js
    - apps/dsa-web/index.html
    - apps/dsa-web/package.json
    - apps/dsa-web/package-lock.json
    - apps/dsa-web/src/main.tsx
    - apps/dsa-web/src/components/layout/Shell.tsx
    - apps/dsa-web/src/components/layout/ShellHeader.tsx
    - apps/dsa-web/src/components/layout/SidebarNav.tsx
    - apps/dsa-web/src/components/layout/DesktopUpdateIndicator.tsx
    - apps/dsa-web/src/components/theme/ThemeToggle.tsx
    - apps/dsa-web/src/components/i18n/UiLanguageToggle.tsx
    - apps/dsa-web/src/components/common/Button.tsx
    - apps/dsa-web/src/components/common/Drawer.tsx
    - apps/dsa-web/src/components/common/ConfirmDialog.tsx
    - apps/dsa-web/src/components/common/Tooltip.tsx
    - apps/dsa-web/src/components/common/Badge.tsx
    - apps/dsa-web/src/components/common/StickyActionBar.tsx
    - apps/dsa-web/src/components/settings/SettingsSectionCard.tsx
    - apps/dsa-web/src/components/settings/SettingsHelpButton.tsx
    - apps/dsa-web/src/components/settings/SettingsAlert.tsx
    - apps/dsa-web/src/components/settings/SettingsCategoryNav.tsx
    - apps/dsa-web/src/components/settings/SettingsPanelErrorBoundary.tsx
    - apps/dsa-web/src/components/run-flow/RunFlowGraph.tsx
    - apps/dsa-web/src/components/report/ReportMarkdownDrawer.tsx
    - apps/dsa-web/src/components/report/ReportMarkdown.tsx
    - apps/dsa-web/src/components/market-review/MarketReviewRegionSelector.tsx
    - apps/dsa-web/src/pages/SettingsPage.tsx
    - apps/dsa-web/src/i18n/uiText.ts
    - apps/dsa-web/src/i18n/uiText.zhTW.generated.ts
    - apps/dsa-web/tests/theme-palette-tokens.test.ts
    - apps/dsa-web/tests/ui_governance.test.ts
    - apps/dsa-web/src/components/layout/__tests__/Shell.test.tsx
    - apps/dsa-web/src/components/layout/__tests__/SidebarNav.test.tsx
    - apps/dsa-web/src/components/theme/__tests__/ThemeToggle.test.tsx
    - docs/CHANGELOG.md
  - New:
    - apps/dsa-web/src/components/layout/MobileTabBar.tsx
    - apps/dsa-web/src/components/layout/MarketClock.tsx
    - apps/dsa-web/src/components/layout/__tests__/MobileTabBar.test.tsx
    - apps/dsa-web/src/components/layout/__tests__/MarketClock.test.tsx
    - apps/dsa-web/src/styles/fonts.ts
  - Removed: none
