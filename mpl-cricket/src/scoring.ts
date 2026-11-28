import type { Ball, Innings, LeagueData, Match, Team } from './types';

export const BALLS_PER_OVER = 6;

export const isLegal = (b: Ball) => b.extra !== 'wd' && b.extra !== 'nb';
export const ballTotal = (b: Ball) => b.bat + b.extraRuns;

/** Runs physically run/scored by the batters, used to decide strike rotation. */
export function runsRun(b: Ball): number {
  if (b.extra === 'wd') return Math.max(0, b.extraRuns - 1);
  if (b.extra === 'nb') return b.bat + Math.max(0, b.extraRuns - 1);
  if (b.extra === 'b' || b.extra === 'lb') return b.extraRuns;
  return b.bat;
}

/** Runs charged to the bowler (byes and leg-byes are not). */
export function bowlerRuns(b: Ball): number {
  if (b.extra === 'b' || b.extra === 'lb') return b.bat;
  return ballTotal(b);
}

export const bowlerGetsWicket = (b: Ball) =>
  !!b.wicket && b.wicket.kind !== 'run out' && b.wicket.kind !== 'retired';

/** Did the batter face this delivery? Wides are not faced. */
export const faced = (b: Ball) => b.extra !== 'wd';

export const oversText = (legalBalls: number) =>
  `${Math.floor(legalBalls / BALLS_PER_OVER)}.${legalBalls % BALLS_PER_OVER}`;

export const oversDecimal = (legalBalls: number) => legalBalls / BALLS_PER_OVER;

export function ballLabel(b: Ball): string {
  let s = '';
  if (b.extra === 'wd') s = b.extraRuns > 1 ? `${b.extraRuns}wd` : 'wd';
  else if (b.extra === 'nb') s = b.bat > 0 ? `${b.bat}nb` : 'nb';
  else if (b.extra === 'b') s = `${b.extraRuns}b`;
  else if (b.extra === 'lb') s = `${b.extraRuns}lb`;
  else s = String(b.bat);
  if (b.wicket) s = s === '0' ? 'W' : `${s}W`;
  return s;
}

export interface BatterLine {
  id: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  out?: { kind: string; bowler?: string; fielder?: string };
}

export interface BowlerLine {
  id: string;
  legal: number;
  runs: number;
  wickets: number;
  maidens: number;
  wides: number;
  noballs: number;
  dots: number;
}

export interface InningsSummary {
  runs: number;
  wickets: number;
  legal: number;
  extras: { wd: number; nb: number; b: number; lb: number; total: number };
  batters: BatterLine[];
  bowlers: BowlerLine[];
  fow: { runs: number; wicket: number; over: string; id: string }[];
  /** balls of the over in progress (or the last completed over) */
  thisOver: Ball[];
  partnership: { runs: number; balls: number };
  lastBowler?: string;
}

