import { Link } from 'react-router-dom';
import {
  ChevronRight,
  Cloud,
  HardDrive,
  History,
  Play,
  Plus,
  Trophy,
  User,
} from 'lucide-react';
import { useAuthStorage } from '../context/AuthStorageContext';
import { useScorebook } from '../context/ScorebookContext';
import { AppShell } from '../components/common/AppShell';
import { AppLogo } from '../components/common/AppLogo';
import { EmptyState } from '../components/common/EmptyState';
import { calculateMatchResult, computeInningsState } from '../utils/scoringEngine';
import { Match } from '../types/cricket';

export function getMatchRoute(match: Match): string {
  switch (match.status) {
    case 'setup':
      return `/matches/${match.id}/setup`;
    case 'live_1st':
    case 'live_2nd':
      return `/matches/${match.id}/live`;
    case 'innings_break':
      return `/matches/${match.id}/second-innings`;
    case 'completed':
      return `/matches/${match.id}/result`;
  }
}

export function getMatchStatusLabel(match: Match): string {
  switch (match.status) {
    case 'setup':
      return 'Setup Pending';
    case 'live_1st':
      return 'Live · 1st Innings';
    case 'innings_break':
      return 'Innings Break';
    case 'live_2nd':
      return 'Live · 2nd Innings';
    case 'completed':
      return 'Completed';
  }
}

