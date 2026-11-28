import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useNav } from '../nav';
import { uid, useStore } from '../store';
import { C, TEAM_COLORS } from '../theme';
import type { Team } from '../types';
import { Btn, Card, Empty, Field, Header, Row, Screen, Sheet, TeamBadge, s } from '../ui';

export function TeamForm({
  initial,
  visible,
  onClose,
}: {
  initial?: Team;
  visible: boolean;
  onClose: () => void;
}) {
  const store = useStore();
  const [name, setName] = useState(initial?.name ?? '');
  const [short, setShort] = useState(initial?.short ?? '');
  const [color, setColor] = useState(initial?.color ?? TEAM_COLORS[store.data.teams.length % TEAM_COLORS.length]);
  const autoShort = name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 3)
    .toUpperCase();
  return (
    <Sheet visible={visible} onClose={onClose} title={initial ? 'Edit team' : 'New team'}>
      <Field label="Team name" value={name} onChangeText={setName} placeholder="e.g. Manavi Warriors" />
      <Field
        label="Short name (3 letters)"
        value={short}
        onChangeText={(t) => setShort(t.toUpperCase())}
        placeholder={autoShort || 'MWR'}
        maxLength={4}
        autoCapitalize="characters"
      />
      <Text style={s.label}>Team colour</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {TEAM_COLORS.map((c) => (
          <Pressable
            key={c}
            onPress={() => setColor(c)}
            accessibilityLabel={`Colour ${c}`}
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: c,
              borderWidth: color === c ? 3 : 0,
              borderColor: C.gold,
            }}
          />
        ))}
      </View>
      <Btn
        label={initial ? 'Save team' : 'Add team'}
        disabled={!name.trim()}
        onPress={() => {
          store.saveTeam({
            id: initial?.id ?? uid(),
            name: name.trim(),
            short: (short.trim() || autoShort || name.slice(0, 3)).toUpperCase(),
            color,
            captainId: initial?.captainId,
          });
          if (!initial) {
            setName('');
            setShort('');
          }
          onClose();
        }}
      />
    </Sheet>
  );
}

export default function TeamsScreen() {
  const { data } = useStore();
  const nav = useNav();
  const [adding, setAdding] = useState(false);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Teams" subtitle={`${data.teams.length} teams · ${data.players.length} players`} />
      <Screen>
        <Btn label="+ Add team" kind="gold" onPress={() => setAdding(true)} />
        {data.teams.length === 0 ? (
          <Empty title="No teams yet" body="Add each franchise in the league, then add its players." />
        ) : null}
        {data.teams.map((t) => {
          const n = data.players.filter((p) => p.teamId === t.id).length;
          const cap = data.players.find((p) => p.id === t.captainId);
          return (
            <Pressable key={t.id} onPress={() => nav.push({ name: 'team', id: t.id })}>
              <Card>
                <Row>
                  <TeamBadge team={t} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.h3}>{t.name}</Text>
                    <Text style={s.muted}>
                      {n} player{n === 1 ? '' : 's'}
                      {cap ? ` · Captain ${cap.name}` : ''}
                    </Text>
                  </View>
                  <Text style={{ color: C.muted, fontSize: 22 }}>›</Text>
                </Row>
              </Card>
            </Pressable>
          );
        })}
      </Screen>
      <TeamForm visible={adding} onClose={() => setAdding(false)} />
    </View>
  );
}