export function summarize(inn: Innings): InningsSummary {
  const bat = new Map<string, BatterLine>();
  const bowl = new Map<string, BowlerLine>();
  const extras = { wd: 0, nb: 0, b: 0, lb: 0, total: 0 };
  const fow: InningsSummary['fow'] = [];
  let runs = 0;
  let wickets = 0;
  let legal = 0;
  let overRuns = 0;
  let overLegal = 0;
  let overBowler: string | undefined;
  let thisOver: Ball[] = [];
  let pRuns = 0;
  let pBalls = 0;

  const batter = (id: string) => {
    let l = bat.get(id);
    if (!l) {
      l = { id, runs: 0, balls: 0, fours: 0, sixes: 0 };
      bat.set(id, l);
    }
    return l;
  };
  const bowler = (id: string) => {
    let l = bowl.get(id);
    if (!l) {
      l = { id, legal: 0, runs: 0, wickets: 0, maidens: 0, wides: 0, noballs: 0, dots: 0 };
      bowl.set(id, l);
    }
    return l;
  };

  for (const b of inn.balls) {
    if (overLegal === 0 && thisOver.filter(isLegal).length === BALLS_PER_OVER) {
      thisOver = [];
    }
    batter(b.striker);
    batter(b.nonStriker);
    const s = batter(b.striker);
    const bw = bowler(b.bowler);
    const total = ballTotal(b);
    runs += total;
    pRuns += total;
    s.runs += b.bat;
    if (faced(b)) {
      s.balls += 1;
      pBalls += 1;
    }
    if (b.bat === 4) s.fours += 1;
    if (b.bat === 6) s.sixes += 1;
    bw.runs += bowlerRuns(b);
    overRuns += bowlerRuns(b);
    if (b.extra === 'wd') {
      extras.wd += b.extraRuns;
      bw.wides += 1;
    } else if (b.extra === 'nb') {
      extras.nb += b.extraRuns;
      bw.noballs += 1;
    } else if (b.extra === 'b') extras.b += b.extraRuns;
    else if (b.extra === 'lb') extras.lb += b.extraRuns;
    if (isLegal(b)) {
      legal += 1;
      overLegal += 1;
      bw.legal += 1;
      if (bowlerRuns(b) === 0) bw.dots += 1;
    }
    overBowler = b.bowler;
    thisOver.push(b);

    if (b.wicket) {
      if (b.wicket.kind !== 'retired') wickets += 1;
      const outLine = batter(b.wicket.outId);
      outLine.out = {
        kind: b.wicket.kind,
        bowler: bowlerGetsWicket(b) ? b.bowler : undefined,
        fielder: b.wicket.fielderId,
      };
      if (bowlerGetsWicket(b)) bw.wickets += 1;
      if (b.wicket.kind !== 'retired') {
        fow.push({ runs, wicket: wickets, over: oversText(legal), id: b.wicket.outId });
      }
      pRuns = 0;
      pBalls = 0;
    }

    if (overLegal === BALLS_PER_OVER) {
      if (overRuns === 0) bw.maidens += 1;
      overLegal = 0;
      overRuns = 0;
    }
  }

  if (inn.striker) batter(inn.striker);
  if (inn.nonStriker) batter(inn.nonStriker);

  extras.total = extras.wd + extras.nb + extras.b + extras.lb;
  return {
    runs,
    wickets,
    legal,
    extras,
    batters: [...bat.values()],
    bowlers: [...bowl.values()],
    fow,
    thisOver,
    partnership: { runs: pRuns, balls: pBalls },
    lastBowler: overLegal === 0 && legal > 0 ? overBowler : undefined,
  };
}

export const squadSize = (m: Match, teamId: string) => Math.max(2, m.squads[teamId]?.length ?? 11);

export function target(m: Match): number | undefined {
  if (m.innings.length < 2) return undefined;
  return summarize(m.innings[0]).runs + 1;
}

/** Is the innings over by rule (overs done, all out, or target reached)? */
export function inningsShouldClose(m: Match, idx: number): boolean {
  const inn = m.innings[idx];
  const s = summarize(inn);
  if (s.legal >= m.overs * BALLS_PER_OVER) return true;
  if (s.wickets >= squadSize(m, inn.battingTeamId) - 1) return true;
  if (idx === 1) {
    const t = target(m);
    if (t !== undefined && s.runs >= t) return true;
  }
  return false;
}

export function computeResult(m: Match, teams: Team[]): Match['result'] {
  const name = (id: string) => teams.find((t) => t.id === id)?.name ?? 'Team';
  const [i1, i2] = m.innings;
  if (!i1 || !i2) return undefined;
  const s1 = summarize(i1);
  const s2 = summarize(i2);
  if (s2.runs > s1.runs) {
    const left = squadSize(m, i2.battingTeamId) - 1 - s2.wickets;
    const ballsLeft = m.overs * BALLS_PER_OVER - s2.legal;
    return {
      winnerId: i2.battingTeamId,
      text: `${name(i2.battingTeamId)} won by ${left} wicket${left === 1 ? '' : 's'}${
        ballsLeft > 0 ? ` (${ballsLeft} ball${ballsLeft === 1 ? '' : 's'} left)` : ''
      }`,
    };
  }
  if (s1.runs > s2.runs) {
    const d = s1.runs - s2.runs;
    return { winnerId: i1.battingTeamId, text: `${name(i1.battingTeamId)} won by ${d} run${d === 1 ? '' : 's'}` };
  }
  return { text: 'Match tied' };
}

