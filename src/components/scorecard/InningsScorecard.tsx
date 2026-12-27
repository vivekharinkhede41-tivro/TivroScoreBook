import { useState } from 'react';
import { ChevronDown, ChevronUp, Pencil } from 'lucide-react';
import { ComputedInnings } from '../../types/cricket';
import {
  formatEconomy,
  formatOvers,
  formatStrikeRate,
} from '../../utils/scoringEngine';
import {
  TEAM_COLOR_PALETTE,
  TeamColorOption,
  hexToRgba,
} from '../../utils/teamColors';

interface InningsScorecardProps {
  title: string;
  state: ComputedInnings;
  battingColor?: TeamColorOption;
  bowlingColor?: TeamColorOption;
  onRenameBatter?: (playerId: string, currentName: string) => void;
  onRenameBowler?: (playerId: string, currentName: string) => void;
}

export function InningsScorecard({
  title,
  state,
  battingColor = TEAM_COLOR_PALETTE[0],
  bowlingColor = TEAM_COLOR_PALETTE[1],
  onRenameBatter,
  onRenameBowler,
}: InningsScorecardProps) {
  const [showBallLog, setShowBallLog] = useState(false);

  const oversGrouped = new Map<number, typeof state.deliveryDisplays>();
  for (const d of state.deliveryDisplays) {
    const arr = oversGrouped.get(d.overNumber) ?? [];
    arr.push(d);
    oversGrouped.set(d.overNumber, arr);
  }
  const overEntries = Array.from(oversGrouped.entries()).sort(
    (a, b) => a[0] - b[0]
  );

  return (
    <section
      className="rounded-2xl bg-[#131E33] border-2 overflow-hidden"
      style={{ borderColor: hexToRgba(battingColor.hex, 0.5) }}
    >
      {/* Header */}
      <div
        className="px-4 sm:px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{
          backgroundColor: hexToRgba(battingColor.hex, 0.16),
          borderBottomColor: hexToRgba(battingColor.hex, 0.3),
        }}
      >
        <div>
          <p
            className="text-[11px] font-bold tracking-wider"
            style={{ color: battingColor.textHex }}
          >
            {title}
          </p>
          <h3 className="font-display text-2xl sm:text-3xl font-extrabold tracking-wide uppercase text-white leading-tight">
            {state.battingTeamName}
          </h3>
        </div>
        <div className="text-right">
          <p className="font-display text-3xl font-bold text-white tabular-nums leading-none">
            {state.totalRuns}/{state.wickets}
          </p>
          <p className="text-xs text-[#94A3B8] font-mono tabular-nums mt-0.5">
            {state.oversText} ov · RR {state.runRate}
          </p>
        </div>
      </div>

      {/* Batting Table */}
      <div className="px-4 sm:px-5 py-3">
        <h4 className="text-xs font-bold tracking-wider text-[#94A3B8] mb-2">
          BATTING SCORECARD
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-[#94A3B8] border-b border-[#1E2E4A]">
                <th className="py-2 text-left font-medium">Batter</th>
                <th className="py-2 text-right font-medium w-10">R</th>
                <th className="py-2 text-right font-medium w-10">B</th>
                <th className="py-2 text-right font-medium w-9">4s</th>
                <th className="py-2 text-right font-medium w-9">6s</th>
                <th className="py-2 text-right font-medium w-14">SR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E4A]/60">
              {state.battingStats.map((b) => (
                <tr key={b.playerId}>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold text-white">
                        {b.playerName}
                      </span>
                      {onRenameBatter && (
                        <button
                          type="button"
                          onClick={() =>
                            onRenameBatter(b.playerId, b.playerName)
                          }
                          aria-label={`Edit ${b.playerName}`}
                          title={`Edit ${b.playerName}`}
                          className="h-6 w-6 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#1B2A44] inline-flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                    <p className="text-xs text-[#94A3B8]">{b.dismissalText}</p>
                  </td>
                  <td className="py-2.5 text-right font-mono font-bold text-white tabular-nums">
                    {b.runs}
                  </td>
                  <td className="py-2.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                    {b.balls}
                  </td>
                  <td className="py-2.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                    {b.fours}
                  </td>
                  <td className="py-2.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                    {b.sixes}
                  </td>
                  <td className="py-2.5 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                    {formatStrikeRate(b.runs, b.balls)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Extras & Total */}
        <div className="mt-3 pt-3 border-t border-[#1E2E4A] flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
          <span className="text-[#CBD5E1]">
            Extras:{' '}
            <span className="font-mono font-bold text-white tabular-nums">
              {state.extras.total}
            </span>{' '}
            <span className="text-[#94A3B8] font-mono tabular-nums">
              (Wd {state.extras.wides}, Nb {state.extras.noBalls}, B{' '}
              {state.extras.byes}, Lb {state.extras.legByes})
            </span>
          </span>
          <span className="font-bold text-white font-mono tabular-nums">
            Total {state.totalRuns}/{state.wickets} ({state.oversText} ov)
          </span>
        </div>

        {state.availableNextBatsmen.length > 0 && (
          <p className="mt-2.5 text-xs text-[#94A3B8]">
            Did not bat:{' '}
            <span className="text-[#CBD5E1]">
              {state.availableNextBatsmen.map((p) => p.name).join(', ')}
            </span>
          </p>
        )}

        {state.fallOfWickets.length > 0 && (
          <p className="mt-2 text-xs text-[#94A3B8]">
            Fall of wickets:{' '}
            <span className="font-mono text-[#CBD5E1] tabular-nums">
              {state.fallOfWickets
                .map(
                  (f) =>
                    `${f.runs}-${f.wicketNumber} (${f.playerName}, ${formatOvers(
                      f.legalBalls
                    )})`
                )
                .join(' · ')}
            </span>
          </p>
        )}
      </div>

      {/* Bowling Table */}
      <div className="px-4 sm:px-5 py-3 border-t border-[#1E2E4A] bg-[#0F182A]/50">
        <h4
          className="text-xs font-bold tracking-wider uppercase mb-2"
          style={{ color: bowlingColor.textHex }}
        >
          BOWLING SCORECARD · {state.bowlingTeamName}
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[11px] text-[#94A3B8] border-b border-[#1E2E4A]">
                <th className="py-2 text-left font-medium">Bowler</th>
                <th className="py-2 text-right font-medium w-11">O</th>
                <th className="py-2 text-right font-medium w-9">M</th>
                <th className="py-2 text-right font-medium w-11">R</th>
                <th className="py-2 text-right font-medium w-10">W</th>
                <th className="py-2 text-right font-medium w-14">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E4A]/60">
              {state.bowlingStats.map((bw) => (
                <tr key={bw.playerId}>
                  <td className="py-2 pr-3 font-semibold text-white">
                    <div className="flex items-center gap-1.5">
                      <span>{bw.playerName}</span>
                      {onRenameBowler && (
                        <button
                          type="button"
                          onClick={() =>
                            onRenameBowler(bw.playerId, bw.playerName)
                          }
                          aria-label={`Edit ${bw.playerName}`}
                          title={`Edit ${bw.playerName}`}
                          className="h-6 w-6 rounded-md text-[#94A3B8] hover:text-white hover:bg-[#1B2A44] inline-flex items-center justify-center shrink-0 transition-colors"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-2 text-right font-mono text-[#E2E8F0] tabular-nums">
                    {formatOvers(bw.legalBalls)}
                  </td>
                  <td className="py-2 text-right font-mono text-[#CBD5E1] tabular-nums">
                    {bw.maidens}
                  </td>
                  <td className="py-2 text-right font-mono text-[#E2E8F0] tabular-nums">
                    {bw.runsConceded}
                  </td>
                  <td className="py-2 text-right font-mono font-bold text-[#FBBF24] tabular-nums">
                    {bw.wickets}
                  </td>
                  <td className="py-2 text-right font-mono text-xs text-[#94A3B8] tabular-nums">
                    {formatEconomy(bw.runsConceded, bw.legalBalls)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Expandable Over-by-Over Ball Log */}
      {overEntries.length > 0 && (
        <div className="border-t border-[#1E2E4A]">
          <button
            type="button"
            onClick={() => setShowBallLog((v) => !v)}
            className="w-full min-h-[44px] px-4 sm:px-5 flex items-center justify-between text-xs font-semibold text-[#CBD5E1] hover:bg-[#17233B] transition-colors"
          >
            <span>
              Ball-by-Ball History ({state.deliveryDisplays.length} deliveries)
            </span>
            {showBallLog ? (
              <ChevronUp className="h-4 w-4 text-[#94A3B8]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#94A3B8]" />
            )}
          </button>

          {showBallLog && (
            <div className="px-4 sm:px-5 pb-4 space-y-2.5 bg-[#0B1220]/40">
              {overEntries.map(([overNum, balls]) => {
                const overRuns = balls.reduce((sum, b) => sum + b.runsAdded, 0);
                const legalCount = balls.filter((b) => b.isLegal).length;
                const illegalCount = balls.length - legalCount;
                const bowlers = Array.from(
                  new Set(balls.map((b) => b.bowlerName))
                ).join(', ');
                return (
                  <div
                    key={overNum}
                    className="pt-2.5 border-t border-[#1E2E4A]/70 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-bold text-[#E2E8F0] tabular-nums">
                        Over {overNum}{' '}
                        {bowlers && (
                          <span className="font-sans font-medium text-[#CBD5E1]">
                            · {bowlers}
                          </span>
                        )}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums">
                        <span
                          className={
                            legalCount === 6
                              ? 'text-[#4ADE80] font-bold'
                              : 'text-[#FBBF24] font-bold'
                          }
                        >
                          {legalCount}/6 legal
                        </span>
                        {illegalCount > 0 && (
                          <span className="text-[#FBBF24]">
                            {' '}
                            (+{illegalCount} re-ball{illegalCount > 1 ? 's' : ''})
                          </span>
                        )}
                        <span className="text-[#94A3B8]"> · {overRuns} runs</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {balls.map((d) => (
                        <span
                          key={d.id}
                          className={`min-w-[28px] h-7 px-1.5 rounded-md font-mono text-[11px] font-bold flex items-center justify-center tabular-nums border ${
                            d.isWicket
                              ? 'bg-[#DC2626] text-white border-[#EF4444]'
                              : d.isBoundary
                                ? 'bg-[#16A34A] text-white border-[#22C55E]'
                                : !d.isLegal || d.isExtra
                                  ? 'bg-[#D97706]/25 text-[#FCD34D] border-[#F59E0B]/50'
                                  : 'bg-[#1B2A44] text-[#E2E8F0] border-[#263859]'
                          }`}
                        >
                          {d.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
