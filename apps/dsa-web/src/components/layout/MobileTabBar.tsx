import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { LogOut, MoreHorizontal } from 'lucide-react';
import { matchPath, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { useAgentChatStore } from '../../stores/agentChatStore';
import { cn } from '../../utils/cn';
import { Drawer } from '../common/Drawer';
import { StatusDot } from '../common/StatusDot';
import { UiLanguageToggle } from '../i18n/UiLanguageToggle';
import { ThemeToggle } from '../theme/ThemeToggle';
import { LogoutConfirmDialog } from './LogoutConfirmDialog';
import type { NavItem } from './navItems';

type MobileTabBarProps = {
  items: NavItem[];
  moreItems: NavItem[];
};

const isItemActive = (item: NavItem, pathname: string) =>
  matchPath({ path: item.to, end: item.exact ?? false }, pathname) !== null;

// Tab target: icon 18px above an 11px label; the current tab carries a 1px --primary line on its top edge.
const tabClass = cn(
  'relative flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-[3px] text-[11px] leading-none text-muted-text transition-colors',
  'hover:text-foreground active:bg-pressed active:text-foreground focus-visible:[outline-offset:-2px]',
  "after:pointer-events-none after:absolute after:inset-x-4 after:-top-px after:h-px after:content-['']",
);
const tabActiveClass = 'text-foreground after:bg-primary';

const sheetLinkClass = cn(
  'flex h-11 items-center gap-3 rounded-[var(--radius)] px-3 text-sm text-secondary-text transition-colors',
  'hover:bg-hover hover:text-foreground active:bg-pressed',
);

export const MobileTabBar: React.FC<MobileTabBarProps> = ({ items, moreItems }) => {
  const { t } = useUiLanguage();
  const location = useLocation();
  const completionBadge = useAgentChatStore((state) => state.completionBadge);
  const { authEnabled } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const moreButtonRef = useRef<HTMLButtonElement | null>(null);
  const sheetBodyRef = useRef<HTMLDivElement | null>(null);
  const moreActive = moreItems.some((item) => isItemActive(item, location.pathname));
  // While the 更多 sheet is open it is the current item; the route item gets its marking back on close.
  const moreMarked = moreOpen || moreActive;

  useEffect(() => {
    if (moreOpen) {
      sheetBodyRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    }
  }, [moreOpen]);

  useEffect(() => {
    if (!moreOpen) {
      return undefined;
    }
    // The tab bar only exists below 768px; close the sheet if the viewport grows past it.
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMoreOpen(false);
      }
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [moreOpen]);

  const closeMore = () => {
    setMoreOpen(false);
    moreButtonRef.current?.focus();
  };

  return (
    <>
      <nav
        aria-label={t('layout.tabBarNav')}
        data-testid="mobile-tab-bar"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card pb-[env(safe-area-inset-bottom)]"
      >
        {items.map((item) => {
          const { key, labelKey, to, icon: Icon, exact, badge } = item;
          const label = t(labelKey);
          return (
            <NavLink
              key={key}
              to={to}
              end={exact}
              // While the 更多 sheet is open the marking moves to 更多, so the route tab drops aria-current too.
              aria-current={moreOpen ? false : 'page'}
              className={({ isActive }) => cn(tabClass, isActive && !moreOpen ? tabActiveClass : '')}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              <span className="max-w-full truncate px-1 text-[11px] leading-none">{label}</span>
              {badge === 'completion' && completionBadge ? (
                <StatusDot
                  tone="info"
                  data-testid="chat-completion-badge"
                  className="absolute right-[calc(50%-16px)] top-3 border-2 border-card bg-foreground"
                  role="img"
                  aria-label={t('layout.newChatMessage')}
                />
              ) : null}
            </NavLink>
          );
        })}
        <button
          ref={moreButtonRef}
          type="button"
          onClick={() => setMoreOpen(true)}
          aria-haspopup="dialog"
          aria-expanded={moreOpen}
          aria-current={moreActive ? 'page' : undefined}
          data-current={moreMarked ? 'true' : undefined}
          className={cn(tabClass, moreMarked ? tabActiveClass : '')}
        >
          <MoreHorizontal className="h-[18px] w-[18px] shrink-0" />
          <span className="max-w-full truncate px-1 text-[11px] leading-none">{t('layout.nav.more')}</span>
        </button>
      </nav>

      <Drawer
        isOpen={moreOpen}
        onClose={closeMore}
        title={t('layout.moreSheetTitle')}
        side="bottom"
        zIndex={90}
        closeLabel={t('common.close')}
      >
        <div ref={sheetBodyRef} className="flex flex-col gap-1">
          {moreItems.map(({ key, labelKey, to, icon: Icon, exact }) => {
            const label = t(labelKey);
            return (
              <NavLink
                key={key}
                to={to}
                end={exact}
                aria-label={label}
                onClick={closeMore}
                className={({ isActive }) => cn(
                  sheetLinkClass,
                  isActive ? 'text-foreground shadow-[inset_1px_0_0_hsl(var(--primary))]' : '',
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{label}</span>
              </NavLink>
            );
          })}
          {authEnabled ? (
            <button
              type="button"
              onClick={() => {
                // Close the sheet first so the confirmation dialog is not stacked under it.
                closeMore();
                setShowLogoutConfirm(true);
              }}
              className={sheetLinkClass}
            >
              <LogOut className="h-[18px] w-[18px] shrink-0" />
              <span className="truncate">{t('layout.logout')}</span>
            </button>
          ) : null}
          <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3">
            <ThemeToggle variant="nav" />
            <UiLanguageToggle variant="nav" />
          </div>
        </div>
      </Drawer>

      <LogoutConfirmDialog
        isOpen={showLogoutConfirm}
        onConfirmed={() => setShowLogoutConfirm(false)}
        onCancel={() => {
          setShowLogoutConfirm(false);
          moreButtonRef.current?.focus();
        }}
      />
    </>
  );
};
