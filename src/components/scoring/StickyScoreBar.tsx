import { ArrowLeftRight, UserPlus } from 'lucide-react';
import { ComputedInnings } from '../../types/cricket';
import {
  TEAM_COLOR_PALETTE,
  TeamColorOption,
  getTeamShortCode,
  hexToRgba,
} from '../../utils/teamColors';

interface StickyScoreBarProps {
  inningsNumber: 1 | 2;
  maxOvers: number;
  maxWidthClass?: string;
  state: ComputedInnings;
  teamColor?: TeamColorOption;
  onSwapStrike: () => void;
  onAddNewBatsman?: () => void;
}

export function StickyScoreBar({
  inningsNumber,
  maxOvers,
  maxWidthClass = 'max-w-5xl',
  state,
  teamColor = TEAM_COLOR_PALETTE[0],
  onSwapStrike,
  onAddNewBatsman,
}: StickyScoreBarProps) {
  const striker = state.battingStats.find((b) => b.playerId === state.strikerId);
  const nonStriker = state.battingStats.find(
    (b) => b.playerId === state.nonStrikerId
  );

  const renderBatter = (
    stat: NonNullable<typeof striker>,
    isStriker: boolean
  ) => {
    const isDismissedPending = stat.isOut && state.needsNewBatsman;
    return (
      <div
        className={`flex items-center gap-1 min-w-0 px-2 py-1 rounded-lg border text-xs ${
          isDismissedPending
            ? 'bg-[#DC2626]/20 border-[#F87171]/60 text-[#FECACA]'
            : isStriker
              ? 'text-white'
              : 'bg-[#131E33] border-[#263859] text-[#CBD5E1]'
        }`}
        style={
          !isDismissedPending && isStriker
            ? {
                backgroundColor: hexToRgba(teamColor.hex, 0.25),
                borderColor: hexToRgba(teamColor.hex, 0.65),
              }
            : undefined
        }
      >
        <span className="font-semibold truncate max-w-[92px] sm:max-w-[150px]">
          {stat.playerName}
        </span>
        {isStriker && !stat.isOut && (
          <span
            className="font-bold shrink-0"
            style={{ color: teamColor.textHex }}
            aria-label="On strike"
          >
            *
          </span>
        )}
        {stat.isOut && (
          <span className="text-[10px] font-bold text-[#F87171] shrink-0">
            OUT
          </span>
        )}
        <span className="font-mono font-bold tabular-nums shrink-0 text-[11px]">
          {stat.runs}
          <span className="font-normal text-[#94A3B8]">({stat.balls})</span>
        </span>
      </div>
    );
  };

  return (
    <div
      role="region"
      aria-label="Pinned live batting score"
      className="fixed top-14 left-0 right-0 z-20 bg-[#0B1220]/98 backdrop-blur-md border-b-2 shadow-xl shadow-black/40"
      style={{ borderBottomColor: teamColor.hex }}
    >
      <div className={`${maxWidthClass} mx-auto px-3 sm:px-6 py-2 space-y-1.5`}>
        {/* Row 1: Team Name + Score + Overs */}
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span
                className="text-[10px] font-bold tracking-wider shrink-0"
                style={{ color: teamColor.textHex }}
              >
                {inningsNumber === 1 ? '1ST' : '2ND'}
              </span>
              <span
                className="font-display text-xl sm:text-2xl font-extrabold tracking-wide uppercase text-white truncate leading-none"
                title={state.battingTeamName}
              >
                {state.battingTeamName.length > 6 ? (
                  <>
                    <span className="sm:hidden">
                      {getTeamShortCode(state.battingTeamName)}
                    </span>
                    <span className="hidden sm:inline">
                      {state.battingTeamName}
                    </span>
                  </>
                ) : (
                  state.battingTeamName
                )}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-mono text-[#CBD5E1] tabular-nums">
              CRR{' '}
              <span
                className="font-extrabold"
                style={{ color: teamColor.textHex }}
              >
                {state.runRate}
              </span>
              {state.target !== null && !state.isTargetChased && (
                <>
                  {' '}
                  · RRR{' '}
                  <span className="font-extrabold text-[#FB923C]">
                    {state.requiredRunRate ?? '0.00'}
                  </span>
                </>
              )}
            </p>
          </div>

          <div className="flex items-baseline gap-2 shrink-0">
            <span className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums leading-none">
              {state.totalRuns}/{state.wickets}
            </span>
            <span className="font-mono text-xs font-bold text-[#CBD5E1] tabular-nums">
              ({state.oversText}/{maxOvers})
            </span>
          </div>
        </div>

        {/* Row 2: Striker + Non-Striker + Quick Swap / Target */}
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
            {striker && renderBatter(striker, true)}
            {nonStriker && renderBatter(nonStriker, false)}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {state.needsNewBatsman && onAddNewBatsman ? (
              <button
                type="button"
                onClick={onAddNewBatsman}
                className="min-h-[28px] px-2 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap"
              >
                <UserPlus className="h-3 w-3" />
                <span>Add</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onSwapStrike}
                disabled={state.isEnded || !striker || !nonStriker}
                aria-label="Swap strike"
                title="Swap strike"
                className="min-h-[28px] min-w-[28px] px-1.5 rounded-lg bg-[#131E33] hover:bg-[#1B2A44] disabled:opacity-40 border text-white inline-flex items-center justify-center"
                style={{
                  borderColor: hexToRgba(teamColor.hex, 0.5),
                  color: teamColor.textHex,
                }}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {state.target !== null && !state.isTargetChased && (
          <p className="text-xs font-bold text-[#FACC15] font-mono tabular-nums">
            Target {state.target} · Need {state.runsNeeded} off {state.ballsRemaining} balls
          </p>
        )}
      </div>
    </div>
  );
}