/** Apply a delivery to the current innings; returns a new match object. */
export function addBall(m: Match, ball: Ball, teams: Team[]): Match {
  const match: Match = structuredClone(m);
  const idx = match.innings.length - 1;
  const inn = match.innings[idx];
  inn.balls.push(ball);

  let striker: string | undefined = ball.striker;
  let nonStriker: string | undefined = ball.nonStriker;
  if (runsRun(ball) % 2 === 1) [striker, nonStriker] = [nonStriker, striker];
  if (ball.wicket) {
    if (striker === ball.wicket.outId) striker = undefined;
    else if (nonStriker === ball.wicket.outId) nonStriker = undefined;
  }
  const legal = inn.balls.filter(isLegal).length;
  let bowler: string | undefined = ball.bowler;
  if (isLegal(ball) && legal % BALLS_PER_OVER === 0) {
    [striker, nonStriker] = [nonStriker, striker];
    bowler = undefined;
  }
  inn.striker = striker;
  inn.nonStriker = nonStriker;
  inn.bowler = bowler;

  if (inningsShouldClose(match, idx)) closeInnings(match, teams);
  return match;
}

/** Close the current innings and start the next, or finish the match. */
export function closeInnings(match: Match, teams: Team[]) {
  const idx = match.innings.length - 1;
  const inn = match.innings[idx];
  inn.closed = true;
  inn.striker = inn.nonStriker = inn.bowler = undefined;
  if (idx === 0) {
    match.innings.push({
      battingTeamId: inn.bowlingTeamId,
      bowlingTeamId: inn.battingTeamId,
      balls: [],
      closed: false,
    });
  } else {
    match.status = 'completed';
    match.result = computeResult(match, teams);
  }
}

export function undoBall(m: Match): Match {
  const match: Match = structuredClone(m);
  let inn = match.innings[match.innings.length - 1];
  if (inn.balls.length === 0 && match.innings.length > 1) {
    match.innings.pop();
    inn = match.innings[match.innings.length - 1];
  }
  const last = inn.balls.pop();
  if (!last) return m;
  inn.closed = false;
  inn.striker = last.striker;
  inn.nonStriker = last.nonStriker;
  inn.bowler = last.bowler;
  if (match.innings.length === 2 && match.innings[1] !== inn) match.innings.pop();
  match.status = 'live';
  match.result = undefined;
  return match;
}

export function startMatch(m: Match, toss: NonNullable<Match['toss']>): Match {
  const other = toss.winnerId === m.teamA ? m.teamB : m.teamA;
  const battingFirst = toss.decision === 'bat' ? toss.winnerId : other;
  const bowlingFirst = battingFirst === m.teamA ? m.teamB : m.teamA;
  return {
    ...m,
    toss,
    status: 'live',
    innings: [{ battingTeamId: battingFirst, bowlingTeamId: bowlingFirst, balls: [], closed: false }],
  };
}

export const runRate = (runs: number, legal: number) =>
  legal === 0 ? 0 : (runs * BALLS_PER_OVER) / legal;

/* ---------------- League tables ---------------- */

export interface TableRow {
  teamId: string;
  played: number;
  won: number;
  lost: number;
  tied: number;
  nr: number;
  points: number;
  nrr: number;
  form: ('W' | 'L' | 'T' | 'N')[];
}

