import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useAgentChatStore } from '../../stores/agentChatStore';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { cn } from '../../utils/cn';
import { StatusDot } from '../common/StatusDot';
import { UiLanguageToggle } from '../i18n/UiLanguageToggle';
import { ThemeToggle } from '../theme/ThemeToggle';
import { LogoutConfirmDialog } from './LogoutConfirmDialog';
import { NAV_ITEMS, type NavItem } from './navItems';

type SidebarNavProps = {
  collapsed?: boolean;
  onNavigate?: () => void;
  variant?: 'default' | 'rail';
};

export const SidebarNav: React.FC<SidebarNavProps> = ({ collapsed = false, onNavigate, variant = 'default' }) => {
  const { authEnabled } = useAuth();
  const { t } = useUiLanguage();
  const completionBadge = useAgentChatStore((state) => state.completionBadge);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const isRail = variant === 'rail';
  // Rail item (night desk): 18px outline icon above an 11px label, muted at rest; the current
  // route uses --foreground text and a 1px --primary line on the rail's right edge (::after).
  const railItemClass = cn(
    'relative flex w-full shrink-0 flex-col items-center justify-center gap-[3px] px-1 py-[9px] text-[11px] leading-tight text-muted-text transition-colors',
    'hover:text-foreground focus-visible:[outline-offset:-2px]',
    "after:pointer-events-none after:absolute after:inset-y-2 after:right-0 after:w-px after:content-['']",
  );
  const railItemActiveClass = 'text-foreground after:bg-primary';
  const itemBaseClass = isRail
    ? railItemClass
    : cn(
        'group relative flex h-[var(--nav-item-height)] w-full items-center overflow-hidden rounded-2xl border border-transparent text-sm leading-none text-secondary-text transition-all',
        // Inset focus ring: the nav scroll container clips horizontally, so an outset outline would lose its sides.
        'focus-visible:[outline-offset:-2px]',
        collapsed ? 'justify-center px-0' : 'gap-3 px-[var(--nav-item-padding-x)]'
      );
  const itemInteractiveClass = isRail
    ? itemBaseClass
    : cn(itemBaseClass, 'hover:bg-[var(--nav-hover-bg)] hover:text-foreground');
  const itemActiveClass = isRail
    ? railItemActiveClass
    : 'border-[var(--nav-active-border)] bg-[var(--nav-active-bg)] font-medium text-foreground';
  const itemIconClass = cn(isRail ? 'h-[18px] w-[18px] [stroke-width:1.5]' : 'h-5 w-5', 'shrink-0');
  // Label size sits on the span: the global `button { font: inherit }` rule in index.css overrides utility font sizes on buttons.
  const itemLabelClass = cn('truncate', isRail ? 'max-w-full text-center text-[11px] leading-tight' : '');
  const railNavItems = isRail ? NAV_ITEMS.filter((item) => item.key !== 'settings') : NAV_ITEMS;
  const railSettingsItem = isRail ? NAV_ITEMS.find((item) => item.key === 'settings') : undefined;

  const renderNavItem = ({ key, labelKey, to, icon: Icon, exact, badge }: NavItem) => {
    const label = t(labelKey);
    return (
      <NavLink
        key={key}
        to={to}
        end={exact}
        onClick={onNavigate}
        aria-label={label}
        className={({ isActive }) =>
          cn(
            itemInteractiveClass,
            'shrink-0',
            isActive ? itemActiveClass : ''
          )
        }
      >
        {({ isActive }) => (
          <>
            <Icon className={cn(itemIconClass, !isRail && isActive ? 'text-[var(--nav-icon-active)]' : 'text-current')} />
            {!collapsed ? <span className={itemLabelClass}>{label}</span> : null}
            {badge === 'completion' && completionBadge ? (
              <StatusDot
                tone="info"
                data-testid="chat-completion-badge"
                className={cn(
                  isRail
                    ? 'absolute right-[calc(50%-15px)] top-[7px] border-2 border-background bg-foreground'
                    : 'absolute right-3 border-2 border-background',
                  collapsed ? 'right-2 top-2' : ''
                )}
                aria-label={t('layout.newChatMessage')}
              />
            ) : null}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div className={cn('flex min-h-0 w-full flex-col', isRail ? 'h-full' : 'h-full')}>
      <div
        className={cn(
          'flex shrink-0 items-center',
          isRail ? 'mb-2.5 h-10 justify-center' : 'mb-4 gap-2 px-1',
          collapsed || isRail ? 'justify-center' : ''
        )}
      >
        {!collapsed ? (
          <p className={cn('min-w-0 truncate font-semibold text-foreground', isRail ? 'font-mono text-xs leading-none' : 'text-sm')}>DSA</p>
        ) : null}
      </div>

      <nav
        className={cn('flex flex-col', isRail ? 'min-h-0 flex-1 gap-0.5 overflow-y-auto' : 'flex-1 gap-1.5')}
        aria-label={t('layout.mainNav')}
      >
        {railNavItems.map(renderNavItem)}
        {railSettingsItem ? (
          <div className="mt-auto shrink-0 pt-2">
            <div className="mx-auto mb-2 h-px w-5 bg-border" aria-hidden="true" />
            {renderNavItem(railSettingsItem)}
          </div>
        ) : null}
      </nav>

      {/* Theme and language switches live in the top bar (≥768px) and the 更多 sheet (<768px); only the legacy drawer variant keeps them here. */}
      {isRail ? null : (
      <div className={cn('flex shrink-0 flex-col', 'mt-1.5 gap-1.5')}>
        <ThemeToggle
          variant={isRail ? 'rail' : 'nav'}
          collapsed={collapsed}
          wrapperClassName="w-full"
          triggerClassName={itemInteractiveClass}
          triggerActiveClassName={itemActiveClass}
          iconClassName={itemIconClass}
          labelClassName={itemLabelClass}
        />
        <UiLanguageToggle
          variant={isRail ? 'rail' : 'nav'}
          collapsed={collapsed}
          wrapperClassName="w-full"
          triggerClassName={itemInteractiveClass}
          triggerActiveClassName={itemActiveClass}
          iconClassName={itemIconClass}
          labelClassName={itemLabelClass}
        />
      </div>
      )}

      {authEnabled ? (
        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className={cn(
            itemInteractiveClass,
            'shrink-0',
            isRail ? 'mt-0.5' : 'mt-5'
          )}
        >
          <LogOut className={itemIconClass} />
          {!collapsed ? <span className={itemLabelClass}>{t('layout.logout')}</span> : null}
        </button>
      ) : null}

      <LogoutConfirmDialog
        isOpen={showLogoutConfirm}
        onConfirmed={() => {
          setShowLogoutConfirm(false);
          onNavigate?.();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />
    </div>
  );
};
