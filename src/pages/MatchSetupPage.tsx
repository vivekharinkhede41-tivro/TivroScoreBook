import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Play } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { EmptyState } from '../components/common/EmptyState';
import { useScorebook } from '../context/ScorebookContext';

export function MatchSetupPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const navigate = useNavigate();
  const { matches, startFirstInnings } = useScorebook();

  const match = matches.find((m) => m.id === matchId);

  const defaultBattingKey: 'teamA' | 'teamB' = match
    ? match.tossDecision === 'Batting'
      ? match.tossWinner
      : match.tossWinner === 'teamA'
        ? 'teamB'
        : 'teamA'
    : 'teamA';

  const [battingTeamKey, setBattingTeamKey] =
    useState<'teamA' | 'teamB'>(defaultBattingKey);
  const bowlingTeamKey: 'teamA' | 'teamB' =
    battingTeamKey === 'teamA' ? 'teamB' : 'teamA';

  const [opener1Id, setOpener1Id] = useState('');
  const [opener1Name, setOpener1Name] = useState('');
  const [opener2Id, setOpener2Id] = useState('');
  const [opener2Name, setOpener2Name] = useState('');
  const [bowlerId, setBowlerId] = useState('');
  const [bowlerName, setBowlerName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!match) return;
    setOpener1Id('');
    setOpener1Name('');
    setOpener2Id('');
    setOpener2Name('');
    setBowlerId('');
    setBowlerName('');
    setErrorMsg('');
  }, [battingTeamKey, bowlingTeamKey, match?.id]);

  if (!match) {
    return (
      <AppShell title="Match Setup" backTo="/">
        <EmptyState
          title="Match not found"
          description="Return to the dashboard to open or create a match."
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

  const battingTeam = match[battingTeamKey];
  const bowlingTeam = match[bowlingTeamKey];
  const tossWinnerName = match[match.tossWinner].name;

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
    startFirstInnings({
      matchId: match.id,
      battingTeamKey,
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
      title="First Innings Setup"
      backTo={`/tournaments/${match.tournamentId}`}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-5">
        {/* Match Banner */}
        <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5">
          <p className="text-xs text-[#94A3B8] tabular-nums">
            Match #{match.matchNumber} · {match.overs} overs · 10 wickets per innings
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white tracking-wide">
            {match.teamA.name} vs {match.teamB.name}
          </h1>
          <p className="mt-1 text-sm text-[#4ADE80]">
            Toss: {tossWinnerName} won the toss and chose {match.tossDecision}
          </p>
        </section>

        {/* Choose Batting First */}
        <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 space-y-3">
          <h2 className="text-base font-bold text-white">
            Select Team Batting First
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(['teamA', 'teamB'] as const).map((key) => {
              const selected = battingTeamKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setBattingTeamKey(key)}
                  className={`min-h-[56px] px-4 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'bg-[#16A34A] border-[#22C55E] text-white'
                      : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1] hover:border-[#3A5076]'
                  }`}
                >
                  <p className="text-xs opacity-80">
                    {selected ? 'Batting Team' : 'Click to Bat First'}
                  </p>
                  <p className="text-base font-bold truncate">
                    {match[key].name}
                  </p>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[#94A3B8]">
            Bowling Team (automatic):{' '}
            <span className="font-semibold text-white">{bowlingTeam.name}</span>
          </p>
        </section>

        {/* Openers Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Batting Team Openers */}
          <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 space-y-4">
            <div>
              <p className="text-xs font-bold tracking-wider text-[#4ADE80]">
                BATTING TEAM
              </p>
              <h2 className="text-lg font-bold text-white truncate">
                {battingTeam.name}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Enter player names directly. Add next batters when wickets fall.
              </p>
            </div>

            {/* Opener 1 */}
            <div className="space-y-2">
              <label
                htmlFor="opener-1-name"
                className="block text-sm font-semibold text-[#E2E8F0]"
              >
                Opening Batsman 1 (On Strike *)
              </label>
              <input
                id="opener-1-name"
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

            {/* Opener 2 */}
            <div className="space-y-2">
              <label
                htmlFor="opener-2-name"
                className="block text-sm font-semibold text-[#E2E8F0]"
              >
                Opening Batsman 2
              </label>
              <input
                id="opener-2-name"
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
                BOWLING TEAM
              </p>
              <h2 className="text-lg font-bold text-white truncate">
                {bowlingTeam.name}
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Just enter the opening bowler to start scoring immediately.
              </p>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="opening-bowler-name"
                className="block text-sm font-semibold text-[#E2E8F0]"
              >
                Opening Bowler
              </label>
              <input
                id="opening-bowler-name"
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
          <span>Start First Innings</span>
        </button>
      </div>
    </AppShell>
  );
}
