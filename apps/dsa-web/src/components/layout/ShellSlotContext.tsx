import type React from 'react';
import { createContext, useContext, useState } from 'react';

type SetShellSlot = (node: React.ReactNode | null) => void;

// The setter and the slot content live in separate contexts so that a page which only
// places controls does not re-render whenever the top bar content changes.
const ShellSlotSetterContext = createContext<SetShellSlot | null>(null);
const ShellSlotContentContext = createContext<React.ReactNode | null>(null);

export const ShellSlotProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [slot, setSlot] = useState<React.ReactNode | null>(null);

  return (
    <ShellSlotSetterContext.Provider value={setSlot}>
      <ShellSlotContentContext.Provider value={slot}>{children}</ShellSlotContentContext.Provider>
    </ShellSlotSetterContext.Provider>
  );
};

const noopSetSlot: SetShellSlot = () => undefined;

/** Lets the current page place its own controls in the shell top bar; pass null to clear. */
// eslint-disable-next-line react-refresh/only-export-components -- useShellSlot is a hook, co-located for context access
export const useShellSlot = (): { setSlot: SetShellSlot } => ({
  setSlot: useContext(ShellSlotSetterContext) ?? noopSetSlot,
});

/** Read by the top bar to render whatever the page placed in the slot. */
// eslint-disable-next-line react-refresh/only-export-components -- useShellSlotContent is a hook, co-located for context access
export const useShellSlotContent = (): React.ReactNode | null => useContext(ShellSlotContentContext);
