import type React from 'react';
import { cn } from '../../utils/cn';

interface StickyActionBarProps {
  children: React.ReactNode;
  className?: string;
}

export const StickyActionBar: React.FC<StickyActionBarProps> = ({ children, className = '' }) => {
  return (
    <div className={cn('sticky bottom-[calc(4rem+env(safe-area-inset-bottom)+0.75rem)] z-20 rounded-[var(--radius)] border border-border bg-card p-3 md:bottom-4', className)}>
      <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>
    </div>
  );
};