function formatShortDate(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function HomePage() {
  const { tournaments, matches, profile, storageMode } = useScorebook();
  const { user } = useAuthStorage();

  const recentMatches = [...matches]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 6);

  const liveMatches = matches.filter(
    (m) =>
      m.status === 'live_1st' ||
      m.status === 'live_2nd' ||
      m.status === 'innings_break'
  );

  const tournamentNameById = new Map(tournaments.map((t) => [t.id, t.name]));

  return (
    <AppShell>
      {/* Welcome Banner & Primary Action */}
      <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="w-fit rounded-2xl bg-[#0B1220] border border-[#FACC15]/40 p-1.5 shadow-xl shadow-black/50 shrink-0">
              <AppLogo className="h-24 w-24 sm:h-28 sm:w-28 rounded-xl" />
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-[#F87171]">
                Welcome back, {profile.name}
              </p>
              <h1 className="mt-0.5 font-brand text-3xl sm:text-4xl font-extrabold tracking-tight text-white text-balance leading-[1.1]">
                <span className="text-[#FACC15]">TIVRO</span>{' '}
                <span>Scorebook</span>
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8] max-w-lg">
                Tap-to-score cricket book for local village tournaments. Runs,
                extras, strike rotation, overs, and results update automatically.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-2.5 shrink-0">
            <Link
              to="/tournaments/new"
              className="w-full sm:w-auto min-h-[48px] px-6 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
            >
              <Plus className="h-5 w-5" />
              <span>Create New Tournament</span>
            </Link>
            {liveMatches.length > 0 && (
              <Link
                to={getMatchRoute(liveMatches[0])}
                className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-[#4ADE80] text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors"
              >
                <Play className="h-4 w-4" />
                <span>Resume Live Match</span>
              </Link>
            )}
          </div>
        </div>

        {/* Quick Navigation Strip */}
        <div className="mt-6 pt-5 border-t border-[#1E2E4A] grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Link
            to="/tournaments/new"
            className="min-h-[48px] px-3.5 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#1E2E4A] flex items-center gap-2 text-sm font-semibold text-white whitespace-nowrap transition-colors"
          >
            <Trophy className="h-4 w-4 text-[#4ADE80] shrink-0" />
            <span>Tournaments</span>
          </Link>
          <Link
            to="/matches/new"
            className="min-h-[48px] px-3.5 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#1E2E4A] flex items-center gap-2 text-sm font-semibold text-white whitespace-nowrap transition-colors"
          >
            <Plus className="h-4 w-4 text-[#4ADE80] shrink-0" />
            <span>New Match</span>
          </Link>
          <Link
            to="/history"
            className="min-h-[48px] px-3.5 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#1E2E4A] flex items-center gap-2 text-sm font-semibold text-white whitespace-nowrap transition-colors"
          >
            <History className="h-4 w-4 text-[#94A3B8] shrink-0" />
            <span>History</span>
          </Link>
          <Link
            to="/profile"
            className="min-h-[48px] px-3.5 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#1E2E4A] flex items-center gap-2 text-sm font-semibold text-white whitespace-nowrap transition-colors"
          >
            <User className="h-4 w-4 text-[#94A3B8] shrink-0" />
            <span>Profile</span>
          </Link>
        </div>
      </section>

      {/* Main 2-Column Desktop Grid */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* My Tournaments */}
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">My Tournaments</h2>
            <span className="text-xs font-medium text-[#94A3B8] tabular-nums">
              {tournaments.length} total
            </span>
          </div>

          {tournaments.length === 0 ? (
            <EmptyState
              title="No tournaments yet"
              description="Create your first village tournament to start scoring unlimited matches."
              action={
                <Link
                  to="/tournaments/new"
                  className="min-h-[44px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create Tournament</span>
                </Link>
              }
            />
          ) : (
            <div className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] divide-y divide-[#1E2E4A] overflow-hidden">
              {tournaments.map((trn) => {
                const count = matches.filter(
                  (m) => m.tournamentId === trn.id
                ).length;
                return (
                  <div
                    key={trn.id}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-[#17233B] transition-colors"
                  >
                    <Link
                      to={`/tournaments/${trn.id}`}
                      className="flex-1 min-w-0"
                    >
                      <h3 className="text-base font-bold text-white truncate">
                        {trn.name}
                      </h3>
                      <p className="mt-1 text-xs text-[#94A3B8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span>{trn.location}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(trn.date)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{trn.ballType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#CBD5E1]">
                          {count} {count === 1 ? 'match' : 'matches'}
                        </span>
                      </p>
                    </Link>
                    <Link
                      to={`/tournaments/${trn.id}/matches/new`}
                      className="min-h-[40px] px-3 rounded-lg bg-[#1B2A44] hover:bg-[#16A34A] text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Match</span>
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Matches */}
        <section className="lg:col-span-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Recent Matches</h2>
            <Link
              to="/history"
              className="text-xs font-semibold text-[#4ADE80] hover:underline"
            >
              View all
            </Link>
          </div>

          {recentMatches.length === 0 ? (
            <EmptyState
              title="No matches recorded"
              description="Once you create a tournament and start a match, recent scorecards and live games appear here."
            />
          ) : (
            <div className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] divide-y divide-[#1E2E4A] overflow-hidden">
              {recentMatches.map((match) => {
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
                const trnName = tournamentNameById.get(match.tournamentId);

                return (
                  <Link
                    key={match.id}
                    to={getMatchRoute(match)}
                    className="p-4 flex items-center justify-between gap-3 hover:bg-[#17233B] transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
                        {trnName && (
                          <>
                            <span className="truncate max-w-[160px]">
                              {trnName}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span className="tabular-nums shrink-0">
                          Match #{match.matchNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold shrink-0 ${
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

                      <div className="mt-1.5 flex items-baseline justify-between gap-2">
                        <p className="text-sm sm:text-base font-bold text-white truncate">
                          {match.teamA.name} vs {match.teamB.name}
                        </p>
                      </div>

                      {(s1 || s2) && (
                        <p className="mt-1 text-xs font-mono tabular-nums text-[#CBD5E1]">
                          {s1 && (
                            <span>
                              {s1.battingTeamName} {s1.totalRuns}/{s1.wickets} ({s1.oversText})
                            </span>
                          )}
                          {s2 && (
                            <span>
                              {' · '}
                              {s2.battingTeamName} {s2.totalRuns}/{s2.wickets} ({s2.oversText})
                            </span>
                          )}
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
      </div>

      {/* Active Storage Status */}
      <section className="mt-6 rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#0B1220] border border-[#263859] flex items-center justify-center shrink-0">
            {storageMode === 'drive' ? (
              <Cloud className="h-5 w-5 text-[#4ADE80]" />
            ) : (
              <HardDrive className="h-5 w-5 text-[#FACC15]" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-bold text-white">
              {storageMode === 'drive'
                ? 'Storage: Google Drive (Permanent)'
                : 'Storage: Phone Storage (This Device)'}
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8] leading-relaxed max-w-2xl">
              {storageMode === 'drive'
                ? `Automatically saved inside the TIVRO Scorebook folder in ${
                    user?.email || 'your Google account'
                  }. Files stay permanent until you delete them.`
                : 'Saved locally inside this browser on your phone. You can switch to Google Drive or export a backup file anytime.'}
            </p>
          </div>
        </div>
        <Link
          to="/profile"
          className="min-h-[42px] px-4 rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-xs font-semibold text-white inline-flex items-center justify-center whitespace-nowrap shrink-0 transition-colors"
        >
          Manage Storage & Files
        </Link>
      </section>
    </AppShell>
  );
}
