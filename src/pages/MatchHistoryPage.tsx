import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, ChevronRight, Cloud, HardDrive, MapPin, Search, Trash2 } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';
import { useScorebook } from '../context/ScorebookContext';
import { calculateMatchResult, computeInningsState } from '../utils/scoringEngine';
import { getMatchRoute, getMatchStatusLabel } from './HomePage';

function formatMatchDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function MatchHistoryPage() {
  const { matches, tournaments, storageMode, deleteMatch } = useScorebook();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'live' | 'completed'>('all');
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const tournamentById = useMemo(
    () => new Map(tournaments.map((t) => [t.id, t])),
    [tournaments]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...matches]
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .filter((m) => {
        if (statusFilter === 'completed' && m.status !== 'completed') return false;
        if (
          statusFilter === 'live' &&
          m.status !== 'live_1st' &&
          m.status !== 'live_2nd' &&
          m.status !== 'innings_break'
        ) {
          return false;
        }
        if (!q) return true;
        const trn = tournamentById.get(m.tournamentId);
        const trnName = (trn?.name ?? '').toLowerCase();
        const trnLoc = (trn?.location ?? '').toLowerCase();
        return (
          m.teamA.name.toLowerCase().includes(q) ||
          m.teamB.name.toLowerCase().includes(q) ||
          trnName.includes(q) ||
          trnLoc.includes(q)
        );
      });
  }, [matches, search, statusFilter, tournamentById]);

  const targetMatch = matches.find((m) => m.id === deleteTargetId);

  return (
    <AppShell title="Match History" backTo="/">
      <div className="space-y-4">
        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search team or tournament..."
              className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#131E33] border border-[#1E2E4A] shrink-0">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'live', label: 'Live' },
                { id: 'completed', label: 'Completed' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                  statusFilter === tab.id
                    ? 'bg-[#16A34A] text-white'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Matches List */}
        {filtered.length === 0 ? (
          <EmptyState
            title="No matches found"
            description={
              matches.length === 0
                ? 'Create a tournament and match to start building your history.'
                : 'Try clearing your search or switching the filter tab.'
            }
          />
        ) : (
          <div className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] divide-y divide-[#1E2E4A] overflow-hidden">
            {filtered.map((match) => {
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
              const trn = tournamentById.get(match.tournamentId);
              const trnName = trn?.name;
              const matchDate = formatMatchDate(match.dateTime || match.createdAt);

              return (
                <div
                  key={match.id}
                  className="p-4 flex items-center justify-between gap-3 hover:bg-[#17233B] transition-colors"
                >
                  <Link
                    to={getMatchRoute(match)}
                    className="flex-1 min-w-0"
                  >
                    <p className="text-xs text-[#94A3B8] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      {trnName && <span className="truncate">{trnName}</span>}
                      {trnName && <span aria-hidden="true">·</span>}
                      <span className="tabular-nums">Match #{match.matchNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{match.overs} ov</span>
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
                    </p>
                    <h2 className="mt-1 text-base font-bold text-white truncate">
                      {match.teamA.name} vs {match.teamB.name}
                    </h2>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#94A3B8]">
                      {matchDate && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {matchDate}
                        </span>
                      )}
                      {trn?.location && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {trn.location}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 font-medium text-[#CBD5E1]">
                        {storageMode === 'drive' ? (
                          <Cloud className="h-3 w-3 text-[#4ADE80]" />
                        ) : (
                          <HardDrive className="h-3 w-3 text-[#FACC15]" />
                        )}
                        {storageMode === 'drive' ? 'Google Drive' : 'Phone Storage'}
                      </span>
                    </div>
                    {(s1 || s2) && (
                      <p className="mt-1 text-xs font-mono tabular-nums text-[#CBD5E1]">
                        {s1 && `${s1.battingTeamName} ${s1.totalRuns}/${s1.wickets} (${s1.oversText})`}
                        {s2 && ` · ${s2.battingTeamName} ${s2.totalRuns}/${s2.wickets} (${s2.oversText})`}
                      </p>
                    )}
                    {result && (
                      <p className="mt-1 text-xs font-semibold text-[#4ADE80]">
                        {result.headline}
                      </p>
                    )}
                  </Link>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDeleteTargetId(match.id)}
                      className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-[#F87171] hover:bg-[#1B2A44] transition-colors"
                      aria-label="Delete match"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                    <Link
                      to={getMatchRoute(match)}
                      className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#64748B] hover:text-white"
                      aria-label="Open match"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        title="Delete Match?"
        description={
          targetMatch
            ? `Permanently delete Match #${targetMatch.matchNumber} (${targetMatch.teamA.name} vs ${targetMatch.teamB.name}) from ${
                storageMode === 'drive'
                  ? 'your Google Drive (TIVRO Scorebook)'
                  : 'this phone'
              }?`
            : 'Remove this match?'
        }
        confirmLabel="Delete"
        danger
        onCancel={() => setDeleteTargetId(null)}
        onConfirm={() => {
          if (deleteTargetId) deleteMatch(deleteTargetId);
          setDeleteTargetId(null);
        }}
      />
    </AppShell>
  );
}
