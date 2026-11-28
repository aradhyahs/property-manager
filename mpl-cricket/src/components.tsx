import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { oversText, summarize, target, BALLS_PER_OVER, ballLabel, strikeRate, economy } from './scoring';
import { useStore } from './store';
import { C } from './theme';
import type { Ball, Innings, LeagueData, Match } from './types';
import { Card, Pill, Row, TeamBadge, s } from './ui';

export function formatDate(iso: string) {
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function inningsScore(m: Match, teamId: string) {
  const inn = m.innings.find((i) => i.battingTeamId === teamId);
  if (!inn) return null;
  const sm = summarize(inn);
  return { text: `${sm.runs}/${sm.wickets}`, overs: oversText(sm.legal) };
}

export function MatchCard({ match, onPress }: { match: Match; onPress: () => void }) {
  const { team, data } = useStore();
  const a = team(match.teamA);
  const b = team(match.teamB);
  const status =
    match.status === 'live' ? (
      <Pill text="● LIVE" color={C.white} bg={C.live} />
    ) : match.status === 'completed' ? (
      <Pill text="RESULT" />
    ) : match.status === 'abandoned' ? (
      <Pill text="NO RESULT" color={C.muted} bg={C.line} />
    ) : (
      <Pill text="UPCOMING" color={C.ink} bg={C.goldSoft} />
    );
  const line = (id: string, t = a) => {
    const sc = inningsScore(match, id);
    const batting = match.status === 'live' && match.innings[match.innings.length - 1]?.battingTeamId === id;
    return (
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ flex: 1 }}>
          <TeamBadge team={t} size={32} />
          <Text style={[s.h3, batting && { color: C.pitch }]} numberOfLines={1}>
            {t?.name ?? 'Unknown team'}
          </Text>
        </Row>
        {sc ? (
          <Text style={[s.h3, s.num]}>
            {sc.text} <Text style={s.muted}>({sc.overs})</Text>
          </Text>
        ) : null}
      </Row>
    );
  };
  let footer = `${match.overs} overs${match.venue ? ' · ' + match.venue : ''}`;
  if (match.result) footer = match.result.text;
  else if (match.status === 'live') footer = liveStatusText(match, data) ?? footer;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [{ opacity: pressed ? 0.85 : 1 }]}>
      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <Text style={s.muted}>
            {match.title} · {formatDate(match.date)}
          </Text>
          {status}
        </Row>
        {line(match.teamA, a)}
        {line(match.teamB, b)}
        <Text style={[s.muted, match.result && { color: C.pitch, fontWeight: '700' }]}>{footer}</Text>
      </Card>
    </Pressable>
  );
}

export function liveStatusText(m: Match, data: LeagueData): string | undefined {
  const tname = (id: string) => data.teams.find((t) => t.id === id)?.short ?? 'Team';
  const inn = m.innings[m.innings.length - 1];
  if (!inn) return undefined;
  if (m.innings.length === 1) {
    if (m.toss) {
      const w = tname(m.toss.winnerId);
      return `${w} won the toss and chose to ${m.toss.decision}`;
    }
    return undefined;
  }
  const t = target(m)!;
  const sm = summarize(inn);
  const need = t - sm.runs;
  const balls = m.overs * BALLS_PER_OVER - sm.legal;
  return `${tname(inn.battingTeamId)} need ${need} run${need === 1 ? '' : 's'} from ${balls} ball${balls === 1 ? '' : 's'}`;
}

export function BallChip({ ball, size = 34 }: { ball: Ball; size?: number }) {
  const label = ballLabel(ball);
  let bg: string = C.bg;
  let fg: string = C.ink;
  if (ball.wicket) {
    bg = C.red;
    fg = C.white;
  } else if (ball.bat === 6) {
    bg = C.six;
    fg = C.white;
  } else if (ball.bat === 4) {
    bg = C.four;
    fg = C.white;
  } else if (ball.extra) {
    bg = C.goldSoft;
  }
  return (
    <View
      style={{
        minWidth: size,
        height: size,
        paddingHorizontal: 4,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
        borderWidth: bg === C.bg ? 1 : 0,
        borderColor: C.line,
      }}
    >
      <Text style={{ color: fg, fontWeight: '800', fontSize: label.length > 2 ? 11 : 14 }}>{label}</Text>
    </View>
  );
}

export function dismissalText(
  out: { kind: string; bowler?: string; fielder?: string } | undefined,
  name: (id?: string) => string,
) {
  if (!out) return 'not out';
  const bw = name(out.bowler);
  const f = name(out.fielder);
  switch (out.kind) {
    case 'bowled':
      return `b ${bw}`;
    case 'lbw':
      return `lbw b ${bw}`;
    case 'caught':
      return out.fielder === out.bowler ? `c & b ${bw}` : `c ${f} b ${bw}`;
    case 'stumped':
      return `st ${f} b ${bw}`;
    case 'hit wicket':
      return `hit wicket b ${bw}`;
    case 'run out':
      return out.fielder ? `run out (${f})` : 'run out';
    case 'retired':
      return 'retired';
    default:
      return out.kind;
  }
}

