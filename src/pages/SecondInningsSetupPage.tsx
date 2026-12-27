import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { EmptyState } from '../components/common/EmptyState';
import { useScorebook } from '../context/ScorebookContext';
import { computeInningsState } from '../utils/scoringEngine';

export function SecondInningsSetupPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { matches, startSecondInnings } = useScorebook();

  const match = matches.find((m) => m.id === matchId);
  const firstInnings = match?.firstInnings;

  const battingTeamKey: 'teamA' | 'teamB' = firstInnings
    ? firstInnings.bowlingTeamKey
    : 'teamB';
  const bowlingTeamKey: 'teamA' | 'teamB' = firstInnings
    ? firstInnings.battingTeamKey
    : 'teamA';

  const [opener1Id, setOpener1Id] = useState('');
  const [opener1Name, setOpener1Name] = useState('');
  const [opener2Id, setOpener2Id] = useState('');
  const [opener2Name, setOpener2Name] = useState('');
  const [bowlerId, setBowlerId] = useState('');
  const [bowlerName, setBowlerName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!match || !firstInnings) return;
    setOpener1Id('');
    setOpener1Name('');
    setOpener2Id('');
    setOpener2Name('');
    setBowlerId('');
    setBowlerName('');
    setErrorMsg('');
  }, [match?.id, firstInnings?.inningsNumber, battingTeamKey, bowlingTeamKey]);

  if (!match || !firstInnings) {
    return (
      <AppShell title="Second Innings" backTo="/">
        <EmptyState
          title="First innings not available"
          description="Complete the first innings before starting the second innings."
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

  const firstState = computeInningsState(match, firstInnings);
  const target = firstState.totalRuns + 1;
  const battingTeam = match[battingTeamKey];
  const bowlingTeam = match[bowlingTeamKey];

  const handleStart = () => {
    const op1FinalName = opener1Name.trim();
    const op2FinalName = opener2Name.trim();
    const bowlFinalName = bowlerName.trim();

    if (!op1FinalName && !opener1Id) {
      setErrorMsg('Select or type Opening Batsman 1.');
      return;
    }
    if (!op2FinalName && !opener2Id) {
      setErrorMsg('Select or type Opening Batsman 2.');
      return;
    }

    const resolvedName1 =
      op1FinalName ||
      battingTeam.players.find((p) => p.id === opener1Id)?.name ||
      '';
    const resolvedName2 =
      op2FinalName ||
      battingTeam.players.find((p) => p.id === opener2Id)?.name ||
      '';

    if (
      (opener1Id && opener2Id && opener1Id === opener2Id && !op1FinalName && !op2FinalName) ||
      (resolvedName1 &&
        resolvedName2 &&
        resolvedName1.trim().toLowerCase() === resolvedName2.trim().toLowerCase())
    ) {
      setErrorMsg('Opening Batsman 1 and 2 must be different players.');
      return;
    }
    if (!bowlFinalName && !bowlerId) {
      setErrorMsg('Select or type an Opening Bowler.');
      return;
    }

    setErrorMsg('');
    startSecondInnings({
      matchId: match.id,
      openingBatsman1Id: op1FinalName ? undefined : opener1Id,
      openingBatsman1Name: op1FinalName || undefined,
      openingBatsman2Id: op2FinalName ? undefined : opener2Id,
      openingBatsman2Name: op2FinalName || undefined,
      openingBowlerId: bowlFinalName ? undefined : bowlerId,
      openingBowlerName: bowlFinalName || undefined,
    });
    navigate(`/matches/${match.id}/live`);
  };

  return (
    <AppShell
      title="Second Innings Setup"
      backTo={`/matches/${match.id}/live`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* First Innings Score & Prominent Target */}
        <section className="rounded-2xl bg-[#131E33] border border-[#22C55E]/40 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#94A3B8]">
                FIRST INNINGS SCORE
              </p>
              <h1 className="mt-1 font-display text-4xl font-bold text-white tabular-nums">
                {firstState.battingTeamName}: {firstState.totalRuns}/
                {firstState.wickets}
              </h1>
              <p className="mt-1 text-sm text-[#CBD5E1] tabular-nums">
                {firstState.oversText} / {match.overs} overs · Extras{' '}
                {firstState.extras.total} · CRR {firstState.runRate}
              </p>
            </div>

            <div className="rounded-2xl bg-[#16A34A]/15 border border-[#22C55E] px-5 py-3 text-center shrink-0">
              <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80]">
                TARGET
              </p>
              <p className="font-display text-5xl font-bold text-white tabular-nums leading-none mt-1">
                {target}
              </p>
              <p className="mt-1 text-xs text-[#CBD5E1] tabular-nums">
                in {match.overs * 6} balls
              </p>
            </div>
          </div>

          <p className="mt-4 pt-3 border-t border-[#1E2E4A] text-xs text-[#94A3B8]">
            Teams switched automatically:{' '}
            <span className="font-semibold text-[#4ADE80]">
              {battingTeam.name}
            </span>{' '}
            now batting ·{' '}
            <span className="font-semibold text-[#FBBF24]">
              {bowlingTeam.name}
            </span>{' '}
            now bowling
          </p>
        </section>

        {/* Openers Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Batting Team Openers */}
          <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 space-y-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#4ADE80]">
                BATTING TEAM (2ND INNINGS)
              </p>
              <h2 className="text-lg font-bold text-white truncate">
                {battingTeam.name}
              </h2>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="s2-opener-1-name"
                className="block text-sm font-semibold text-[#E2E8F0]"
              >
                Opening Batsman 1 (On Strike *)
              </label>
              <input
                id="s2-opener-1-name"
                type="text"
                value={opener1Name}
                onChange={(e) => {
                  setOpener1Name(e.target.value);
                  if (e.target.value.trim()) setOpener1Id('');
                }}
                placeholder="Enter Opening Batsman 1 name"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
              />
              {battingTeam.players.length > 0 && (
                <select
                  aria-label="Pick Opening Batsman 1"
                  value={opener1Name.trim() ? '' : opener1Id}
                  onChange={(e) => {
                    setOpener1Id(e.target.value);
                    setOpener1Name('');
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                >
                  <option value="">Or select from team list...</option>
                  {battingTeam.players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="s2-opener-2-name"
                className="block text-sm font-semibold text-[#E2E8F0]"
              >
                Opening Batsman 2
              </label>
              <input
                id="s2-opener-2-name"
                type="text"
                value={opener2Name}
                onChange={(e) => {
                  setOpener2Name(e.target.value);
                  if (e.target.value.trim()) setOpener2Id('');
                }}
                placeholder="Enter Opening Batsman 2 name"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
              />
              {battingTeam.players.length > 0 && (
                <select
                  aria-label="Pick Opening Batsman 2"
                  value={opener2Name.trim() ? '' : opener2Id}
                  onChange={(e) => {
                    setOpener2Id(e.target.value);
                    setOpener2Name('');
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                >
                  <option value="">Or select from team list...</option>
                  {battingTeam.players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </section>

          {/* Bowling Team Opener */}
          <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 space-y-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#FBBF24]">
                BOWLING TEAM (2ND INNINGS)
              </p>
              <h2 className="text-lg font-bold text-white truncate">
                {bowlingTeam.name}
              </h2>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="s2-bowler-name"
                className="block text-sm font-semibold text-[#E2E8F0]"
              >
                Opening Bowler
              </label>
              <input
                id="s2-bowler-name"
                type="text"
                value={bowlerName}
                onChange={(e) => {
                  setBowlerName(e.target.value);
                  if (e.target.value.trim()) setBowlerId('');
                }}
                placeholder="Enter Opening Bowler name"
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
              />
              {bowlingTeam.players.length > 0 && (
                <select
                  aria-label="Pick Opening Bowler"
                  value={bowlerName.trim() ? '' : bowlerId}
                  onChange={(e) => {
                    setBowlerId(e.target.value);
                    setBowlerName('');
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                >
                  <option value="">Or select from team list...</option>
                  {bowlingTeam.players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </section>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-[#7F1D1D]/30 border border-[#DC2626]/60 px-4 py-3 text-sm font-medium text-[#FCA5A5]">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          onClick={handleStart}
          className="w-full min-h-[56px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-base font-bold inline-flex items-center justify-center gap-2 transition-colors"
        >
          <Play className="h-5 w-5" />
          <span>Start Second Innings</span>
        </button>
      </div>
    </AppShell>
  );
}
