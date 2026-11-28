import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { MatchCard } from '../components';
import { useNav } from '../nav';
import { useStore } from '../store';
import { C } from '../theme';
import type { MatchStatus } from '../types';
import { Btn, Empty, Header, Screen, Segment } from '../ui';

type Filter = 'live' | 'upcoming' | 'completed';

export default function HomeScreen() {
  const { data } = useStore();
  const nav = useNav();
  const live = data.matches.filter((m) => m.status === 'live');
  const [filter, setFilter] = useState<Filter>(live.length ? 'live' : 'upcoming');
  const want: Record<Filter, MatchStatus[]> = {
    live: ['live'],
    upcoming: ['upcoming'],
    completed: ['completed', 'abandoned'],
  };
  const list = data.matches
    .filter((m) => want[filter].includes(m.status))
    .sort((a, b) =>
      filter === 'upcoming'
        ? a.date.localeCompare(b.date) || a.createdAt - b.createdAt
        : b.date.localeCompare(a.date) || b.createdAt - a.createdAt,
    );

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={data.leagueName} subtitle={`Season ${data.season}`} />
      <View style={{ backgroundColor: C.pitch, paddingHorizontal: 16, paddingBottom: 12 }}>
        <Segment
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'live', label: `Live${live.length ? ` (${live.length})` : ''}` },
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'completed', label: 'Results' },
          ]}
        />
      </View>
      <Screen>
        {data.teams.length < 2 ? (
          <Empty
            title="Set up your league"
            body="Add at least two teams with their players, then schedule your first match."
            action={<Btn label="Add teams" onPress={() => nav.setTab('teams')} style={{ marginTop: 8 }} />}
          />
        ) : (
          <>
            <Btn label="+ New match" kind="gold" onPress={() => nav.push({ name: 'newMatch' })} />
            {list.length === 0 ? (
              <Text style={{ color: C.muted, textAlign: 'center', marginTop: 24 }}>
                {filter === 'live'
                  ? 'No match in progress. Start one from Upcoming or create a new match.'
                  : filter === 'upcoming'
                    ? 'No upcoming fixtures.'
                    : 'No results yet.'}
              </Text>
            ) : null}
            {list.map((m) => (
              <MatchCard key={m.id} match={m} onPress={() => nav.push({ name: 'match', id: m.id })} />
            ))}
          </>
        )}
      </Screen>
    </View>
  );
}
