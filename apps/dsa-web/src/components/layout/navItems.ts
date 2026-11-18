import type React from 'react';
import {
  Activity,
  BarChart3,
  Bell,
  BriefcaseBusiness,
  Database,
  Gauge,
  Home,
  MessageSquareQuote,
  Search,
  Settings2,
} from 'lucide-react';
import type { UiTextKey } from '../../i18n/uiText';

export type NavItem = {
  key: string;
  labelKey: UiTextKey;
  /** Page title shown in the top bar (ShellHeader derives it from this list). */
  titleKey: UiTextKey;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
  badge?: 'completion';
};

export const NAV_ITEMS: NavItem[] = [
  { key: 'home', labelKey: 'layout.nav.home', titleKey: 'layout.route.home.title', to: '/', icon: Home, exact: true },
  { key: 'chat', labelKey: 'layout.nav.chat', titleKey: 'layout.route.chat.title', to: '/chat', icon: MessageSquareQuote, badge: 'completion' },
  { key: 'screening', labelKey: 'layout.nav.screening', titleKey: 'layout.route.screening.title', to: '/screening', icon: Search },
  { key: 'portfolio', labelKey: 'layout.nav.portfolio', titleKey: 'layout.route.portfolio.title', to: '/portfolio', icon: BriefcaseBusiness },
  { key: 'decision-signals', labelKey: 'layout.nav.decisionSignals', titleKey: 'layout.route.decisionSignals.title', to: '/decision-signals', icon: Activity },
  { key: 'backtest', labelKey: 'layout.nav.backtest', titleKey: 'layout.route.backtest.title', to: '/backtest', icon: BarChart3 },
  { key: 'alerts', labelKey: 'layout.nav.alerts', titleKey: 'layout.route.alerts.title', to: '/alerts', icon: Bell },
  { key: 'data', labelKey: 'layout.nav.dataCenter', titleKey: 'layout.route.dataCenter.title', to: '/data', icon: Database },
  { key: 'usage', labelKey: 'layout.nav.usage', titleKey: 'layout.route.usage.title', to: '/usage', icon: Gauge },
  { key: 'settings', labelKey: 'layout.nav.settings', titleKey: 'layout.route.settings.title', to: '/settings', icon: Settings2 },
];

/** Destinations shown directly in the phone tab bar; every other item lives in the 更多 sheet. */
export const MOBILE_PRIMARY_NAV_KEYS = ['home', 'chat', 'screening', 'portfolio'] as const;

export const MOBILE_PRIMARY_NAV_ITEMS: NavItem[] = NAV_ITEMS.filter((item) =>
  (MOBILE_PRIMARY_NAV_KEYS as readonly string[]).includes(item.key),
);

/** Order in the 更多 sheet follows the spec: 回測, 決策訊號, 告警, 資料中心, 用量, 設定. */
const MOBILE_MORE_NAV_ORDER = ['backtest', 'decision-signals', 'alerts', 'data', 'usage', 'settings'];

export const MOBILE_MORE_NAV_ITEMS: NavItem[] = MOBILE_MORE_NAV_ORDER
  .map((key) => NAV_ITEMS.find((item) => item.key === key))
  .filter((item): item is NavItem => Boolean(item));
