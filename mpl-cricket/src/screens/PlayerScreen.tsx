import React, { useMemo } from 'react';
import { Text, View } from 'react-native';
import { useNav } from '../nav';
import { average, economy, oversText, playerStats, strikeRate } from '../scoring';
import { useStore } from '../store';
import { C } from '../theme';
import { Card, Header, Row, Screen, TeamBadge, s } from '../ui';

function Grid({ items }: { items: [string, string | number][] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {items.map(([k, v]) => (
        <View key={k} style={{ width: '33.33%', paddingVertical: 10, alignItems: 'center' }}>
          <Text style={[s.h2, s.num]}>{v}</Text>
          <Text style={s.label}>{k}</Text>
        </View>
      ))}
    </View>
  );
}

export default function PlayerScreen({ id }: { id: string }) {
  const nav = useNav();
  const store = useStore();
  const p = store.player(id);
  const st = useMemo(() => playerStats(store.data).get(id), [store.data, id]);
  const team = store.team(p?.teamId);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={p?.name ?? 'Player'} subtitle={team ? `${team.name} · ${p?.role}` : undefined} onBack={nav.pop} />
      <Screen>
        <Card>
          <Row>
            <TeamBadge team={team} size={56} />
            <View style={{ flex: 1 }}>
              <Text style={s.h2}>{p?.name}</Text>
              <Text style={s.muted}>
                {p?.role}
                {team?.captainId === id ? ' · Captain' : ''}
              </Text>
              <Text style={s.muted}>{st?.matches ?? 0} matches</Text>
            </View>
          </Row>
        </Card>
        <Text style={s.sectionTitle}>Batting</Text>
        <Card>
          <Grid
            items={[
              ['Runs', st?.runs ?? 0],
              ['Innings', st?.innings ?? 0],
              ['Highest', st ? `${st.highest}${st.highestNotOut && st.innings ? '*' : ''}` : 0],
              ['Average', st ? average(st.runs, st.innings - st.notOuts) : '-'],
              ['Strike rate', st ? strikeRate(st.runs, st.balls) : '-'],
              ['Balls', st?.balls ?? 0],
              ['4s', st?.fours ?? 0],
              ['6s', st?.sixes ?? 0],
              ['50s / 100s', `${st?.fifties ?? 0}/${st?.hundreds ?? 0}`],
            ]}
          />
        </Card>
        <Text style={s.sectionTitle}>Bowling</Text>
        <Card>
          <Grid
            items={[
              ['Wickets', st?.wickets ?? 0],
              ['Overs', oversText(st?.legal ?? 0)],
              ['Economy', st ? economy(st.runsConceded, st.legal) : '-'],
              ['Runs', st?.runsConceded ?? 0],
              ['Best', st?.best ? `${st.best.w}/${st.best.r}` : '-'],
              ['Maidens', st?.maidens ?? 0],
            ]}
          />
        </Card>
        <Text style={s.sectionTitle}>Fielding</Text>
        <Card>
          <Grid
            items={[
              ['Catches', st?.catches ?? 0],
              ['Run outs', st?.runOuts ?? 0],
              ['Stumpings', st?.stumpings ?? 0],
            ]}
          />
        </Card>
      </Screen>
    </View>
  );
}