export function Scorecard({ match, inn }: { match: Match; inn: Innings }) {
  const { team, player } = useStore();
  const name = (id?: string) => player(id)?.name ?? '—';
  const sm = summarize(inn);
  const t = team(inn.battingTeamId);
  const squad = match.squads[inn.battingTeamId] ?? [];
  const yetToBat = squad.filter((id) => !sm.batters.some((b) => b.id === id));
  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <View style={[st.cardHead, { backgroundColor: t?.color ?? C.pitch }]}>
        <Text style={st.cardHeadText}>{t?.name ?? 'Team'}</Text>
        <Text style={[st.cardHeadText, s.num]}>
          {sm.runs}/{sm.wickets} ({oversText(sm.legal)})
        </Text>
      </View>
      <View style={st.tHead}>
        <Text style={[st.th, { flex: 1 }]}>Batter</Text>
        {['R', 'B', '4s', '6s', 'SR'].map((h) => (
          <Text key={h} style={[st.th, st.cell, h === 'SR' && { width: 48 }]}>
            {h}
          </Text>
        ))}
      </View>
      {sm.batters.map((b) => {
        const atCrease = !b.out && (inn.striker === b.id || inn.nonStriker === b.id);
        return (
          <View key={b.id} style={st.tr}>
            <View style={{ flex: 1 }}>
              <Text style={[s.h3, atCrease && { color: C.pitch }]}>
                {name(b.id)}
                {inn.striker === b.id ? ' *' : ''}
              </Text>
              <Text style={[s.muted, { fontSize: 12 }]}>
                {b.out ? dismissalText(b.out, name) : atCrease || !inn.closed ? 'batting' : 'not out'}
              </Text>
            </View>
            <Text style={[st.cell, st.bold]}>{b.runs}</Text>
            <Text style={st.cell}>{b.balls}</Text>
            <Text style={st.cell}>{b.fours}</Text>
            <Text style={st.cell}>{b.sixes}</Text>
            <Text style={[st.cell, { width: 48 }]}>{strikeRate(b.runs, b.balls)}</Text>
          </View>
        );
      })}
      <View style={st.tr}>
        <Text style={[s.h3, { flex: 1 }]}>Extras</Text>
        <Text style={s.muted}>
          {sm.extras.total} (wd {sm.extras.wd}, nb {sm.extras.nb}, b {sm.extras.b}, lb {sm.extras.lb})
        </Text>
      </View>
      {yetToBat.length > 0 ? (
        <View style={[st.tr, { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }]}>
          <Text style={s.label}>Yet to bat</Text>
          <Text style={s.muted}>{yetToBat.map((id) => name(id)).join(', ')}</Text>
        </View>
      ) : null}
      {sm.fow.length > 0 ? (
        <View style={[st.tr, { flexDirection: 'column', alignItems: 'flex-start', gap: 2 }]}>
          <Text style={s.label}>Fall of wickets</Text>
          <Text style={s.muted}>
            {sm.fow.map((f) => `${f.runs}-${f.wicket} (${name(f.id)}, ${f.over})`).join(' · ')}
          </Text>
        </View>
      ) : null}
      <View style={[st.tHead, { marginTop: 4 }]}>
        <Text style={[st.th, { flex: 1 }]}>Bowler</Text>
        {['O', 'M', 'R', 'W', 'Econ'].map((h) => (
          <Text key={h} style={[st.th, st.cell, h === 'Econ' && { width: 48 }]}>
            {h}
          </Text>
        ))}
      </View>
      {sm.bowlers.map((b) => (
        <View key={b.id} style={st.tr}>
          <View style={{ flex: 1 }}>
            <Text style={s.h3}>{name(b.id)}</Text>
            {b.wides || b.noballs ? (
              <Text style={[s.muted, { fontSize: 12 }]}>
                {b.wides ? `${b.wides} wd ` : ''}
                {b.noballs ? `${b.noballs} nb` : ''}
              </Text>
            ) : null}
          </View>
          <Text style={st.cell}>{oversText(b.legal)}</Text>
          <Text style={st.cell}>{b.maidens}</Text>
          <Text style={st.cell}>{b.runs}</Text>
          <Text style={[st.cell, st.bold]}>{b.wickets}</Text>
          <Text style={[st.cell, { width: 48 }]}>{economy(b.runs, b.legal)}</Text>
        </View>
      ))}
    </Card>
  );
}

export function shareText(m: Match, data: LeagueData): string {
  const tn = (id: string) => data.teams.find((t) => t.id === id)?.name ?? 'Team';
  const pn = (id?: string) => data.players.find((p) => p.id === id)?.name ?? '—';
  const lines: string[] = [];
  lines.push(`🏏 ${data.leagueName} ${data.season}`);
  lines.push(`${m.title}: ${tn(m.teamA)} vs ${tn(m.teamB)} (${m.overs} overs)`);
  if (m.venue) lines.push(`📍 ${m.venue}, ${formatDate(m.date)}`);
  for (const inn of m.innings) {
    const sm = summarize(inn);
    if (inn.balls.length === 0) continue;
    lines.push('');
    lines.push(`${tn(inn.battingTeamId)}: ${sm.runs}/${sm.wickets} (${oversText(sm.legal)} ov)`);
    const topBat = [...sm.batters].sort((x, y) => y.runs - x.runs).slice(0, 3);
    for (const b of topBat) lines.push(`  ${pn(b.id)} ${b.runs}${b.out ? '' : '*'} (${b.balls})`);
    const topBowl = [...sm.bowlers].sort((x, y) => y.wickets - x.wickets || x.runs - y.runs).slice(0, 2);
    for (const b of topBowl) lines.push(`  ${pn(b.id)} ${b.wickets}/${b.runs} (${oversText(b.legal)})`);
  }
  lines.push('');
  if (m.result) lines.push(`🏆 ${m.result.text}`);
  else {
    const live = liveStatusText(m, data);
    if (live) lines.push(`● LIVE: ${live}`);
  }
  return lines.join('\n');
}

export const st = StyleSheet.create({
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  cardHeadText: { color: C.white, fontWeight: '800', fontSize: 16 },
  tHead: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: C.pitchSoft,
  },
  th: { fontSize: 12, fontWeight: '800', color: C.muted },
  tr: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  cell: { width: 34, textAlign: 'right', fontSize: 14, color: C.ink, fontVariant: ['tabular-nums'] },
  bold: { fontWeight: '800' },
});
