import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { useScorebook } from '../context/ScorebookContext';
import { calculateMatchResult, computeInningsState } from '../utils/scoringEngine';
import { getMatchRoute, getMatchStatusLabel } from './HomePage';

export function TournamentDetailPage() {
  const { tournamentId } = useParams<{ tournamentId: string }>();
  const navigate = useNavigate();
  const { tournaments, matches, deleteTournament } = useScorebook();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const tournament = tournaments.find((t) => t.id === tournamentId);
  const tournamentMatches = matches
    .filter((m) => m.tournamentId === tournamentId)
    .sort((a, b) => b.matchNumber - a.matchNumber);

  if (!tournament) {
    return (
      <AppShell title="Tournament" backTo="/">
        <EmptyState
          title="Tournament not found"
          description="This tournament may have been deleted from local storage."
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

  return (
    <AppShell
      title={tournament.name}
      backTo="/"
      headerAction={
        <Link
          to={`/tournaments/${tournament.id}/matches/new`}
          className="min-h-[38px] px-3.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Add Match</span>
        </Link>
      }
    >
      {/* Tournament Summary Header */}
      <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-wide">
            {tournament.name}
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{tournament.location}</span>
            <span aria-hidden="true">·</span>
            <span>{tournament.date}</span>
            <span aria-hidden="true">·</span>
            <span>{tournament.ballType}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums text-[#E2E8F0]">
              {tournamentMatches.length}{' '}
              {tournamentMatches.length === 1 ? 'Match' : 'Matches'}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to={`/tournaments/${tournament.id}/matches/new`}
            className="min-h-[46px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Create Match #{tournamentMatches.length + 1}</span>
          </Link>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="min-h-[46px] min-w-[46px] rounded-xl bg-[#1B2A44] hover:bg-[#7F1D1D] text-[#CBD5E1] hover:text-white flex items-center justify-center transition-colors"
            aria-label="Delete tournament"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Matches List */}
      <section className="mt-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Tournament Matches</h2>
          <span className="text-xs text-[#94A3B8]">
            Unlimited matches supported
          </span>
        </div>

        {tournamentMatches.length === 0 ? (
          <EmptyState
            title="No matches yet"
            description="Create Match #1 to set up teams, players, overs, and toss."
            action={
              <Link
                to={`/tournaments/${tournament.id}/matches/new`}
                className="min-h-[48px] px-6 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>Create First Match</span>
              </Link>
            }
          />
        ) : (
          <div className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] divide-y divide-[#1E2E4A] overflow-hidden">
            {tournamentMatches.map((match) => {
              const s1 = match.firstInnings
                ? computeInningsState(match, match.firstInnings)
                : null;
              const s2 = match.secondInnings
                ? computeInningsState(match, match.secondInnings)
                : null;
              const result =
                match.status === 'completed'
                  ? calculateMatchResult(match)
                  : null;
              return (
                <Link
                  key={match.id}
                  to={getMatchRoute(match)}
                  className="p-4 sm:p-5 flex items-center justify-between gap-4 hover:bg-[#17233B] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#94A3B8]">
                      <span className="font-semibold text-white tabular-nums">
                        Match #{match.matchNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{match.overs} overs</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          match.status === 'live_1st' ||
                          match.status === 'live_2nd'
                            ? 'text-[#4ADE80]'
                            : match.status === 'completed'
                              ? 'text-[#CBD5E1]'
                              : 'text-[#FBBF24]'
                        }`}
                      >
                        {getMatchStatusLabel(match)}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base sm:text-lg font-bold text-white truncate">
                      {match.teamA.name} vs {match.teamB.name}
                    </h3>
                    {(s1 || s2) && (
                      <p className="mt-1 text-xs sm:text-sm font-mono tabular-nums text-[#CBD5E1]">
                        {s1 && `${s1.battingTeamName} ${s1.totalRuns}/${s1.wickets} (${s1.oversText})`}
                        {s2 && `  ·  ${s2.battingTeamName} ${s2.totalRuns}/${s2.wickets} (${s2.oversText})`}
                      </p>
                    )}
                    {result && (
                      <p className="mt-1 text-xs font-semibold text-[#4ADE80]">
                        {result.headline}
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-5 w-5 text-[#64748B] shrink-0" />
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete Tournament?"
        description={`This will permanently remove "${tournament.name}" and all ${tournamentMatches.length} matches inside it from this device.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          deleteTournament(tournament.id);
          navigate('/');
        }}
      />
    </AppShell>
  );
}
