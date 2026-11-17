import type React from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { UiLanguageToggle } from '../i18n/UiLanguageToggle';
import { ThemeToggle } from '../theme/ThemeToggle';
import { DesktopUpdateIndicator } from './DesktopUpdateIndicator';
import { MarketClock } from './MarketClock';
import { useShellSlotContent } from './ShellSlotContext';

const ROUTE_TITLES: Array<{ path: string; end: boolean; title: UiTextKey }> = [
  { path: '/', end: true, title: 'layout.route.home.title' },
  { path: '/chat', end: false, title: 'layout.route.chat.title' },
  { path: '/screening', end: false, title: 'layout.route.screening.title' },
  { path: '/portfolio', end: false, title: 'layout.route.portfolio.title' },
  { path: '/decision-signals', end: false, title: 'layout.route.decisionSignals.title' },
  { path: '/backtest', end: false, title: 'layout.route.backtest.title' },
  { path: '/alerts', end: false, title: 'layout.route.alerts.title' },
  { path: '/data', end: false, title: 'layout.route.dataCenter.title' },
  { path: '/usage', end: false, title: 'layout.route.usage.title' },
  { path: '/settings', end: false, title: 'layout.route.settings.title' },
];

/**
 * Night desk top bar: page title, a page-owned slot, New York / Taipei time and the theme and
 * language switches. Opaque, 52px tall, 1px --border bottom edge. Below 768px the clock is
 * hidden and the switches live in the tab bar's 更多 sheet.
 */
export const ShellHeader: React.FC = () => {
  const location = useLocation();
  const { t } = useUiLanguage();
  const slot = useShellSlotContent();
  const route = ROUTE_TITLES.find(({ path, end }) => matchPath({ path, end }, location.pathname));
  const title = route ? t(route.title) : t('layout.appFallbackTitle');

  return (
    <header
      data-surface="card"
      data-testid="shell-top-bar"
      className="sticky top-0 z-30 flex h-[52px] min-w-0 shrink-0 items-center gap-4 border-b border-border bg-background px-4 md:px-5"
    >
      <p className="flex min-w-0 shrink items-baseline gap-2 truncate text-base font-bold leading-none text-foreground md:text-xl">
        <span className="font-mono text-xs font-semibold md:hidden" aria-hidden="true">DSA</span>
        <span className="truncate">{title}</span>
      </p>

      {slot ? <div className="flex min-w-0 items-center gap-2" data-testid="shell-top-bar-slot">{slot}</div> : null}

      <div className="ml-auto flex shrink-0 items-center gap-2">
        <div className="hidden md:block">
          <MarketClock />
        </div>
        <DesktopUpdateIndicator />
        <div className="hidden items-center gap-2 md:flex">
          <UiLanguageToggle />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
};
