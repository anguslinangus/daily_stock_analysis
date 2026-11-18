import type React from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import type { UiTextKey } from '../../i18n/uiText';
import { UiLanguageToggle } from '../i18n/UiLanguageToggle';
import { ThemeToggle } from '../theme/ThemeToggle';
import { DesktopUpdateIndicator } from './DesktopUpdateIndicator';
import { MarketClock } from './MarketClock';
import { useShellSlotContent } from './ShellSlotContext';
import { cn } from '../../utils/cn';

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
      className={cn(
        'sticky top-0 z-30 flex min-w-0 shrink-0 items-center gap-x-3 min-[1180px]:gap-x-4 border-b border-border bg-background px-4 md:px-5',
        // Below 768px a page slot wraps onto its own full-width second row; otherwise one 52px row.
        slot ? 'min-h-[52px] flex-wrap md:h-[52px] md:flex-nowrap' : 'h-[52px]',
      )}
    >
      <p className="flex min-h-[52px] min-w-0 shrink-0 items-center gap-2 truncate md:min-h-0 text-base font-bold leading-none text-foreground md:text-xl">
        <span className="font-mono text-xs font-semibold md:hidden" aria-hidden="true">DSA</span>
        <span className="truncate">{title}</span>
      </p>

      {slot ? (
        <div
          className="order-last flex min-w-0 basis-full items-center gap-2 pb-2.5 md:order-none md:basis-auto md:pb-0"
          data-testid="shell-top-bar-slot"
        >
          {slot}
        </div>
      ) : null}

      <div className={cn('ml-auto flex shrink-0 items-center gap-2', slot && 'min-h-[52px] md:min-h-0')}>
        <div className="hidden md:block">
          <MarketClock />
        </div>
        <DesktopUpdateIndicator />
        <div className="hidden items-center gap-2 md:flex">
          {/* Below 1440px the switches are icon-only (accessible names stay) so a page slot fits. */}
          <UiLanguageToggle labelClassName={slot ? 'hidden min-[1440px]:inline' : undefined} />
          <ThemeToggle labelClassName={slot ? 'hidden min-[1440px]:inline' : undefined} />
        </div>
      </div>
    </header>
  );
};
