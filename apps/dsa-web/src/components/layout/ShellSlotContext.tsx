import type React from 'react';
import { createContext, useContext, useState } from 'react';
import type { MarketPhaseSummary } from '../../types/analysis';

type SetShellSlot = (node: React.ReactNode | null) => void;
type SetShellMarketPhase = (summary: MarketPhaseSummary | null) => void;

// The setters and the values live in separate contexts so that a page which only
// places controls does not re-render whenever the top bar content changes.
const ShellSlotSetterContext = createContext<SetShellSlot | null>(null);
const ShellSlotContentContext = createContext<React.ReactNode | null>(null);
const ShellMarketPhaseSetterContext = createContext<SetShellMarketPhase | null>(null);
const ShellMarketPhaseContext = createContext<MarketPhaseSummary | null>(null);

export const ShellSlotProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [slot, setSlot] = useState<React.ReactNode | null>(null);
  const [marketPhase, setMarketPhase] = useState<MarketPhaseSummary | null>(null);

  return (
    <ShellSlotSetterContext.Provider value={setSlot}>
      <ShellMarketPhaseSetterContext.Provider value={setMarketPhase}>
        <ShellMarketPhaseContext.Provider value={marketPhase}>
          <ShellSlotContentContext.Provider value={slot}>{children}</ShellSlotContentContext.Provider>
        </ShellMarketPhaseContext.Provider>
      </ShellMarketPhaseSetterContext.Provider>
    </ShellSlotSetterContext.Provider>
  );
};

const noopSetSlot: SetShellSlot = () => undefined;
const noopSetMarketPhase: SetShellMarketPhase = () => undefined;

/** Lets the current page place its own controls in the shell top bar; pass null to clear. */
// eslint-disable-next-line react-refresh/only-export-components -- useShellSlot is a hook, co-located for context access
export const useShellSlot = (): { setSlot: SetShellSlot } => ({
  setSlot: useContext(ShellSlotSetterContext) ?? noopSetSlot,
});

/** Read by the top bar to render whatever the page placed in the slot. */
// eslint-disable-next-line react-refresh/only-export-components -- useShellSlotContent is a hook, co-located for context access
export const useShellSlotContent = (): React.ReactNode | null => useContext(ShellSlotContentContext);

/**
 * Lets the current page provide the market phase of what it shows (the home route passes the
 * selected report's snapshot); pass null to clear.
 */
// eslint-disable-next-line react-refresh/only-export-components -- useSetShellMarketPhase is a hook, co-located for context access
export const useSetShellMarketPhase = (): SetShellMarketPhase => (
  useContext(ShellMarketPhaseSetterContext) ?? noopSetMarketPhase
);

/** Read by the market clock: the page-provided market phase summary, or null. */
// eslint-disable-next-line react-refresh/only-export-components -- useShellMarketPhase is a hook, co-located for context access
export const useShellMarketPhase = (): MarketPhaseSummary | null => useContext(ShellMarketPhaseContext);
