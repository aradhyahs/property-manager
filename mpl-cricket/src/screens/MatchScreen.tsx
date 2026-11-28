import React, { useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { BallChip, Scorecard, formatDate, liveStatusText, shareText } from '../components';
import { useNav } from '../nav';
import {
  BALLS_PER_OVER,
  addBall,
  closeInnings,
  computeResult,
  oversText,
  runRate,
  startMatch,
  strikeRate,
  economy,
  summarize,
  target,
  undoBall,
} from '../scoring';
import { useStore } from '../store';
import { C, R } from '../theme';
import type { Ball, ExtraType, Match, WicketKind } from '../types';
import { Btn, Card, Chips, Confirm, Header, Pill, Row, Screen, Segment, Sheet, TeamBadge, s } from '../ui';

type View_ = 'live' | 'scorecard' | 'info';

export default function MatchScreen({ id }: { id: string }) {
  const nav = useNav();
  const store = useStore();
  const match = store.data.matches.find((m) => m.id === id);
  const [tab, setTab] = useState<View_>('live');
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!match) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        <Header title="Match" onBack={nav.pop} />
        <Screen>
          <Text style={s.muted}>This match was deleted.</Text>
        </Screen>
      </View>
    );
  }
  const a = store.team(match.teamA);
  const b = store.team(match.teamB);
  const share = () => {
    Share.share({ message: shareText(match, store.data) }).catch(() => {});
  };

  const tabs: { value: View_; label: string }[] =
    match.status === 'live'
      ? [
          { value: 'live', label: 'Live' },
          { value: 'scorecard', label: 'Scorecard' },
          { value: 'info', label: 'Info' },
        ]
      : [
          { value: 'scorecard', label: 'Scorecard' },
          { value: 'info', label: 'Info' },
        ];
  const current = tabs.some((t) => t.value === tab) ? tab : tabs[0].value;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header
        title={`${a?.short ?? '?'} vs ${b?.short ?? '?'}`}
        subtitle={`${match.title} · ${formatDate(match.date)}`}
        onBack={nav.pop}
        right={
          match.status !== 'upcoming' ? (
            <Pressable onPress={share} hitSlop={10} style={st.shareBtn}>
              <Text style={{ color: C.ink, fontWeight: '800' }}>Share</Text>
            </Pressable>
          ) : null
        }
      />
      {match.status === 'upcoming' ? (
        <TossAndStart match={match} onDelete={() => setConfirmDelete(true)} />
      ) : (
        <>
          <View style={{ backgroundColor: C.pitch, paddingHorizontal: 16, paddingBottom: 12 }}>
            <Segment options={tabs} value={current} onChange={setTab} />
          </View>
          {current === 'live' ? <LiveScoring match={match} /> : null}
          {current === 'scorecard' ? <FullScorecard match={match} /> : null}
          {current === 'info' ? <MatchInfo match={match} onDelete={() => setConfirmDelete(true)} /> : null}
        </>
      )}
      <Confirm
        visible={confirmDelete}
        title="Delete this match?"
        body="All balls scored in this match are removed and the points table is recalculated."
        confirmLabel="Delete match"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          store.deleteMatch(match.id);
          nav.pop();
        }}
      />
    </View>
  );
}

/* ---------- Toss ---------- */

function TossAndStart({ match, onDelete }: { match: Match; onDelete: () => void }) {
  const store = useStore();
  const [winner, setWinner] = useState<string | undefined>(match.toss?.winnerId);
  const [decision, setDecision] = useState<'bat' | 'bowl' | undefined>(match.toss?.decision);
  const a = store.team(match.teamA);
  const b = store.team(match.teamB);
  return (
    <Screen>
      <Card style={{ gap: 14 }}>
        <Row style={{ justifyContent: 'space-around' }}>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <TeamBadge team={a} size={56} />
            <Text style={s.h3}>{a?.name}</Text>
          </View>
          <Text style={[s.h2, { color: C.muted }]}>vs</Text>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <TeamBadge team={b} size={56} />
            <Text style={s.h3}>{b?.name}</Text>
          </View>
        </Row>
        <Text style={[s.muted, { textAlign: 'center' }]}>
          {match.overs} overs{match.venue ? ` · ${match.venue}` : ''}
        </Text>
      </Card>
      <Card style={{ gap: 14 }}>
        <Text style={s.h2}>Toss</Text>
        <Chips
          label="Who won the toss?"
          options={[
            { value: match.teamA, label: a?.name ?? 'Team A' },
            { value: match.teamB, label: b?.name ?? 'Team B' },
          ]}
          value={winner}
          onChange={setWinner}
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
        <Btn
          label="Start match"
          kind="gold"
          disabled={!winner || !decision}
          onPress={() => store.saveMatch(startMatch(match, { winnerId: winner!, decision: decision! }))}
        />
      </Card>
      <Btn label="Delete match" kind="ghost" onPress={onDelete} />
    </Screen>
  );
}

