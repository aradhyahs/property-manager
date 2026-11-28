import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addBall, startMatch, summarize, undoBall, pointsTable, playerStats } from '../src/scoring.ts';
import type { Match, Team, Ball } from '../src/types.ts';

const teams: Team[] = [
  { id: 'A', name: 'Alpha', short: 'ALP', color: '#000' },
  { id: 'B', name: 'Bravo', short: 'BRV', color: '#111' },
];
const base: Match = {
  id: 'm1', title: 'Match 1', teamA: 'A', teamB: 'B', overs: 1, venue: '', date: '2026-11-28',
  status: 'upcoming', squads: { A: ['a1', 'a2', 'a3'], B: ['b1', 'b2', 'b3'] }, innings: [], createdAt: 0,
};

function play(m: Match, b: Partial<Ball>): Match {
  const inn = m.innings[m.innings.length - 1];
  return addBall(m, { striker: inn.striker!, nonStriker: inn.nonStriker!, bowler: inn.bowler!, bat: 0, extra: null, extraRuns: 0, ...b }, teams);
}
function setup(m: Match, s: string, ns: string, bw: string): Match {
  const c = structuredClone(m); const inn = c.innings[c.innings.length - 1];
  inn.striker = s; inn.nonStriker = ns; inn.bowler = bw; return c;
}

test('full one-over match', () => {
  let m = startMatch(base, { winnerId: 'A', decision: 'bat' });
  m = setup(m, 'a1', 'a2', 'b1');
  m = play(m, { bat: 4 });            // a1 4
  m = play(m, { bat: 1 });            // a1 1 -> a2 on strike
  m = play(m, { extra: 'wd', extraRuns: 1 });
  m = play(m, { bat: 6 });            // a2 6
  m = play(m, { wicket: { kind: 'bowled', outId: 'a2' } });
  assert.equal(m.innings[0].striker, undefined);
  m = setup(m, 'a3', 'a1', 'b1');
  m = play(m, { extra: 'nb', extraRuns: 1, bat: 2 });
  m = play(m, { extra: 'lb', extraRuns: 1 });  // a3 -> a1
  m = play(m, { bat: 0 });            // 6th legal ball -> innings closes
  const s = summarize(m.innings[0]);
  assert.equal(s.runs, 16);
  assert.equal(s.wickets, 1);
  assert.equal(s.legal, 6);
  assert.equal(s.extras.total, 3);
  assert.equal(s.bowlers[0].wickets, 1);
  assert.equal(s.bowlers[0].runs, 15);
  assert.equal(m.innings.length, 2);
  // chase
  m = setup(m, 'b1', 'b2', 'a1');
  m = play(m, { bat: 6 }); m = play(m, { bat: 6 });
  m = play(m, { bat: 4 }); m = play(m, { bat: 1 });
  assert.equal(m.status, 'completed');
  assert.match(m.result!.text, /Bravo won by 2 wickets/);
  const t = pointsTable({ leagueName: '', season: '', teams, players: [], matches: [m] });
  assert.equal(t[0].teamId, 'B'); assert.equal(t[0].points, 2);
  const ps = playerStats({ leagueName: '', season: '', teams, players: [], matches: [m] });
  assert.equal(ps.get('b1')!.runs, 17); assert.equal(ps.get('a1')!.wickets, 0);
  // undo reopens the match
  const u = undoBall(m);
  assert.equal(u.status, 'live');
  assert.equal(summarize(u.innings[1]).runs, 16);
  // undo across innings boundary
  let v = u; v = undoBall(v); v = undoBall(v); v = undoBall(v);
  assert.equal(v.innings.length, 2); assert.equal(v.innings[1].balls.length, 0);
  v = undoBall(v);
  assert.equal(v.innings.length, 1); assert.equal(v.innings[0].balls.length, 7);
  assert.equal(v.innings[0].closed, false);
});
