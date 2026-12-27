import { ArrowLeftRight, Pencil, UserPlus } from 'lucide-react';
import { ComputedInnings } from '../../types/cricket';
import {
  TEAM_COLOR_PALETTE,
  TeamColorOption,
  getTeamShortCode,
  hexToRgba,
} from '../../utils/teamColors';

interface FirstInningsSummary {
  totalRuns: number;
  wickets: number;
  oversText: string;
}

interface BattingSectionProps {
  inningsNumber: 1 | 2;
  maxOvers: number;
  state: ComputedInnings;
  teamColor?: TeamColorOption;
  bowlingTeamColor?: TeamColorOption;
  firstInningsSummary?: FirstInningsSummary | null;
  onSwapStrike: () => void;
  onChangeOvers?: () => void;
  onRenamePlayer?: (playerId: string, currentName: string) => void;
  onAddNewBatsman?: () => void;
}

export function BattingSection({
  inningsNumber,
  maxOvers,
  state,
  teamColor = TEAM_COLOR_PALETTE[0],
  bowlingTeamColor = TEAM_COLOR_PALETTE[1],
  firstInningsSummary,
  onSwapStrike,
  onChangeOvers,
  onRenamePlayer,
  onAddNewBatsman,
}: BattingSectionProps) {
  const striker = state.battingStats.find((b) => b.playerId === state.strikerId);
  const nonStriker = state.battingStats.find(
    (b) => b.playerId === state.nonStrikerId
  );

  const completedOvers = Math.floor(state.legalBalls / 6);
  const ballsInOver = state.legalBalls % 6;

  const renderSplitBatter = (
    stat: NonNullable<typeof striker> | undefined,
    isStriker: boolean
  ) => {
    if (!stat) {
      return (
        <div className="px-2.5 py-1.5 flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#64748B]">Empty slot</span>
          <span className="text-[11px] font-bold text-[#64748B]">
            {isStriker ? 'Striker' : 'Non-Striker'}
          </span>
        </div>
      );
    }

    const isDismissedPending = stat.isOut && state.needsNewBatsman;
    return (
      <div
        className={`px-2.5 py-1.5 flex flex-col gap-0.5 ${
          isDismissedPending ? 'bg-[#FEE2E2]' : ''
        }`}
      >
        <div className="flex items-start justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <span
              className="h-2.5 w-2.5 rounded-full shrink-0"
              style={{
                backgroundColor: isDismissedPending
                  ? '#DC2626'
                  : isStriker
                    ? teamColor.hex
                    : '#64748B',
              }}
            />
            <span
              className={`text-xs sm:text-sm font-bold truncate ${
                isDismissedPending
                  ? 'text-[#B91C1C]'
                  : isStriker
                    ? 'text-[#0F172A]'
                    : 'text-[#1E293B]'
              }`}
            >
              {stat.playerName}
            </span>
          </div>
          {onRenamePlayer && (
            <button
              type="button"
              onClick={() => onRenamePlayer(stat.playerId, stat.playerName)}
              aria-label={`Edit ${stat.playerName}`}
              title={`Edit ${stat.playerName}`}
              className="h-5 w-5 rounded text-[#475569] hover:text-[#0F172A] hover:bg-black/10 inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-2">
          <span
            className={`font-mono text-xs sm:text-sm font-bold tabular-nums ${
              isDismissedPending
                ? 'text-[#B91C1C]'
                : isStriker
                  ? 'text-[#0F172A]'
                  : 'text-[#334155]'
            }`}
          >
            {stat.runs}
            <span className="font-semibold text-[#475569]">({stat.balls})</span>
          </span>
          <span
            className="text-[11px] font-bold whitespace-nowrap"
            style={{
              color: isDismissedPending
                ? '#DC2626'
                : isStriker
                  ? teamColor.hex
                  : '#334155',
            }}
          >
            {isDismissedPending ? 'OUT' : isStriker ? 'Striker' : 'Non-Striker'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <section
      aria-label="Batting Team Scoreboard"
      className="space-y-2.5"
    >
      {/* Top Broadcast Light Score Card */}
      <div
        className="rounded-2xl bg-[#F1F5F9] text-[#0F172A] border-2 px-3.5 py-3 shadow-lg flex items-center justify-between gap-2.5"
        style={{ borderColor: teamColor.hex }}
      >
        {/* Left: Batting Team Name + Score + ALWAYS visible CRR directly below */}
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg sm:text-xl font-extrabold tracking-wide uppercase truncate leading-tight text-[#0F172A]">
            {state.battingTeamName}
          </p>
          <p className="font-display text-4xl sm:text-5xl font-extrabold tabular-nums leading-none text-[#0B1220] mt-0.5">
            {state.totalRuns}/{state.wickets}
          </p>
          <p className="mt-1 text-xs font-extrabold text-[#0F172A] flex items-center gap-1.5 flex-wrap">
            <span className="text-[#475569] uppercase tracking-wide text-[10px]">
              CRR
            </span>
            <span
              className="font-mono text-sm font-extrabold tabular-nums"
              style={{ color: teamColor.hex }}
            >
              {state.runRate}
            </span>
            <span className="text-[#94A3B8]">·</span>
            <span className="font-mono text-[11px] font-bold text-[#334155] tabular-nums">
              Ext {state.extras.total}
            </span>
          </p>
        </div>

        {/* Center: Large Batting Team Monogram Badge */}
        <div
          className="h-14 w-14 sm:h-16 sm:w-16 rounded-full shrink-0 flex flex-col items-center justify-center text-white shadow-inner border-[3px]"
          style={{
            backgroundColor: teamColor.hex,
            borderColor: '#FFFFFF',
            boxShadow: `0 0 0 2px ${hexToRgba(teamColor.hex, 0.5)}`,
          }}
        >
          <span className="font-display text-lg sm:text-xl font-extrabold tracking-wide leading-none">
            {getTeamShortCode(state.battingTeamName)}
          </span>
          <span className="text-[8px] font-bold tracking-widest opacity-90 uppercase mt-0.5">
            BAT
          </span>
        </div>

        {/* Right: Bowling Team Badge + Name + CLEAR Live Overs/Total Overs */}
        <button
          type="button"
          onClick={onChangeOvers}
          disabled={!onChangeOvers || state.isEnded}
          className="flex flex-col items-center text-center shrink-0 min-w-[92px] sm:min-w-[108px] rounded-xl px-1.5 py-1 hover:bg-black/5 disabled:hover:bg-transparent transition-colors"
          title="Tap to change match overs"
        >
          <div
            className="h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center text-white border-2 border-white shadow"
            style={{
              backgroundColor: bowlingTeamColor.hex,
              boxShadow: `0 0 0 1.5px ${hexToRgba(bowlingTeamColor.hex, 0.45)}`,
            }}
          >
            <span className="font-display text-xs sm:text-sm font-extrabold tracking-wide leading-none">
              {getTeamShortCode(state.bowlingTeamName)}
            </span>
          </div>
          <p className="mt-1 text-[10px] font-extrabold uppercase tracking-wide text-[#334155] max-w-[104px] truncate leading-tight">
            {state.bowlingTeamName.length > 10
              ? getTeamShortCode(state.bowlingTeamName)
              : state.bowlingTeamName}
          </p>
          <p className="mt-0.5 font-mono text-sm sm:text-base font-extrabold text-[#0B1220] tabular-nums leading-none">
            {state.oversText}
            <span className="text-xs font-bold text-[#475569]">/{maxOvers}</span>
          </p>
          <p className="text-[10px] font-bold text-[#475569] tabular-nums leading-tight mt-0.5">
            {completedOvers} ov · {ballsInOver} b
          </p>
          {inningsNumber === 2 && firstInningsSummary && (
            <p className="font-mono text-[10px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              1st: {firstInningsSummary.totalRuns}/{firstInningsSummary.wickets}
            </p>
          )}
        </button>
      </div>

      {/* Dark Navy Chase / Required Run Rate Strip */}
      <div className="rounded-xl bg-[#0F182A] border border-[#1E2E4A] px-3 py-2 space-y-1.5">
        {state.target !== null ? (
          <>
            <p className="text-center text-sm sm:text-base font-bold text-white leading-snug">
              {state.isTargetChased ? (
                <span className="text-[#4ADE80]">
                  {state.battingTeamName} reached target {state.target}!
                </span>
              ) : (
                <>
                  Need{' '}
                  <span className="font-mono text-base sm:text-lg font-extrabold text-[#FACC15] tabular-nums">
                    {state.runsNeeded}
                  </span>{' '}
                  runs in{' '}
                  <span className="font-mono text-base sm:text-lg font-extrabold text-white tabular-nums">
                    {state.ballsRemaining}
                  </span>{' '}
                  balls
                </>
              )}
            </p>
            <div className="grid grid-cols-3 gap-2 pt-1 border-t border-[#1E2E4A] text-center">
              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                  Target
                </p>
                <p className="font-mono text-base sm:text-lg font-extrabold text-[#FACC15] tabular-nums leading-tight">
                  {state.target}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                  Required RR
                </p>
                <p className="font-mono text-base sm:text-lg font-extrabold text-[#FB923C] tabular-nums leading-tight">
                  {state.isTargetChased ? '0.00' : state.requiredRunRate ?? '0.00'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                  Current RR
                </p>
                <p
                  className="font-mono text-base sm:text-lg font-extrabold tabular-nums leading-tight"
                  style={{ color: teamColor.textHex }}
                >
                  {state.runRate}
                </p>
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                Current RR
              </p>
              <p
                className="font-mono text-base sm:text-lg font-extrabold tabular-nums leading-tight"
                style={{ color: teamColor.textHex }}
              >
                {state.runRate}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                Overs
              </p>
              <p className="font-mono text-base sm:text-lg font-extrabold text-white tabular-nums leading-tight">
                {state.oversText}
                <span className="text-xs font-bold text-[#94A3B8]">/{maxOvers}</span>
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase">
                Extras
              </p>
              <p className="font-mono text-base sm:text-lg font-extrabold text-[#FACC15] tabular-nums leading-tight">
                {state.extras.total}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Light Split Batsmen Card + Swap Strike / Replace Batter */}
      <div className="rounded-xl bg-[#CBD5E1] text-[#0F172A] overflow-hidden shadow-md">
        <div className="grid grid-cols-2 divide-x divide-[#94A3B8]">
          {renderSplitBatter(striker, true)}
          {renderSplitBatter(nonStriker, false)}
        </div>

        <div className="px-2 pb-1.5 pt-0.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSwapStrike}
            disabled={state.isEnded || !striker || !nonStriker}
            className="h-[30px] px-2.5 rounded-md bg-[#0B1220] hover:bg-[#1E293B] disabled:opacity-45 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
          >
            <ArrowLeftRight className="h-3 w-3" />
            <span>Swap Strike</span>
          </button>

          <button
            type="button"
            onClick={onAddNewBatsman}
            disabled={state.isEnded || !onAddNewBatsman || !state.needsNewBatsman}
            className={`h-[30px] px-2.5 rounded-md text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors ${
              state.needsNewBatsman && !state.isEnded
                ? 'bg-[#EA580C] hover:bg-[#C2410C] ring-2 ring-[#FDBA74]'
                : 'bg-[#0B1220] opacity-70 cursor-default'
            }`}
            title={
              state.needsNewBatsman
                ? 'Add replacement batsman for the wicket'
                : 'Available after a wicket falls'
            }
          >
            {state.needsNewBatsman && <UserPlus className="h-3 w-3" />}
            <span>Replace Batter</span>
          </button>
        </div>
      </div>
    </section>
  );
}
