import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { LeagueData, Match, Player, Team } from './types';

const KEY = 'mpl-cricket:v1';

export const emptyLeague = (): LeagueData => ({
  leagueName: 'Manavi Premier League',
  season: String(new Date().getFullYear()),
  teams: [],
  players: [],
  matches: [],
});

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

interface Store {
  ready: boolean;
  data: LeagueData;
  setLeague: (patch: Partial<Pick<LeagueData, 'leagueName' | 'season'>>) => void;
  saveTeam: (t: Team) => void;
  deleteTeam: (id: string) => void;
  savePlayer: (p: Player) => void;
  deletePlayer: (id: string) => void;
  saveMatch: (m: Match) => void;
  deleteMatch: (id: string) => void;
  replaceAll: (d: LeagueData) => void;
  team: (id?: string) => Team | undefined;
  player: (id?: string) => Player | undefined;
}

const Ctx = createContext<Store | null>(null);

function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  const i = list.findIndex((x) => x.id === item.id);
  if (i === -1) return [...list, item];
  const copy = list.slice();
  copy[i] = item;
  return copy;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<LeagueData>(emptyLeague);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setData({ ...emptyLeague(), ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    AsyncStorage.setItem(KEY, JSON.stringify(data)).catch(() => {});
  }, [data]);

  const update = useCallback((fn: (d: LeagueData) => LeagueData) => setData(fn), []);

  const store = useMemo<Store>(
    () => ({
      ready,
      data,
      setLeague: (patch) => update((d) => ({ ...d, ...patch })),
      saveTeam: (t) => update((d) => ({ ...d, teams: upsert(d.teams, t) })),
      deleteTeam: (id) =>
        update((d) => ({
          ...d,
          teams: d.teams.filter((t) => t.id !== id),
          players: d.players.filter((p) => p.teamId !== id),
        })),
      savePlayer: (p) => update((d) => ({ ...d, players: upsert(d.players, p) })),
      deletePlayer: (id) => update((d) => ({ ...d, players: d.players.filter((p) => p.id !== id) })),
      saveMatch: (m) => update((d) => ({ ...d, matches: upsert(d.matches, m) })),
      deleteMatch: (id) => update((d) => ({ ...d, matches: d.matches.filter((m) => m.id !== id) })),
      replaceAll: (d) => setData({ ...emptyLeague(), ...d }),
      team: (id) => data.teams.find((t) => t.id === id),
      player: (id) => data.players.find((p) => p.id === id),
    }),
    [data, ready, update],
  );

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
