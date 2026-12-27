import { Disc, Pencil } from 'lucide-react';
import { ComputedInnings } from '../../types/cricket';
import { formatOvers } from '../../utils/scoringEngine';
import {
  TEAM_COLOR_PALETTE,
  TeamColorOption,
  hexToRgba,
} from '../../utils/teamColors';

interface BowlingSectionProps {
  state: ComputedInnings;
  maxOvers?: number;
  teamColor?: TeamColorOption;
  onChangeBowler?: () => void;
  onRenamePlayer?: (playerId: string, currentName: string) => void;
}

export function BowlingSection({
  state,
  maxOvers,
  teamColor = TEAM_COLOR_PALETTE[1],
  onChangeBowler,
  onRenamePlayer,
}: BowlingSectionProps) {
  const currentBowler = state.bowlingStats.find(
    (b) => b.playerId === state.currentBowlerId
  );

  const bowlerSummary = currentBowler
    ? `${formatOvers(currentBowler.legalBalls)}-${currentBowler.maidens}-${currentBowler.runsConceded}-${currentBowler.wickets}`
    : '0.0-0-0-0';

  const completedOvers = Math.floor(state.legalBalls / 6);
  const ballsInOver = state.legalBalls % 6;

  return (
    <section
      aria-label="Current Bowler Figures"
      className="rounded-xl bg-[#0F182A] border px-3 py-2 space-y-1.5"
      style={{ borderColor: hexToRgba(teamColor.hex, 0.45) }}
    >
      {/* Bowling Team Name + Live Team Overs / Balls out of Total Overs */}
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span
          className="font-display text-sm font-extrabold uppercase tracking-wide truncate"
          style={{ color: teamColor.textHex }}
        >
          Bowling · {state.bowlingTeamName}
        </span>
        <span className="font-mono text-xs font-extrabold text-white tabular-nums whitespace-nowrap shrink-0">
          {state.oversText}
          {maxOvers !== undefined && (
            <span className="text-[#94A3B8] font-bold">/{maxOvers} ov</span>
          )}{' '}
          <span className="text-[10px] font-semibold text-[#CBD5E1]">
            ({completedOvers} ov, {ballsInOver} b)
          </span>
        </span>
      </div>

      {/* Current Bowler Name + Edit + Change + O-M-R-W */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Disc
            className="h-4 w-4 shrink-0"
            style={{ color: teamColor.textHex }}
          />
          <span className="text-sm font-bold text-white truncate">
            {currentBowler?.playerName ?? 'Select bowler'}
          </span>
          {currentBowler && onRenamePlayer && (
            <button
              type="button"
              onClick={() =>
                onRenamePlayer(currentBowler.playerId, currentBowler.playerName)
              }
              aria-label={`Edit ${currentBowler.playerName}`}
              title={`Edit ${currentBowler.playerName}`}
              className="h-6 w-6 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#1B2A44] inline-flex items-center justify-center shrink-0 transition-colors"
            >
              <Pencil className="h-3 w-3" />
            </button>
          )}
          {onChangeBowler && !state.isEnded && (
            <button
              type="button"
              onClick={onChangeBowler}
              className="min-h-[24px] px-2 rounded-md bg-[#131E33] hover:bg-[#1B2A44] border border-[#263859] text-[10px] font-bold text-[#CBD5E1] whitespace-nowrap shrink-0 transition-colors"
            >
              Change
            </button>
          )}
        </div>

        <span
          className="font-mono text-sm sm:text-base font-extrabold tabular-nums shrink-0 tracking-tight"
          style={{ color: teamColor.textHex }}
          title="Overs-Maidens-Runs-Wickets"
        >
          {bowlerSummary}
        </span>
      </div>
    </section>
  );
}
