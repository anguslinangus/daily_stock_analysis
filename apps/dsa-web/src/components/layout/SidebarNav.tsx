import React, { useState } from 'react';
import { LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useAgentChatStore } from '../../stores/agentChatStore';
import { useUiLanguage } from '../../contexts/UiLanguageContext';
import { cn } from '../../utils/cn';
import { StatusDot } from '../common/StatusDot';
import { LogoutConfirmDialog } from './LogoutConfirmDialog';
import { NAV_ITEMS, type NavItem } from './navItems';

type SidebarNavProps = {
  onNavigate?: () => void;
};

// Rail item (night desk): 18px outline icon above an 11px label, muted at rest; the current
// route uses --foreground text and a 1px --primary line on the rail's right edge (::after).
const itemClass = cn(
  'relative flex w-full shrink-0 flex-col items-center justify-center gap-[3px] px-1 py-[9px] text-[11px] leading-tight text-muted-text transition-colors',
  'hover:bg-hover hover:text-foreground active:bg-pressed active:text-foreground focus-visible:[outline-offset:-2px]',
  "after:pointer-events-none after:absolute after:inset-y-2 after:right-0 after:w-px after:content-['']",
);
const itemActiveClass = 'text-foreground after:bg-primary';
const itemIconClass = 'h-[18px] w-[18px] shrink-0 [stroke-width:1.5]';
const itemLabelClass = 'max-w-full truncate text-center';
const RAIL_NAV_ITEMS = NAV_ITEMS.filter((item) => item.key !== 'settings');
const RAIL_SETTINGS_ITEM = NAV_ITEMS.find((item) => item.key === 'settings');

/** The 84px icon rail: the only sidebar rendering (theme and language live in the top bar and 更多 sheet). */
export const SidebarNav: React.FC<SidebarNavProps> = ({ onNavigate }) => {
  const { authEnabled } = useAuth();
  const { t } = useUiLanguage();
  const completionBadge = useAgentChatStore((state) => state.completionBadge);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const renderNavItem = ({ key, labelKey, to, icon: Icon, exact, badge }: NavItem) => {
    const label = t(labelKey);
    return (
      <NavLink
        key={key}
        to={to}
        end={exact}
        onClick={onNavigate}
        className={({ isActive }) => cn(itemClass, isActive ? itemActiveClass : '')}
      >
        <Icon className={cn(itemIconClass, 'text-current')} />
        <span className={itemLabelClass}>{label}</span>
        {badge === 'completion' && completionBadge ? (
          <StatusDot
            tone="info"
            data-testid="chat-completion-badge"
            role="img"
            className="absolute right-[calc(50%-15px)] top-[7px] border-2 border-background bg-foreground"
            aria-label={t('layout.newChatMessage')}
          />
        ) : null}
      </NavLink>
    );
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div className="mb-2.5 flex h-10 shrink-0 items-center justify-center">
        <p className="min-w-0 truncate font-mono text-xs font-semibold leading-none text-foreground">DSA</p>
      </div>

      <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto" aria-label={t('layout.railNav')}>
        {RAIL_NAV_ITEMS.map(renderNavItem)}
        {RAIL_SETTINGS_ITEM ? (
          <div className="mt-auto shrink-0 pt-2">
            <div className="mx-auto mb-2 h-px w-5 bg-border" aria-hidden="true" />
            {renderNavItem(RAIL_SETTINGS_ITEM)}
          </div>
        ) : null}
      </nav>

      {authEnabled ? (
        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className={cn(itemClass, 'mt-0.5 shrink-0')}
        >
          <LogOut className={itemIconClass} />
          <span className={itemLabelClass}>{t('layout.logout')}</span>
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
