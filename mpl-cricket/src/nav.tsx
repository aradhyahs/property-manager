import React, { createContext, useContext } from 'react';

export type Tab = 'matches' | 'table' | 'stats' | 'teams' | 'more';

export type Route =
  | { name: 'match'; id: string }
  | { name: 'newMatch' }
  | { name: 'team'; id: string }
  | { name: 'player'; id: string };

export interface Nav {
  tab: Tab;
  setTab: (t: Tab) => void;
  push: (r: Route) => void;
  pop: () => void;
  replace: (r: Route) => void;
}

export const NavCtx = createContext<Nav | null>(null);

export function useNav() {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside provider');
  return n;
}

export function NavProvider({ value, children }: { value: Nav; children: React.ReactNode }) {
  return <NavCtx.Provider value={value}>{children}</NavCtx.Provider>;
}
