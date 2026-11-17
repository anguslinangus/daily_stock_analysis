import type React from 'react';
import { Outlet } from 'react-router-dom';
import { SidebarNav } from './SidebarNav';
import { MobileTabBar } from './MobileTabBar';
import { MOBILE_MORE_NAV_ITEMS, MOBILE_PRIMARY_NAV_ITEMS } from './navItems';
import { ShellHeader } from './ShellHeader';
import { ShellSlotProvider } from './ShellSlotContext';
import { useUiLanguage } from '../../contexts/UiLanguageContext';

type ShellProps = {
  children?: React.ReactNode;
};

export const Shell: React.FC<ShellProps> = ({ children }) => {
  const { t } = useUiLanguage();

  return (
    <ShellSlotProvider>
      <div className="min-h-screen bg-background text-foreground">
        <div className="flex min-h-screen w-full">
          <aside
            data-surface="card"
            className="sticky top-0 z-40 hidden h-screen w-[84px] shrink-0 flex-col border-r border-border bg-background py-3 md:flex"
            aria-label={t('layout.desktopSidebar')}
          >
            <SidebarNav variant="rail" />
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <ShellHeader />
            <main className="min-h-0 min-w-0 flex-1 px-3 pt-3 pb-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] sm:px-4 md:pt-4 md:pb-4 lg:px-5 touch-pan-y">
              {children ?? <Outlet />}
            </main>
          </div>
        </div>

        <div className="md:hidden">
          <MobileTabBar items={MOBILE_PRIMARY_NAV_ITEMS} moreItems={MOBILE_MORE_NAV_ITEMS} />
        </div>
      </div>
    </ShellSlotProvider>
  );
};
