import type React from 'react';
import { useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SidebarNav } from './SidebarNav';
import { MobileTabBar } from './MobileTabBar';
import { MOBILE_MORE_NAV_ITEMS, MOBILE_PRIMARY_NAV_ITEMS } from './navItems';
import { ShellHeader } from './ShellHeader';
import { ShellSlotProvider } from './ShellSlotContext';
import { ToastViewport } from '../common/ToastViewport';

type ShellProps = {
  children?: React.ReactNode;
};

/**
 * The document is the shell's scroll container. A new route starts at the top; a search- or hash-only
 * change (filters, tabs kept in the URL) keeps the current position.
 */
const useScrollTopOnRouteChange = () => {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);
};

export const Shell: React.FC<ShellProps> = ({ children }) => {
  useScrollTopOnRouteChange();
  return (
    <ShellSlotProvider>
      <div className="min-h-screen bg-background text-foreground">
        <div className="flex min-h-screen w-full">
          {/* Not a landmark itself: the rail's <nav> is the only landmark here. */}
          <div
            data-surface="card"
            data-testid="shell-rail"
            className="sticky top-0 z-40 hidden h-screen w-[84px] shrink-0 flex-col border-r border-border bg-background py-3 md:flex"
          >
            <SidebarNav />
          </div>

          <div className="flex min-w-0 flex-1 flex-col">
            <ShellHeader />
            <main className="min-h-0 min-w-0 flex-1 px-3 pt-3 pb-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] sm:px-4 md:pt-4 md:pb-4 lg:px-5 touch-pan-y">
              {children ?? <Outlet />}
            </main>
          </div>
        </div>

        {/* One app-wide live region for action results (always mounted so announcements are read). */}
        <ToastViewport />

        <div className="md:hidden">
          <MobileTabBar items={MOBILE_PRIMARY_NAV_ITEMS} moreItems={MOBILE_MORE_NAV_ITEMS} />
        </div>
      </div>
    </ShellSlotProvider>
  );
};
