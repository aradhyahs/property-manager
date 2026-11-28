import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useNav } from '../nav';
import { pointsTable } from '../scoring';
import { useStore } from '../store';
import { C } from '../theme';
import { Card, Empty, Header, Screen, TeamBadge, s } from '../ui';

const formColor = { W: C.pitch, L: C.red, T: C.gold, N: C.muted };

export default function TableScreen() {
  const store = useStore();
  const nav = useNav();
  const rows = pointsTable(store.data);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="Points table" subtitle={`${store.data.leagueName} ${store.data.season}`} />
      <Screen>
        {rows.length === 0 ? (
          <Empty title="No teams yet" body="The table fills in as matches are completed." />
        ) : (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <View style={[st.row, { backgroundColor: C.pitchSoft }]}>
              <Text style={[st.th, { width: 22 }]}>#</Text>
              <Text style={[st.th, { flex: 1 }]}>Team</Text>
              {['P', 'W', 'L', 'T/NR'].map((h) => (
                <Text key={h} style={[st.th, st.c, h === 'T/NR' && { width: 38 }]}>
                  {h}
                </Text>
              ))}
              <Text style={[st.th, st.nrr]}>NRR</Text>
              <Text style={[st.th, st.c]}>Pts</Text>
            </View>
            {rows.map((r, i) => {
              const t = store.team(r.teamId);
              return (
                <Pressable key={r.teamId} onPress={() => nav.push({ name: 'team', id: r.teamId })}>
                  <View style={[st.row, i < 4 && r.played > 0 && { backgroundColor: '#F7FBF9' }]}>
                    <Text style={[st.td, { width: 22, color: C.muted }]}>{i + 1}</Text>
                    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <TeamBadge team={t} size={26} />
                      <View style={{ flex: 1 }}>
                        <Text style={[st.td, { fontWeight: '800' }]} numberOfLines={1}>
                          {t?.short}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 3, marginTop: 3 }}>
                          {r.form.map((f, j) => (
                            <View key={j} style={[st.form, { backgroundColor: formColor[f] }]}>
                              <Text style={st.formText}>{f}</Text>
                            </View>
                          ))}
                        </View>
                      </View>
                    </View>
                    <Text style={[st.td, st.c]}>{r.played}</Text>
                    <Text style={[st.td, st.c]}>{r.won}</Text>
                    <Text style={[st.td, st.c]}>{r.lost}</Text>
                    <Text style={[st.td, st.c, { width: 38 }]}>{r.tied + r.nr}</Text>
                    <Text style={[st.td, st.nrr]}>{(r.nrr >= 0 ? '+' : '') + r.nrr.toFixed(3)}</Text>
                    <Text style={[st.td, st.c, { fontWeight: '900' }]}>{r.points}</Text>
                  </View>
                </Pressable>
              );
            })}
          </Card>
        )}
        <Text style={[s.muted, { fontSize: 12 }]}>
          Win 2 pts · Tie / no result 1 pt. Ties on points are split by net run rate. A side bowled out is
          counted as facing its full quota of overs. Top four are shaded.
        </Text>
      </Screen>
    </View>
  );
}

const st = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  th: { fontSize: 11, fontWeight: '800', color: C.muted },
  td: { fontSize: 14, color: C.ink, fontVariant: ['tabular-nums'] },
  c: { width: 26, textAlign: 'center' },
  nrr: { width: 68, textAlign: 'right', marginRight: 4 },
  form: { width: 14, height: 14, borderRadius: 3, alignItems: 'center', justifyContent: 'center' },
  formText: { color: C.white, fontSize: 9, fontWeight: '900' },
});
