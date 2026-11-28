import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, BackHandler, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { NavProvider, type Nav, type Route, type Tab } from './src/nav';
import HomeScreen from './src/screens/HomeScreen';
import MatchScreen from './src/screens/MatchScreen';
import MoreScreen from './src/screens/MoreScreen';
import NewMatchScreen from './src/screens/NewMatchScreen';
import PlayerScreen from './src/screens/PlayerScreen';
import StatsScreen from './src/screens/StatsScreen';
import TableScreen from './src/screens/TableScreen';
import TeamScreen from './src/screens/TeamScreen';
import TeamsScreen from './src/screens/TeamsScreen';
import { StoreProvider, useStore } from './src/store';
import { C } from './src/theme';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'matches', label: 'Matches', icon: '🏏' },
  { key: 'table', label: 'Table', icon: '🏆' },
  { key: 'stats', label: 'Stats', icon: '📊' },
  { key: 'teams', label: 'Teams', icon: '👥' },
  { key: 'more', label: 'League', icon: '⚙️' },
];

function Shell() {
  const { ready } = useStore();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('matches');
  const [stack, setStack] = useState<Route[]>([]);

  const nav = useMemo<Nav>(
    () => ({
      tab,
      setTab: (t) => {
        setStack([]);
        setTab(t);
      },
      push: (r) => setStack((st) => [...st, r]),
      pop: () => setStack((st) => st.slice(0, -1)),
      replace: (r) => setStack((st) => [...st.slice(0, -1), r]),
    }),
    [tab],
  );

  const onBack = useCallback(() => {
    if (stack.length) {
      setStack((st) => st.slice(0, -1));
      return true;
    }
    if (tab !== 'matches') {
      setTab('matches');
      return true;
    }
    return false;
  }, [stack.length, tab]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [onBack]);

  if (!ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: C.pitch }}>
        <ActivityIndicator color={C.gold} size="large" />
      </View>
    );
  }

  const top = stack[stack.length - 1];
  let screen: React.ReactNode;
  if (top?.name === 'match') screen = <MatchScreen key={top.id} id={top.id} />;
  else if (top?.name === 'newMatch') screen = <NewMatchScreen />;
  else if (top?.name === 'team') screen = <TeamScreen key={top.id} id={top.id} />;
  else if (top?.name === 'player') screen = <PlayerScreen key={top.id} id={top.id} />;
  else if (tab === 'matches') screen = <HomeScreen />;
  else if (tab === 'table') screen = <TableScreen />;
  else if (tab === 'stats') screen = <StatsScreen />;
  else if (tab === 'teams') screen = <TeamsScreen />;
  else screen = <MoreScreen />;

  return (
    <NavProvider value={nav}>
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <View style={{ flex: 1 }}>{screen}</View>
        <View style={[st.tabBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          {TABS.map((t) => {
            const on = t.key === tab && !top;
            return (
              <Pressable key={t.key} style={st.tab} onPress={() => nav.setTab(t.key)} accessibilityRole="tab">
                <Text style={{ fontSize: 20, opacity: on ? 1 : 0.55 }}>{t.icon}</Text>
                <Text style={[st.tabLabel, on && { color: C.pitch }]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </NavProvider>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Shell />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  tabBar: {
    flexDirection: 'row',
    backgroundColor: C.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: C.line,
    paddingTop: 8,
  },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  tabLabel: { fontSize: 11, fontWeight: '700', color: C.muted },
});
