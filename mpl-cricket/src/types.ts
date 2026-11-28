export type Role = 'Batter' | 'Bowler' | 'All-rounder' | 'Wicket-keeper';

export interface Player {
  id: string;
  name: string;
  role: Role;
  teamId: string;
}

export interface Team {
  id: string;
  name: string;
  short: string;
  color: string;
  captainId?: string;
}

/** wd = wide, nb = no-ball, b = bye, lb = leg-bye */
export type ExtraType = 'wd' | 'nb' | 'b' | 'lb' | null;

export type WicketKind =
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'run out'
  | 'stumped'
  | 'hit wicket'
  | 'retired';

export interface Wicket {
  kind: WicketKind;
  outId: string;
  fielderId?: string;
}

export interface Ball {
  striker: string;
  nonStriker: string;
  bowler: string;
  /** runs credited to the batter */
  bat: number;
  extra: ExtraType;
  /** extra runs on this delivery (wide/no-ball penalty included) */
  extraRuns: number;
  wicket?: Wicket;
}

export interface Innings {
  battingTeamId: string;
  bowlingTeamId: string;
  balls: Ball[];
  striker?: string;
  nonStriker?: string;
  bowler?: string;
  closed: boolean;
}

export type MatchStatus = 'upcoming' | 'live' | 'completed' | 'abandoned';

export interface Match {
  id: string;
  title: string;
  teamA: string;
  teamB: string;
  overs: number;
  venue: string;
  date: string;
  status: MatchStatus;
  toss?: { winnerId: string; decision: 'bat' | 'bowl' };
  squads: Record<string, string[]>;
  innings: Innings[];
  result?: { winnerId?: string; text: string };
  createdAt: number;
}

export interface LeagueData {
  leagueName: string;
  season: string;
  teams: Team[];
  players: Player[];
  matches: Match[];
}
