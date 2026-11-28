import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNav } from '../nav';
import { average, economy, oversText, playerStats, strikeRate, type PlayerStats } from '../scoring';
import { useStore } from '../store';
import { C } from '../theme';
import { Card, Empty, Header, Row, Screen, Segment, TeamBadge, s } from '../ui';

type Board = 'runs' | 'wickets' | 'sixes' | 'fielding';

const boards: Record<
  Board,
  { title: string; value: (p: PlayerStats) => number; show: (p: PlayerStats) => string; detail: (p: PlayerStats) => string }
> = {
  runs: {
    title: 'Most runs (Orange Cap)',
    value: (p) => p.runs,
    show: (p) => String(p.runs),
    detail: (p) =>
      `${p.innings} inn · Avg ${average(p.runs, p.innings - p.notOuts)} · SR ${strikeRate(p.runs, p.balls)} · HS ${p.highest}${p.highestNotOut ? '*' : ''}`,
  },
  wickets: {
    title: 'Most wickets (Purple Cap)',
    value: (p) => p.wickets * 1000 - p.runsConceded / Math.max(1, p.legal),
    show: (p) => String(p.wickets),
    detail: (p) =>
      `${oversText(p.legal)} ov · Econ ${economy(p.runsConceded, p.legal)} · Best ${p.best ? `${p.best.w}/${p.best.r}` : '-'}`,
  },
  sixes: {
    title: 'Most sixes',
    value: (p) => p.sixes,
    show: (p) => String(p.sixes),
    detail: (p) => `${p.fours} fours · ${p.runs} runs`,
  },
  fielding: {
    title: 'Best fielders',
    value: (p) => p.catches + p.runOuts + p.stumpings,
    show: (p) => String(p.catches + p.runOuts + p.stumpings),
    detail: (p) => `${p.catches} ct · ${p.runOuts} run outs · ${p.stumpings} st`,
  },
};

export default function StatsScreen() {
  const store = useStore();
  const nav = useNav();
  const [board, setBoard] = useState<Board>('runs');
  const stats = useMemo(() => playerStats(store.data), [store.data]);
  const b = boards[board];
  const list = [...stats.values()]
    .filter((p) => b.value(p) > 0 && store.player(p.id))
    .sort((x, y) => b.value(y) - b.value(x))
    .slice(0, 25);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Leaderboards" subtitle={`${store.data.leagueName} ${store.data.season}`} />
      <View style={{ backgroundColor: C.pitch, paddingHorizontal: 16, paddingBottom: 12 }}>
        <Segment
          value={board}
          onChange={setBoard}
          options={[
            { value: 'runs', label: 'Runs' },
            { value: 'wickets', label: 'Wickets' },
            { value: 'sixes', label: 'Sixes' },
            { value: 'fielding', label: 'Fielding' },
          ]}
        />
      </View>
      <Screen>
        <Text style={s.sectionTitle}>{b.title}</Text>
        {list.length === 0 ? <Empty title="No stats yet" body="Leaderboards update after every ball you score." /> : null}
        {list.map((p, i) => {
          const pl = store.player(p.id)!;
          const t = store.team(pl.teamId);
          return (
            <Pressable key={p.id} onPress={() => nav.push({ name: 'player', id: p.id })}>
              <Card style={i === 0 ? { borderColor: C.gold, borderWidth: 2 } : undefined}>
                <Row>
                  <Text style={[s.h3, { width: 22, color: i === 0 ? C.gold : C.muted }]}>{i + 1}</Text>
                  <TeamBadge team={t} size={34} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.h3}>{pl.name}</Text>
                    <Text style={[s.muted, { fontSize: 12 }]}>{b.detail(p)}</Text>
                  </View>
                  <Text style={[s.h1, s.num, { color: C.pitch }]}>{b.show(p)}</Text>
                </Row>
              </Card>
            </Pressable>
          );
        })}
      </Screen>
    </View>
  );
}
