import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check, Copy, Plus, Trophy } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { EmptyState } from '../components/common/EmptyState';
import { RenamePlayerModal } from '../components/common/RenamePlayerModal';
import { InningsScorecard } from '../components/scorecard/InningsScorecard';
import { useScorebook } from '../context/ScorebookContext';
import {
  calculateMatchResult,
  computeInningsState,
  generateMatchSummaryText,
} from '../utils/scoringEngine';
import { resolveMatchTeamColors } from '../utils/teamColors';

export function MatchResultPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const { matches, tournaments, renamePlayerInMatch } = useScorebook();
  const [copied, setCopied] = useState(false);
  const [renameTarget, setRenameTarget] = useState<{
    teamKey: 'teamA' | 'teamB';
    playerId: string;
    roleLabel: 'Batsman' | 'Bowler';
    currentName: string;
  } | null>(null);

  const match = matches.find((m) => m.id === matchId);

  if (!match || !match.firstInnings) {
    return (
      <AppShell title="Match Result" backTo="/">
        <EmptyState
          title="Result not ready"
          description="Complete both innings of the match to view the full result and scorecard."
          action={
            <Link
              to="/"
              className="min-h-[44px] px-5 rounded-xl bg-[#16A34A] text-white text-sm font-semibold inline-flex items-center"
            >
              Back to Home
            </Link>
          }
        />
      </AppShell>
    );
  }

  const tournament = tournaments.find((t) => t.id === match.tournamentId);
  const firstState = computeInningsState(match, match.firstInnings);
  const secondState = match.secondInnings
    ? computeInningsState(match, match.secondInnings)
    : null;
  const result = calculateMatchResult(match);
  const teamColors = resolveMatchTeamColors(match);

  // Calculate top performances strictly from real match stats
  const allBatters = [
    ...firstState.battingStats.map((b) => ({
      ...b,
      teamName: firstState.battingTeamName,
    })),
    ...(secondState
      ? secondState.battingStats.map((b) => ({
          ...b,
          teamName: secondState.battingTeamName,
        }))
      : []),
  ];
  const topBatter = [...allBatters].sort(
    (a, b) => b.runs - a.runs || a.balls - b.balls
  )[0];

  const allBowlers = [
    ...firstState.bowlingStats.map((b) => ({
      ...b,
      teamName: firstState.bowlingTeamName,
    })),
    ...(secondState
      ? secondState.bowlingStats.map((b) => ({
          ...b,
          teamName: secondState.bowlingTeamName,
        }))
      : []),
  ];
  const topBowler = [...allBowlers].sort(
    (a, b) => b.wickets - a.wickets || a.runsConceded - b.runsConceded
  )[0];

  const handleCopySummary = async () => {
    const text = generateMatchSummaryText(match, tournament?.name);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored cleanly
    }
  };

  return (
    <AppShell
      title={`Match #${match.matchNumber} Result`}
      backTo={tournament ? `/tournaments/${tournament.id}` : '/history'}
      headerAction={
        <button
          type="button"
          onClick={handleCopySummary}
          className="min-h-[38px] px-3.5 rounded-lg bg-[#1B2A44] hover:bg-[#263859] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-[#4ADE80]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              <span>Copy Summary</span>
            </>
          )}
        </button>
      }
    >
      <div className="space-y-5">
        {/* Winning Banner */}
        <section className="rounded-2xl bg-[#131E33] border border-[#22C55E]/40 p-5 sm:p-7">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="h-12 w-12 rounded-xl bg-[#16A34A]/20 border border-[#22C55E]/40 flex items-center justify-center shrink-0">
                <Trophy className="h-6 w-6 text-[#4ADE80]" />
              </div>
              <div>
                <p className="text-xs text-[#94A3B8]">
                  {tournament ? `${tournament.name} · ` : ''}Match #
                  {match.matchNumber} · {match.overs} Overs
                </p>
                <h1 className="mt-0.5 font-display text-3xl sm:text-4xl font-bold text-white tracking-wide">
                  {result ? result.winnerName : 'Match In Progress'}
                </h1>
                <p className="mt-1 text-base font-semibold text-[#4ADE80]">
                  {result
                    ? result.marginText
                    : `${firstState.battingTeamName} ${firstState.totalRuns}/${firstState.wickets}`}
                </p>
              </div>
            </div>

            {/* Side-by-side summary scores */}
            <div className="flex items-center gap-4 shrink-0">
              <div className="text-right">
                <p className="text-xs text-[#94A3B8] truncate max-w-[130px]">
                  {firstState.battingTeamName}
                </p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                  {firstState.totalRuns}/{firstState.wickets}
                </p>
                <p className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                  ({firstState.oversText} ov)
                </p>
              </div>
              {secondState && (
                <>
                  <span className="text-[#475569] text-sm font-bold">vs</span>
                  <div className="text-right">
                    <p className="text-xs text-[#94A3B8] truncate max-w-[130px]">
                      {secondState.battingTeamName}
                    </p>
                    <p className="font-display text-2xl sm:text-3xl font-bold text-white tabular-nums">
                      {secondState.totalRuns}/{secondState.wickets}
                    </p>
                    <p className="text-[11px] font-mono text-[#94A3B8] tabular-nums">
                      ({secondState.oversText} ov)
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Top Player Performances */}
        {(topBatter || topBowler) && (
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {topBatter && (
              <div className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wider text-[#4ADE80]">
                    TOP SCORER
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-white truncate">
                    {topBatter.playerName}
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate">
                    {topBatter.teamName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-3xl font-bold text-white tabular-nums">
                    {topBatter.runs}
                  </p>
                  <p className="text-xs font-mono text-[#94A3B8] tabular-nums">
                    {topBatter.balls}b · {topBatter.fours}×4 · {topBatter.sixes}×6
                  </p>
                </div>
              </div>
            )}

            {topBowler && (
              <div className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold tracking-wider text-[#FBBF24]">
                    BEST BOWLER
                  </p>
                  <p className="mt-0.5 text-lg font-bold text-white truncate">
                    {topBowler.playerName}
                  </p>
                  <p className="text-xs text-[#94A3B8] truncate">
                    {topBowler.teamName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-display text-3xl font-bold text-[#FBBF24] tabular-nums">
                    {topBowler.wickets}/{topBowler.runsConceded}
                  </p>
                  <p className="text-xs font-mono text-[#94A3B8] tabular-nums">
                    {Math.floor(topBowler.legalBalls / 6)}.
                    {topBowler.legalBalls % 6} ov · {topBowler.maidens}M
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Both Innings Scorecards */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
          <InningsScorecard
            title="1ST INNINGS"
            state={firstState}
            battingColor={teamColors[match.firstInnings.battingTeamKey]}
            bowlingColor={teamColors[match.firstInnings.bowlingTeamKey]}
            onRenameBatter={(playerId, currentName) =>
              setRenameTarget({
                teamKey: match.firstInnings!.battingTeamKey,
                playerId,
                roleLabel: 'Batsman',
                currentName,
              })
            }
            onRenameBowler={(playerId, currentName) =>
              setRenameTarget({
                teamKey: match.firstInnings!.bowlingTeamKey,
                playerId,
                roleLabel: 'Bowler',
                currentName,
              })
            }
          />
          {secondState && match.secondInnings && (
            <InningsScorecard
              title="2ND INNINGS"
              state={secondState}
              battingColor={teamColors[match.secondInnings.battingTeamKey]}
              bowlingColor={teamColors[match.secondInnings.bowlingTeamKey]}
              onRenameBatter={(playerId, currentName) =>
                setRenameTarget({
                  teamKey: match.secondInnings!.battingTeamKey,
                  playerId,
                  roleLabel: 'Batsman',
                  currentName,
                })
              }
              onRenameBowler={(playerId, currentName) =>
                setRenameTarget({
                  teamKey: match.secondInnings!.bowlingTeamKey,
                  playerId,
                  roleLabel: 'Bowler',
                  currentName,
                })
              }
            />
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          {tournament && (
            <Link
              to={`/tournaments/${tournament.id}/matches/new`}
              className="min-h-[48px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              <span>Next Match in Tournament</span>
            </Link>
          )}
          <Link
            to="/history"
            className="min-h-[48px] px-5 rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-white text-sm font-semibold inline-flex items-center"
          >
            Match History
          </Link>
          <Link
            to="/"
            className="min-h-[48px] px-5 rounded-xl bg-[#131E33] hover:bg-[#1B2A44] border border-[#263859] text-[#E2E8F0] text-sm font-semibold inline-flex items-center"
          >
            Home Dashboard
          </Link>
        </div>
      </div>

      <RenamePlayerModal
        open={Boolean(renameTarget)}
        roleLabel={renameTarget?.roleLabel ?? 'Player'}
        currentName={renameTarget?.currentName ?? ''}
        onClose={() => setRenameTarget(null)}
        onSave={(newName) => {
          if (!renameTarget) return;
          renamePlayerInMatch(
            match.id,
            renameTarget.teamKey,
            renameTarget.playerId,
            newName
          );
        }}
      />
    </AppShell>
  );
}