export function pointsTable(data: LeagueData): TableRow[] {
  const rows = new Map<string, TableRow & { rf: number; of: number; ra: number; ob: number }>();
  for (const t of data.teams) {
    rows.set(t.id, { teamId: t.id, played: 0, won: 0, lost: 0, tied: 0, nr: 0, points: 0, nrr: 0, form: [], rf: 0, of: 0, ra: 0, ob: 0 });
  }
  const done = data.matches
    .filter((m) => m.status === 'completed' || m.status === 'abandoned')
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
  for (const m of done) {
    const a = rows.get(m.teamA);
    const b = rows.get(m.teamB);
    if (!a || !b) continue;
    a.played++;
    b.played++;
    if (m.status === 'abandoned') {
      a.nr++; b.nr++; a.points++; b.points++;
      a.form.push('N'); b.form.push('N');
      continue;
    }
    const w = m.result?.winnerId;
    if (!w) {
      a.tied++; b.tied++; a.points++; b.points++;
      a.form.push('T'); b.form.push('T');
    } else {
      const win = w === a.teamId ? a : b;
      const lose = w === a.teamId ? b : a;
      win.won++; win.points += 2; win.form.push('W');
      lose.lost++; lose.form.push('L');
    }
    for (const inn of m.innings) {
      const s = summarize(inn);
      const bat = rows.get(inn.battingTeamId)!;
      const bowl = rows.get(inn.bowlingTeamId)!;
      // all-out sides are counted as facing their full quota of overs
      const allOut = s.wickets >= squadSize(m, inn.battingTeamId) - 1;
      const ov = allOut ? m.overs : oversDecimal(s.legal);
      bat.rf += s.runs; bat.of += ov;
      bowl.ra += s.runs; bowl.ob += ov;
    }
  }
  const out = [...rows.values()].map((r) => ({
    ...r,
    nrr: (r.of ? r.rf / r.of : 0) - (r.ob ? r.ra / r.ob : 0),
    form: r.form.slice(-5),
  }));
  out.sort((x, y) => y.points - x.points || y.nrr - x.nrr || y.won - x.won);
  return out;
}

export interface PlayerStats {
  id: string;
  matches: number;
  innings: number;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  notOuts: number;
  highest: number;
  highestNotOut: boolean;
  fifties: number;
  hundreds: number;
  ducks: number;
  bowlInnings: number;
  legal: number;
  runsConceded: number;
  wickets: number;
  maidens: number;
  best: { w: number; r: number } | null;
  catches: number;
  runOuts: number;
  stumpings: number;
}

export function playerStats(data: LeagueData): Map<string, PlayerStats> {
  const map = new Map<string, PlayerStats>();
  const get = (id: string) => {
    let s = map.get(id);
    if (!s) {
      s = {
        id, matches: 0, innings: 0, runs: 0, balls: 0, fours: 0, sixes: 0, notOuts: 0,
        highest: 0, highestNotOut: false, fifties: 0, hundreds: 0, ducks: 0,
        bowlInnings: 0, legal: 0, runsConceded: 0, wickets: 0, maidens: 0, best: null,
        catches: 0, runOuts: 0, stumpings: 0,
      };
      map.set(id, s);
    }
    return s;
  };
  for (const m of data.matches) {
    if (m.status === 'upcoming') continue;
    for (const ids of Object.values(m.squads)) for (const id of ids) get(id).matches++;
    for (const inn of m.innings) {
      const sum = summarize(inn);
      for (const b of sum.batters) {
        const p = get(b.id);
        p.innings++;
        p.runs += b.runs;
        p.balls += b.balls;
        p.fours += b.fours;
        p.sixes += b.sixes;
        if (!b.out || b.out.kind === 'retired') p.notOuts++;
        if (b.runs > p.highest || (b.runs === p.highest && !b.out)) {
          p.highest = b.runs;
          p.highestNotOut = !b.out;
        }
        if (b.runs >= 100) p.hundreds++;
        else if (b.runs >= 50) p.fifties++;
        if (b.runs === 0 && b.out && b.out.kind !== 'retired') p.ducks++;
        if (b.out?.fielder) {
          const f = get(b.out.fielder);
          if (b.out.kind === 'caught') f.catches++;
          if (b.out.kind === 'run out') f.runOuts++;
          if (b.out.kind === 'stumped') f.stumpings++;
        }
      }
      for (const bw of sum.bowlers) {
        const p = get(bw.id);
        p.bowlInnings++;
        p.legal += bw.legal;
        p.runsConceded += bw.runs;
        p.wickets += bw.wickets;
        p.maidens += bw.maidens;
        if (!p.best || bw.wickets > p.best.w || (bw.wickets === p.best.w && bw.runs < p.best.r)) {
          p.best = { w: bw.wickets, r: bw.runs };
        }
      }
    }
  }
  return map;
}

export const average = (runs: number, outs: number) => (outs > 0 ? (runs / outs).toFixed(2) : '-');
export const strikeRate = (runs: number, balls: number) => (balls > 0 ? ((runs * 100) / balls).toFixed(1) : '-');
export const economy = (runs: number, legal: number) => (legal > 0 ? runRate(runs, legal).toFixed(2) : '-');
