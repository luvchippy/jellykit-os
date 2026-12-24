'use client';

import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';

export interface ToolShellContextValue {
  setStatusText: (text: string) => void;
  setHeaderActions: (actions: ReactNode) => void;
}

const ToolShellContext = createContext<ToolShellContextValue>({
  setStatusText: () => undefined,
  setHeaderActions: () => undefined,
});

export function useToolShell(): ToolShellContextValue {
  return useContext(ToolShellContext);
}