/* ---------- Live scoring ---------- */

const WICKET_KINDS: WicketKind[] = ['bowled', 'caught', 'lbw', 'run out', 'stumped', 'hit wicket'];

function LiveScoring({ match }: { match: Match }) {
  const store = useStore();
  const name = (pid?: string) => store.player(pid)?.name ?? '—';
  const idx = match.innings.length - 1;
  const inn = match.innings[idx];
  const sm = useMemo(() => summarize(inn), [inn]);
  const [mode, setMode] = useState<ExtraType>(null);
  const [wicketOpen, setWicketOpen] = useState(false);
  const [endOpen, setEndOpen] = useState(false);
  const [bowlerPicker, setBowlerPicker] = useState(false);

  const battingTeam = store.team(inn.battingTeamId);
  const bowlingSquad = match.squads[inn.bowlingTeamId] ?? [];
  const battingSquad = match.squads[inn.battingTeamId] ?? [];
  const outIds = new Set(sm.batters.filter((x) => x.out).map((x) => x.id));
  const available = battingSquad.filter((p) => !outIds.has(p) && p !== inn.striker && p !== inn.nonStriker);

  const t = target(match);
  const ballsLeft = match.overs * BALLS_PER_OVER - sm.legal;

  const save = (m: Match) => store.saveMatch(m);
  const setInn = (patch: Partial<typeof inn>) => {
    const m = structuredClone(match);
    Object.assign(m.innings[idx], patch);
    save(m);
  };

  const needsBatters = !inn.striker || !inn.nonStriker;
  const needsBowler = !inn.bowler;
  const ready = !needsBatters && !needsBowler;

  const deliver = (runs: number, wicket?: Ball['wicket']) => {
    if (!ready) return;
    let bat = runs;
    let extraRuns = 0;
    if (mode === 'wd') {
      bat = 0;
      extraRuns = 1 + runs;
    } else if (mode === 'nb') {
      extraRuns = 1;
    } else if (mode === 'b' || mode === 'lb') {
      bat = 0;
      extraRuns = runs;
    }
    const ball: Ball = {
      striker: inn.striker!,
      nonStriker: inn.nonStriker!,
      bowler: inn.bowler!,
      bat,
      extra: mode,
      extraRuns,
      wicket,
    };
    save(addBall(match, ball, store.data.teams));
    setMode(null);
  };

  const strikerLine = sm.batters.find((x) => x.id === inn.striker);
  const nonStrikerLine = sm.batters.find((x) => x.id === inn.nonStriker);
  const bowlerLine = sm.bowlers.find((x) => x.id === inn.bowler);

  // a new bowler can't bowl two overs in a row
  const lastOverBowler = (() => {
    const legalBalls = inn.balls.filter((x) => x.extra !== 'wd' && x.extra !== 'nb');
    if (legalBalls.length === 0 || legalBalls.length % BALLS_PER_OVER !== 0) return undefined;
    return inn.balls[inn.balls.length - 1]?.bowler;
  })();

  return (
    <Screen>
      {/* score header */}
      <Card style={{ backgroundColor: C.pitchDark, borderColor: C.pitchDark, gap: 6 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row>
            <TeamBadge team={battingTeam} size={30} />
            <Text style={{ color: '#BFD8CC', fontWeight: '700' }}>
              {battingTeam?.name} · {idx === 0 ? '1st' : '2nd'} innings
            </Text>
          </Row>
          <Pill text="● LIVE" color={C.white} bg={C.live} />
        </Row>
        <Text style={[st.bigScore, s.num]}>
          {sm.runs}/{sm.wickets}
          <Text style={st.bigOvers}>
            {'  '}({oversText(sm.legal)}/{match.overs})
          </Text>
        </Text>
        <Row style={{ gap: 16, flexWrap: 'wrap' }}>
          <Text style={st.meta}>CRR {runRate(sm.runs, sm.legal).toFixed(2)}</Text>
          {t !== undefined ? (
            <>
              <Text style={st.meta}>Target {t}</Text>
              <Text style={st.meta}>
                RRR {ballsLeft > 0 ? runRate(t - sm.runs, ballsLeft).toFixed(2) : '-'}
              </Text>
            </>
          ) : null}
          <Text style={st.meta}>
            P'ship {sm.partnership.runs}({sm.partnership.balls})
          </Text>
        </Row>
        <Text style={{ color: C.gold, fontWeight: '700', marginTop: 2 }}>
          {liveStatusText(match, store.data)}
        </Text>
      </Card>

      {/* batters + bowler */}
      <Card style={{ padding: 0 }}>
        {[
          { id: inn.striker, line: strikerLine, strike: true },
          { id: inn.nonStriker, line: nonStrikerLine, strike: false },
        ].map((row, i) => (
          <View key={i} style={st.playerRow}>
            <Text style={[s.h3, { flex: 1 }, row.strike && { color: C.pitch }]} numberOfLines={1}>
              {row.id ? `${name(row.id)}${row.strike ? ' 🏏' : ''}` : 'Select batter'}
            </Text>
            <Text style={[s.h3, s.num]}>
              {row.line?.runs ?? 0}
              <Text style={s.muted}> ({row.line?.balls ?? 0})</Text>
            </Text>
            <Text style={[s.muted, s.num, { width: 78, textAlign: 'right' }]}>
              SR {strikeRate(row.line?.runs ?? 0, row.line?.balls ?? 0)}
            </Text>
          </View>
        ))}
        <Pressable style={[st.playerRow, { borderBottomWidth: 0 }]} onPress={() => setBowlerPicker(true)}>
          <Text style={[s.h3, { flex: 1 }]} numberOfLines={1}>
            ⚾ {inn.bowler ? name(inn.bowler) : 'Select bowler'}
          </Text>
          <Text style={[s.h3, s.num]}>
            {bowlerLine ? `${bowlerLine.wickets}-${bowlerLine.runs}` : '0-0'}
            <Text style={s.muted}> ({oversText(bowlerLine?.legal ?? 0)})</Text>
          </Text>
          <Text style={[s.muted, s.num, { width: 78, textAlign: 'right' }]}>
            Eco {economy(bowlerLine?.runs ?? 0, bowlerLine?.legal ?? 0)}
          </Text>
        </Pressable>
      </Card>

      {/* this over */}
      <Card style={{ gap: 8 }}>
        <Text style={s.label}>This over</Text>
        <Row style={{ flexWrap: 'wrap', gap: 6 }}>
          {sm.thisOver.length === 0 ? <Text style={s.muted}>New over</Text> : null}
          {sm.thisOver.map((ball, i) => (
            <BallChip key={i} ball={ball} />
          ))}
        </Row>
      </Card>

      {/* pickers */}
      {needsBatters ? (
        <PlayerPicker
          title={
            !inn.striker && !inn.nonStriker
              ? 'Select opening striker'
              : !inn.striker
                ? 'Select new batter (on strike)'
                : 'Select new batter (non-striker)'
          }
          ids={available}
          name={name}
          onPick={(pid) => setInn(!inn.striker ? { striker: pid } : { nonStriker: pid })}
          emptyText="No batters left. End the innings below."
        />
      ) : needsBowler ? (
        <PlayerPicker
          title={sm.legal === 0 ? 'Select opening bowler' : `Select bowler for over ${Math.floor(sm.legal / 6) + 1}`}
          ids={bowlingSquad.filter((p) => p !== lastOverBowler)}
          name={name}
          sub={(pid) => {
            const l = sm.bowlers.find((x) => x.id === pid);
            return l ? `${oversText(l.legal)} ov · ${l.wickets}-${l.runs}` : undefined;
          }}
          onPick={(pid) => setInn({ bowler: pid })}
        />
      ) : (
        <Card style={{ gap: 12 }}>
          <Row style={{ gap: 8 }}>
            {(
              [
                ['wd', 'Wide'],
                ['nb', 'No ball'],
                ['b', 'Bye'],
                ['lb', 'Leg bye'],
              ] as const
            ).map(([k, label]) => (
              <Pressable
                key={k}
                onPress={() => setMode(mode === k ? null : k)}
                style={[st.extraBtn, mode === k && { backgroundColor: C.gold, borderColor: C.gold }]}
              >
                <Text style={[st.extraText, mode === k && { color: C.ink }]}>{label}</Text>
              </Pressable>
            ))}
          </Row>
          {mode ? (
            <Text style={[s.muted, { color: C.ink }]}>
              {mode === 'wd'
                ? 'Wide: tap runs taken besides the wide (0 for just the wide).'
                : mode === 'nb'
                  ? 'No ball: tap runs scored off the bat.'
                  : 'Tap the number of runs taken.'}
            </Text>
          ) : null}
          <View style={st.pad}>
            {[0, 1, 2, 3, 4, 6].map((n) => (
              <Pressable
                key={n}
                onPress={() => deliver(n)}
                style={({ pressed }) => [
                  st.runBtn,
                  n === 4 && { backgroundColor: C.four },
                  n === 6 && { backgroundColor: C.six },
                  pressed && { opacity: 0.75 },
                ]}
              >
                <Text style={[st.runText, (n === 4 || n === 6) && { color: C.white }]}>{n}</Text>
              </Pressable>
            ))}
            <Pressable onPress={() => setWicketOpen(true)} style={[st.runBtn, { backgroundColor: C.red }]}>
              <Text style={[st.runText, { color: C.white }]}>OUT</Text>
            </Pressable>
            <Pressable onPress={() => deliver(5)} style={st.runBtn}>
              <Text style={st.runText}>5</Text>
            </Pressable>
          </View>
        </Card>
      )}

      <Row style={{ gap: 8 }}>
        <Btn
          label="↶ Undo"
          kind="ghost"
          small
          style={{ flex: 1 }}
          disabled={inn.balls.length === 0 && idx === 0}
          onPress={() => save(undoBall(match))}
        />
        <Btn
          label="⇄ Swap strike"
          kind="ghost"
          small
          style={{ flex: 1 }}
          disabled={needsBatters}
          onPress={() => setInn({ striker: inn.nonStriker, nonStriker: inn.striker })}
        />
        <Btn label="End innings" kind="ghost" small style={{ flex: 1 }} onPress={() => setEndOpen(true)} />
      </Row>

      <WicketSheet
        visible={wicketOpen}
        onClose={() => setWicketOpen(false)}
        match={match}
        name={name}
        onConfirm={(w, runs) => {
          setWicketOpen(false);
          deliver(runs, w);
        }}
      />

      <Sheet visible={bowlerPicker} onClose={() => setBowlerPicker(false)} title="Change bowler">
        <Text style={s.muted}>Use this for an injury or a wrong selection mid-over.</Text>
        {bowlingSquad.map((pid) => (
          <Btn
            key={pid}
            label={name(pid)}
            kind={pid === inn.bowler ? 'primary' : 'ghost'}
            small
            onPress={() => {
              setBowlerPicker(false);
              setInn({ bowler: pid });
            }}
          />
        ))}
      </Sheet>

      <Confirm
        visible={endOpen}
        title={idx === 0 ? 'End 1st innings?' : 'End the match?'}
        body={
          idx === 0
            ? `${battingTeam?.name} finish on ${sm.runs}/${sm.wickets}. The chase starts next.`
            : 'The result is worked out from the current scores.'
        }
        confirmLabel="End innings"
        onCancel={() => setEndOpen(false)}
        onConfirm={() => {
          setEndOpen(false);
          const m = structuredClone(match);
          closeInnings(m, store.data.teams);
          save(m);
        }}
      />
    </Screen>
  );
}

function PlayerPicker({
  title,
  ids,
  name,
  onPick,
  sub,
  emptyText,
}: {
  title: string;
  ids: string[];
  name: (id?: string) => string;
  onPick: (id: string) => void;
  sub?: (id: string) => string | undefined;
  emptyText?: string;
}) {
  return (
    <Card style={{ gap: 10, borderColor: C.gold, borderWidth: 2 }}>
      <Text style={s.h2}>{title}</Text>
      {ids.length === 0 ? <Text style={s.muted}>{emptyText ?? 'No players available.'}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {ids.map((pid) => (
          <Pressable key={pid} onPress={() => onPick(pid)} style={st.pickBtn}>
            <Text style={s.h3}>{name(pid)}</Text>
            {sub?.(pid) ? <Text style={[s.muted, { fontSize: 12 }]}>{sub(pid)}</Text> : null}
          </Pressable>
        ))}
      </View>
    </Card>
  );
}

function WicketSheet({
  visible,
  onClose,
  match,
  name,
  onConfirm,
}: {
  visible: boolean;
  onClose: () => void;
  match: Match;
  name: (id?: string) => string;
  onConfirm: (w: NonNullable<Ball['wicket']>, runs: number) => void;
}) {
  const inn = match.innings[match.innings.length - 1];
  const [kind, setKind] = useState<WicketKind>('bowled');
  const [outId, setOutId] = useState<string | undefined>();
  const [fielder, setFielder] = useState<string | undefined>();
  const [runs, setRuns] = useState(0);
  const needsFielder = kind === 'caught' || kind === 'run out' || kind === 'stumped';
  const who = kind === 'run out' ? outId ?? inn.striker : inn.striker;
  const fielders = match.squads[inn.bowlingTeamId] ?? [];
  return (
    <Sheet visible={visible} onClose={onClose} title="Wicket">
      <Chips
        label="How out?"
        options={WICKET_KINDS.map((k) => ({ value: k, label: k[0].toUpperCase() + k.slice(1) }))}
        value={kind}
        onChange={(k) => {
          setKind(k);
          setFielder(undefined);
        }}
      />
      {kind === 'run out' ? (
        <>
          <Chips
            label="Who is out?"
            options={[
              { value: inn.striker ?? '', label: `${name(inn.striker)} (striker)` },
              { value: inn.nonStriker ?? '', label: `${name(inn.nonStriker)} (non-striker)` },
            ]}
            value={who}
            onChange={setOutId}
          />
          <Chips
            label="Runs completed before the run out"
            options={[0, 1, 2, 3].map((n) => ({ value: n, label: String(n) }))}
            value={runs}
            onChange={setRuns}
          />
        </>
      ) : null}
      {needsFielder ? (
        <Chips
          label={kind === 'stumped' ? 'Wicket-keeper' : kind === 'caught' ? 'Caught by' : 'Fielder (optional)'}
          options={fielders.map((f) => ({ value: f, label: name(f) }))}
          value={fielder}
          onChange={setFielder}
        />
      ) : null}
      <Btn
        label={`Confirm: ${name(who)} out`}
        kind="danger"
        disabled={(kind === 'caught' || kind === 'stumped') && !fielder}
        onPress={() => {
          onConfirm({ kind, outId: who!, fielderId: fielder }, kind === 'run out' ? runs : 0);
          setKind('bowled');
          setOutId(undefined);
          setFielder(undefined);
          setRuns(0);
        }}
      />
    </Sheet>
  );
}

/* ---------- Scorecard + info ---------- */

function FullScorecard({ match }: { match: Match }) {
  const store = useStore();
  const potm = match.status === 'completed' ? playerOfMatch(match) : undefined;
  return (
    <Screen>
      {match.result ? (
        <Card style={{ backgroundColor: C.goldSoft, borderColor: C.gold, gap: 4 }}>
          <Text style={[s.h2]}>🏆 {match.result.text}</Text>
          {potm ? (
            <Text style={s.body}>
              Player of the match: <Text style={{ fontWeight: '800' }}>{store.player(potm)?.name}</Text>
            </Text>
          ) : null}
        </Card>
      ) : null}
      {match.innings
        .filter((i) => i.balls.length > 0 || !i.closed)
        .map((inn, i) => (
          <Scorecard key={i} match={match} inn={inn} />
        ))}
    </Screen>
  );
}

/** Simple impact score: runs + strike-rate bonus + 20 per wicket + 8 per catch/run-out. */
function playerOfMatch(m: Match): string | undefined {
  const score = new Map<string, number>();
  const add = (id: string | undefined, n: number) => id && score.set(id, (score.get(id) ?? 0) + n);
  for (const inn of m.innings) {
    const sm = summarize(inn);
    for (const b of sm.batters) add(b.id, b.runs + (b.balls >= 10 ? (b.runs / b.balls - 1) * 10 : 0));
    for (const b of sm.bowlers) add(b.id, b.wickets * 20 + b.maidens * 5 - Math.max(0, b.runs - b.legal * 1.3) * 0.5);
    for (const ball of inn.balls) if (ball.wicket?.fielderId) add(ball.wicket.fielderId, 8);
  }
  let best: string | undefined;
  let bestScore = -Infinity;
  const winners = m.result?.winnerId ? new Set(m.squads[m.result.winnerId] ?? []) : null;
  for (const [id, v] of score) {
    const val = v + (winners?.has(id) ? 5 : 0);
    if (val > bestScore) {
      bestScore = val;
      best = id;
    }
  }
  return best;
}

function MatchInfo({ match, onDelete }: { match: Match; onDelete: () => void }) {
  const store = useStore();
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const rows: [string, string][] = [
    ['Match', match.title],
    ['Date', formatDate(match.date)],
    ['Venue', match.venue || '—'],
    ['Overs', String(match.overs)],
  ];
  if (match.toss)
    rows.push([
      'Toss',
      `${store.team(match.toss.winnerId)?.name} won and chose to ${match.toss.decision}`,
    ]);
  return (
    <Screen>
      <Card style={{ gap: 10 }}>
        {rows.map(([k, v]) => (
          <Row key={k} style={{ alignItems: 'flex-start' }}>
            <Text style={[s.label, { width: 70, marginTop: 2 }]}>{k}</Text>
            <Text style={[s.body, { flex: 1 }]}>{v}</Text>
          </Row>
        ))}
      </Card>
      {[match.teamA, match.teamB].map((tid) => (
        <Card key={tid} style={{ gap: 8 }}>
          <Row>
            <TeamBadge team={store.team(tid)} size={28} />
            <Text style={s.h3}>{store.team(tid)?.name} playing XI</Text>
          </Row>
          <Text style={s.muted}>
            {(match.squads[tid] ?? []).map((p) => store.player(p)?.name ?? '—').join(', ')}
          </Text>
        </Card>
      ))}
      {match.status === 'live' ? (
        <Btn label="Abandon match (no result)" kind="ghost" onPress={() => setConfirmAbandon(true)} />
      ) : null}
      {match.status === 'completed' && !match.result ? (
        <Btn
          label="Recalculate result"
          kind="ghost"
          onPress={() => store.saveMatch({ ...match, result: computeResult(match, store.data.teams) })}
        />
      ) : null}
      <Btn label="Delete match" kind="danger" onPress={onDelete} />
      <Confirm
        visible={confirmAbandon}
        title="Abandon match?"
        body="Both teams get 1 point. Scores so far stay on the scorecard."
        confirmLabel="Abandon"
        onCancel={() => setConfirmAbandon(false)}
        onConfirm={() => {
          setConfirmAbandon(false);
          store.saveMatch({ ...match, status: 'abandoned', result: { text: 'No result (abandoned)' } });
        }}
      />
    </Screen>
  );
}

const st = StyleSheet.create({
  shareBtn: { backgroundColor: C.gold, borderRadius: 99, paddingHorizontal: 14, paddingVertical: 7 },
  bigScore: { color: C.white, fontSize: 44, fontWeight: '900', letterSpacing: -1 },
  bigOvers: { color: '#BFD8CC', fontSize: 18, fontWeight: '600', letterSpacing: 0 },
  meta: { color: '#DDEBE4', fontSize: 13, fontWeight: '600' },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  extraBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: R.md,
    borderWidth: 1.5,
    borderColor: C.line,
    alignItems: 'center',
  },
  extraText: { fontWeight: '700', color: C.ink, fontSize: 13 },
  pad: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  runBtn: {
    width: '22%',
    flexGrow: 1,
    aspectRatio: 1.2,
    borderRadius: R.lg,
    backgroundColor: C.pitchSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  runText: { fontSize: 26, fontWeight: '900', color: C.pitch },
  pickBtn: {
    borderWidth: 1.5,
    borderColor: C.line,
    borderRadius: R.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: C.bg,
  },
});
