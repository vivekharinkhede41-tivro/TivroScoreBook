export type BallType = 'Tennis Ball' | 'Leather Ball';

export type TossDecision = 'Batting' | 'Bowling';

export type MatchStatus =
  | 'setup'
  | 'live_1st'
  | 'innings_break'
  | 'live_2nd'
  | 'completed';

export type ExtraType = 'wide' | 'noBall' | 'bye' | 'legBye';

export type NoBallSubType = 'bat' | 'bye' | 'legBye';

export type WicketType =
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'runOut'
  | 'stumped'
  | 'hitWicket';

export interface Player {
  id: string;
  name: string;
}

export interface SavedTeam {
  id: string;
  name: string;
  color?: string;
  players: Player[];
  updatedAt: string;
}

export interface TeamSnapshot {
  name: string;
  color?: string;
  players: Player[];
}

export interface Tournament {
  id: string;
  name: string;
  location: string;
  date: string; // YYYY-MM-DD
  ballType: BallType;
  createdAt: string;
}

export interface WicketInfo {
  type: WicketType;
  dismissedPlayerId: string;
  newBatsmanId?: string;
  onWideOrNoBall?: 'none' | 'wide' | 'noBall';
  fielderName?: string;
}

export interface Delivery {
  id: string;
  kind: 'runs' | 'wide' | 'noBall' | 'bye' | 'legBye' | 'wicket';
  /** Runs off the bat (for runs/noBall/wicket), extra runs beyond penalty (for wide), or bye/legBye runs */
  runs: number;
  extraType: ExtraType | null;
  noBallSubType?: NoBallSubType;
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
  wicket?: WicketInfo;
  timestamp: string;
}

export interface InningsData {
  inningsNumber: 1 | 2;
  battingTeamKey: 'teamA' | 'teamB';
  bowlingTeamKey: 'teamA' | 'teamB';
  openingBatsman1Id: string;
  openingBatsman2Id: string;
  openingBowlerId: string;
  /** Maps 0-based over index -> chosen bowlerId for that over */
  overBowlers: Record<number, string>;
  /** Optional manual strike toggle overrides at a given delivery count */
  manualStrikeSwaps: number[];
  deliveries: Delivery[];
  target?: number;
  manuallyEnded?: boolean;
}

export interface Match {
  id: string;
  tournamentId: string;
  matchNumber: number;
  teamA: TeamSnapshot;
  teamB: TeamSnapshot;
  overs: number;
  dateTime: string;
  tossWinner: 'teamA' | 'teamB';
  tossDecision: TossDecision;
  status: MatchStatus;
  firstInnings?: InningsData;
  secondInnings?: InningsData;
  createdAt: string;
  updatedAt: string;
}

export interface ScorerProfile {
  name: string;
  homeGround: string;
  defaultOvers: number;
}

export interface BattingStat {
  playerId: string;
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  isOut: boolean;
  dismissalText: string;
  batted: boolean;
  orderIndex: number;
}

export interface BowlingStat {
  playerId: string;
  playerName: string;
  legalBalls: number;
  maidens: number;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
}

export interface ExtrasBreakdown {
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  total: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  runs: number;
  legalBalls: number;
  playerId: string;
  playerName: string;
}

export interface DeliveryDisplay {
  id: string;
  label: string;
  runsAdded: number;
  isLegal: boolean;
  isWicket: boolean;
  isBoundary: boolean;
  isExtra: boolean;
  overNumber: number; // 1-based
  bowlerName: string;
}

export interface ComputedInnings {
  battingTeamName: string;
  bowlingTeamName: string;
  totalRuns: number;
  wickets: number;
  maxWickets: number;
  legalBalls: number;
  maxLegalBalls: number;
  oversText: string;
  runRate: string;
  requiredRunRate: string | null;
  runsNeeded: number | null;
  ballsRemaining: number;
  target: number | null;
  strikerId: string;
  nonStrikerId: string;
  currentBowlerId: string;
  lastCompletedBowlerId: string | null;
  currentOverIndex: number;
  needsNewBatsman: boolean;
  needsNewBowler: boolean;
  isAllOut: boolean;
  isOversCompleted: boolean;
  isTargetChased: boolean;
  isEnded: boolean;
  battingStats: BattingStat[];
  bowlingStats: BowlingStat[];
  extras: ExtrasBreakdown;
  fallOfWickets: FallOfWicket[];
  deliveryDisplays: DeliveryDisplay[];
  currentOverDeliveries: DeliveryDisplay[];
  availableNextBatsmen: Player[];
  currentOverRuns: number;
}

export interface MatchResultSummary {
  winnerTeamKey: 'teamA' | 'teamB' | 'tie';
  winnerName: string;
  marginText: string;
  headline: string;
}

export type StorageMode = 'drive' | 'local';

export interface DriveRecordFile {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  modifiedTime: string;
  webViewLink?: string;
  recordType: 'master' | 'match' | 'other';
  matchId?: string;
}

