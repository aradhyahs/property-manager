import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { MatchCard } from '../components';
import { useNav } from '../nav';
import { pointsTable } from '../scoring';
import { uid, useStore } from '../store';
import { C } from '../theme';
import type { Player, Role } from '../types';
import { Btn, Card, Chips, Confirm, Field, Header, Pill, Row, Screen, Sheet, s } from '../ui';
import { TeamForm } from './TeamsScreen';

const ROLES: Role[] = ['Batter', 'Bowler', 'All-rounder', 'Wicket-keeper'];

function PlayerForm({
  teamId,
  initial,
  visible,
  onClose,
}: {
  teamId: string;
  initial?: Player;
  visible: boolean;
  onClose: () => void;
}) {
  const store = useStore();
  const [name, setName] = useState(initial?.name ?? '');
  const [role, setRole] = useState<Role>(initial?.role ?? 'Batter');
  const [confirm, setConfirm] = useState(false);
  const team = store.team(teamId);
  const save = (keepOpen: boolean) => {
    store.savePlayer({ id: initial?.id ?? uid(), name: name.trim(), role, teamId });
    setName('');
    if (!keepOpen) onClose();
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={initial ? 'Edit player' : `Add player to ${team?.short}`}>
      <Field label="Player name" value={name} onChangeText={setName} placeholder="Full name" autoFocus={!initial} />
      <Chips label="Role" options={ROLES.map((r) => ({ value: r, label: r }))} value={role} onChange={setRole} />
      {initial ? (
        <>
          <Btn label="Save player" disabled={!name.trim()} onPress={() => save(false)} />
          {team?.captainId !== initial.id ? (
            <Btn
              label="Make captain"
              kind="ghost"
              onPress={() => {
                if (team) store.saveTeam({ ...team, captainId: initial.id });
                onClose();
              }}
            />
          ) : null}
          <Btn label="Remove player" kind="danger" onPress={() => setConfirm(true)} />
        </>
      ) : (
        <Row style={{ gap: 8 }}>
          <Btn label="Add & next" kind="ghost" style={{ flex: 1 }} disabled={!name.trim()} onPress={() => save(true)} />
          <Btn label="Add player" style={{ flex: 1 }} disabled={!name.trim()} onPress={() => save(false)} />
        </Row>
      )}
      <Confirm
        visible={confirm}
        title={`Remove ${initial?.name}?`}
        body="Their name will show as a dash on old scorecards."
        confirmLabel="Remove"
        onCancel={() => setConfirm(false)}
        onConfirm={() => {
          setConfirm(false);
          if (initial) store.deletePlayer(initial.id);
          onClose();
        }}
      />
    </Sheet>
  );
}

export default function TeamScreen({ id }: { id: string }) {
  const nav = useNav();
  const store = useStore();
  const team = store.team(id);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Player | undefined>();
  const [editTeam, setEditTeam] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  if (!team) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Header title="Team" onBack={nav.pop} />
      </View>
    );
  }
  const squad = store.data.players.filter((p) => p.teamId === id);
  const row = pointsTable(store.data).find((r) => r.teamId === id);
  const matches = store.data.matches
    .filter((m) => m.teamA === id || m.teamB === id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const hasMatches = matches.length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header
        title={team.name}
        subtitle={`${squad.length} players`}
        onBack={nav.pop}
        right={
          <Pressable onPress={() => setEditTeam(true)} hitSlop={10}>
            <Text style={{ color: C.gold, fontWeight: '800' }}>Edit</Text>
          </Pressable>
        }
      />
      <Screen>
        {row ? (
          <Card>
            <Row style={{ justifyContent: 'space-around' }}>
              {[
                ['P', row.played],
                ['W', row.won],
                ['L', row.lost],
                ['Pts', row.points],
                ['NRR', (row.nrr >= 0 ? '+' : '') + row.nrr.toFixed(3)],
              ].map(([k, v]) => (
                <View key={String(k)} style={{ alignItems: 'center' }}>
                  <Text style={[s.h2, s.num]}>{v}</Text>
                  <Text style={s.label}>{k}</Text>
                </View>
              ))}
            </Row>
          </Card>
        ) : null}
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.sectionTitle}>Squad</Text>
          <Btn label="+ Add player" small onPress={() => setAdding(true)} />
        </Row>
        <Card style={{ padding: 0 }}>
          {squad.length === 0 ? (
            <Text style={[s.muted, { padding: 16 }]}>No players yet. Add the squad to start scoring.</Text>
          ) : null}
          {squad.map((p, i) => (
            <Pressable
              key={p.id}
              onPress={() => nav.push({ name: 'player', id: p.id })}
              onLongPress={() => setEditing(p)}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingHorizontal: 16,
                paddingVertical: 12,
                gap: 10,
                borderTopWidth: i ? 1 : 0,
                borderTopColor: C.line,
              }}
            >
              <View style={{ flex: 1 }}>
                <Text style={s.h3}>{p.name}</Text>
                <Text style={s.muted}>{p.role}</Text>
              </View>
              {team.captainId === p.id ? <Pill text="C" color={C.ink} bg={C.gold} /> : null}
              <Pressable onPress={() => setEditing(p)} hitSlop={8}>
                <Text style={{ color: C.pitch, fontWeight: '700' }}>Edit</Text>
              </Pressable>
            </Pressable>
          ))}
        </Card>
        {hasMatches ? <Text style={s.sectionTitle}>Matches</Text> : null}
        {matches.map((m) => (
          <MatchCard key={m.id} match={m} onPress={() => nav.push({ name: 'match', id: m.id })} />
        ))}
        <Btn
          label={hasMatches ? 'Delete team (has matches)' : 'Delete team'}
          kind="ghost"
          disabled={hasMatches}
          onPress={() => setConfirmDelete(true)}
        />
      </Screen>
      <PlayerForm key={'new' + adding} teamId={id} visible={adding} onClose={() => setAdding(false)} />
      {editing ? (
        <PlayerForm key={editing.id} teamId={id} initial={editing} visible onClose={() => setEditing(undefined)} />
      ) : null}
      <TeamForm key={team.id + editTeam} initial={team} visible={editTeam} onClose={() => setEditTeam(false)} />
      <Confirm
        visible={confirmDelete}
        title={`Delete ${team.name}?`}
        body="The team and all its players are removed."
        confirmLabel="Delete"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          store.deleteTeam(id);
          nav.pop();
        }}
      />
    </View>
  );
}
