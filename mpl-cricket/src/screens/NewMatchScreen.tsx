import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNav } from '../nav';
import { startMatch } from '../scoring';
import { uid, useStore } from '../store';
import { C, R } from '../theme';
import type { Match } from '../types';
import { Btn, Card, Chips, Field, Header, Row, Screen, TeamBadge, s } from '../ui';

const today = () => new Date().toISOString().slice(0, 10);

export default function NewMatchScreen() {
  const nav = useNav();
  const store = useStore();
  const { teams, players, matches } = store.data;
  const [teamA, setTeamA] = useState<string | undefined>();
  const [teamB, setTeamB] = useState<string | undefined>();
  const [overs, setOvers] = useState('10');
  const [venue, setVenue] = useState('');
  const [date, setDate] = useState(today());
  const [title, setTitle] = useState(`Match ${matches.length + 1}`);
  const [squads, setSquads] = useState<Record<string, string[]>>({});
  const [tossWinner, setTossWinner] = useState<string | undefined>();
  const [decision, setDecision] = useState<'bat' | 'bowl' | undefined>();

  const pickTeam = (slot: 'A' | 'B', id: string) => {
    const all = players.filter((p) => p.teamId === id).map((p) => p.id);
    setSquads((sq) => ({ ...sq, [id]: sq[id] ?? all }));
    if (slot === 'A') setTeamA(id);
    else setTeamB(id);
    setTossWinner(undefined);
  };

  const toggle = (teamId: string, pid: string) =>
    setSquads((sq) => {
      const cur = sq[teamId] ?? [];
      return { ...sq, [teamId]: cur.includes(pid) ? cur.filter((x) => x !== pid) : [...cur, pid] };
    });

  const oversN = parseInt(overs, 10);
  const valid =
    teamA &&
    teamB &&
    teamA !== teamB &&
    oversN > 0 &&
    oversN <= 50 &&
    (squads[teamA]?.length ?? 0) >= 2 &&
    (squads[teamB]?.length ?? 0) >= 2 &&
    /^\d{4}-\d{2}-\d{2}$/.test(date);

  const build = (): Match => ({
    id: uid(),
    title: title.trim() || `Match ${matches.length + 1}`,
    teamA: teamA!,
    teamB: teamB!,
    overs: oversN,
    venue: venue.trim(),
    date,
    status: 'upcoming',
    squads: { [teamA!]: squads[teamA!], [teamB!]: squads[teamB!] },
    innings: [],
    createdAt: Date.now(),
  });

  const squadPicker = (teamId?: string) => {
    if (!teamId) return null;
    const team = store.team(teamId);
    const tp = players.filter((p) => p.teamId === teamId);
    const sel = squads[teamId] ?? [];
    return (
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row>
            <TeamBadge team={team} size={28} />
            <Text style={s.h3}>{team?.name} playing XI</Text>
          </Row>
          <Text style={[s.muted, s.num]}>{sel.length} selected</Text>
        </Row>
        {tp.length < 2 ? (
          <Row style={{ justifyContent: 'space-between' }}>
            <Text style={[s.muted, { flex: 1 }]}>This team needs at least 2 players.</Text>
            <Btn label="Add players" small onPress={() => nav.push({ name: 'team', id: teamId })} />
          </Row>
        ) : null}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {tp.map((p) => {
            const on = sel.includes(p.id);
            return (
              <Pressable
                key={p.id}
                onPress={() => toggle(teamId, p.id)}
                style={{
                  borderRadius: R.md,
                  borderWidth: 1.5,
                  borderColor: on ? C.pitch : C.line,
                  backgroundColor: on ? C.pitchSoft : C.card,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                }}
              >
                <Text style={{ fontWeight: '700', color: on ? C.pitch : C.muted }}>
                  {on ? '✓ ' : ''}
                  {p.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>
    );
  };

  const teamOptions = teams.map((t) => ({ value: t.id, label: t.name }));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="New match" onBack={nav.pop} />
      <Screen>
        <Card style={{ gap: 14 }}>
          <Chips label="Team A" options={teamOptions.filter((o) => o.value !== teamB)} value={teamA} onChange={(v) => pickTeam('A', v)} />
          <Chips label="Team B" options={teamOptions.filter((o) => o.value !== teamA)} value={teamB} onChange={(v) => pickTeam('B', v)} />
        </Card>
        <Card style={{ gap: 14 }}>
          <Field label="Match name" value={title} onChangeText={setTitle} placeholder="Match 1, Semi-final…" />
          <Row style={{ gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Field label="Overs" value={overs} onChangeText={setOvers} keyboardType="number-pad" maxLength={2} />
            </View>
            <View style={{ flex: 2 }}>
              <Field label="Date (YYYY-MM-DD)" value={date} onChangeText={setDate} maxLength={10} />
            </View>
          </Row>
          <Field label="Ground / venue" value={venue} onChangeText={setVenue} placeholder="e.g. Manavi Ground" />
        </Card>
        {squadPicker(teamA)}
        {squadPicker(teamB)}
        {teamA && teamB ? (
          <Card style={{ gap: 14 }}>
            <Text style={s.h2}>Toss (to start now)</Text>
            <Chips
              label="Toss won by"
              options={[
                { value: teamA, label: store.team(teamA)?.name ?? '' },
                { value: teamB, label: store.team(teamB)?.name ?? '' },
              ]}
              value={tossWinner}
              onChange={setTossWinner}
            />
            <Chips
              label="Elected to"
              options={[
                { value: 'bat', label: 'Bat first' },
                { value: 'bowl', label: 'Bowl first' },
              ]}
              value={decision}
              onChange={setDecision}
            />
          </Card>
        ) : null}
        <Btn
          label="Start match now"
          kind="gold"
          disabled={!valid || !tossWinner || !decision}
          onPress={() => {
            const m = startMatch(build(), { winnerId: tossWinner!, decision: decision! });
            store.saveMatch(m);
            nav.replace({ name: 'match', id: m.id });
          }}
        />
        <Btn
          label="Schedule for later"
          kind="ghost"
          disabled={!valid}
          onPress={() => {
            store.saveMatch(build());
            nav.pop();
          }}
        />
      </Screen>
    </View>
  );
}
