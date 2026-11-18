import type React from 'react';

export const SettingsLoading: React.FC = () => {
  return (
    <div className="space-y-4 animate-fade-in">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="rounded-[var(--radius)] border border-border bg-card p-4">
          <div className="bg-border h-3 w-32 rounded" />
          <div className="bg-secondary mt-3 h-10 rounded-[var(--radius)]" />
        </div>
      ))}
    </div>
  );
};
