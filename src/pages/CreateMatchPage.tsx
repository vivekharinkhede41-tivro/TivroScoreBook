import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Plus, Shuffle, Users, X } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { EmptyState } from '../components/common/EmptyState';
import { QuickAddPlayer } from '../components/common/QuickAddPlayer';
import { useScorebook } from '../context/ScorebookContext';
import { Player, TossDecision } from '../types/cricket';
import { generateId } from '../utils/scoringEngine';
import {
  TEAM_COLOR_PALETTE,
  getTeamColorOption,
  hexToRgba,
  pickDistinctTeamColor,
  pickMatchColorPair,
} from '../utils/teamColors';

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function CreateMatchPage() {
  const { tournamentId: routeTournamentId } = useParams<{ tournamentId?: string }>();
  const navigate = useNavigate();
  const { tournaments, savedTeams, profile, getNextMatchNumber, createMatch } =
    useScorebook();

  const [selectedTournamentId, setSelectedTournamentId] = useState(
    routeTournamentId || tournaments[0]?.id || ''
  );

  const activeTournament = useMemo(
    () => tournaments.find((t) => t.id === selectedTournamentId),
    [tournaments, selectedTournamentId]
  );

  const nextMatchNumber = selectedTournamentId
    ? getNextMatchNumber(selectedTournamentId)
    : 1;

  const [initialPair] = useState(() => pickMatchColorPair(nextMatchNumber - 1));
  const [teamAName, setTeamAName] = useState('');
  const [teamAColor, setTeamAColor] = useState<string>(initialPair[0]);
  const [teamAPlayers, setTeamAPlayers] = useState<Player[]>([]);
  const [teamBName, setTeamBName] = useState('');
  const [teamBColor, setTeamBColor] = useState<string>(initialPair[1]);
  const [teamBPlayers, setTeamBPlayers] = useState<Player[]>([]);

  const initialOvers = [4, 5, 6].includes(profile.defaultOvers)
    ? profile.defaultOvers
    : 6;
  const [oversPreset, setOversPreset] = useState<'4' | '5' | '6' | 'custom'>(
    String(initialOvers) as '4' | '5' | '6'
  );
  const [customOvers, setCustomOvers] = useState('8');
  const [dateTime, setDateTime] = useState(() => toLocalDateTimeInput(new Date()));
  const [tossWinner, setTossWinner] = useState<'teamA' | 'teamB'>('teamA');
  const [tossDecision, setTossDecision] = useState<TossDecision>('Batting');
  const [saveTeamsForReuse, setSaveTeamsForReuse] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  if (tournaments.length === 0) {
    return (
      <AppShell title="Create Match" backTo="/">
        <EmptyState
          title="Create a tournament first"
          description="Every match belongs to a tournament so scores and match numbers stay organized."
          action={
            <Link
              to="/tournaments/new"
              className="min-h-[48px] px-6 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              <span>Create Tournament</span>
            </Link>
          }
        />
      </AppShell>
    );
  }

  const resolvedOvers =
    oversPreset === 'custom' ? Number(customOvers) : Number(oversPreset);

  const selectTeamColor = (teamKey: 'teamA' | 'teamB', hex: string) => {
    if (teamKey === 'teamA') {
      setTeamAColor(hex);
      if (hex.toLowerCase() === teamBColor.toLowerCase()) {
        setTeamBColor(pickDistinctTeamColor(hex));
      }
    } else {
      setTeamBColor(hex);
      if (hex.toLowerCase() === teamAColor.toLowerCase()) {
        setTeamAColor(pickDistinctTeamColor(hex));
      }
    }
  };

  const handleTeamNameChange = (teamKey: 'teamA' | 'teamB', nextValue: string) => {
    const prevValue = teamKey === 'teamA' ? teamAName : teamBName;
    if (teamKey === 'teamA') {
      setTeamAName(nextValue);
      // Automatically assign a fresh distinct color when entering a new team name
      if (!prevValue.trim() && nextValue.trim()) {
        const autoHex = pickDistinctTeamColor(teamBColor, nextValue);
        setTeamAColor(autoHex);
      }
    } else {
      setTeamBName(nextValue);
      if (!prevValue.trim() && nextValue.trim()) {
        const autoHex = pickDistinctTeamColor(teamAColor, nextValue);
        setTeamBColor(autoHex);
      }
    }
  };

  const loadSavedTeam = (teamKey: 'teamA' | 'teamB', savedId: string) => {
    const team = savedTeams.find((t) => t.id === savedId);
    if (!team) return;
    const cloned = team.players.map((p) => ({
      id: generateId('plr'),
      name: p.name,
    }));
    if (teamKey === 'teamA') {
      setTeamAName(team.name);
      setTeamAPlayers(cloned);
      const nextColor =
        team.color && team.color.toLowerCase() !== teamBColor.toLowerCase()
          ? team.color
          : pickDistinctTeamColor(teamBColor, team.name);
      setTeamAColor(nextColor);
    } else {
      setTeamBName(team.name);
      setTeamBPlayers(cloned);
      const nextColor =
        team.color && team.color.toLowerCase() !== teamAColor.toLowerCase()
          ? team.color
          : pickDistinctTeamColor(teamAColor, team.name);
      setTeamBColor(nextColor);
    }
  };

  const addPlayer = (teamKey: 'teamA' | 'teamB', rawInput: string) => {
    // Allow pasting multiple comma-separated names quickly
    const parts = rawInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const newPlayers: Player[] = parts.map((name) => ({
      id: generateId('plr'),
      name,
    }));
    if (teamKey === 'teamA') {
      setTeamAPlayers((prev) => [...prev, ...newPlayers]);
    } else {
      setTeamBPlayers((prev) => [...prev, ...newPlayers]);
    }
  };

  const removePlayer = (teamKey: 'teamA' | 'teamB', playerId: string) => {
    if (teamKey === 'teamA') {
      setTeamAPlayers((prev) => prev.filter((p) => p.id !== playerId));
    } else {
      setTeamBPlayers((prev) => prev.filter((p) => p.id !== playerId));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTournamentId) {
      setErrorMsg('Please select a tournament.');
      return;
    }
    if (!teamAName.trim() || !teamBName.trim()) {
      setErrorMsg('Enter names for both Team A and Team B.');
      return;
    }
    if (teamAName.trim().toLowerCase() === teamBName.trim().toLowerCase()) {
      setErrorMsg('Team A and Team B must have different names.');
      return;
    }
    if (!Number.isFinite(resolvedOvers) || resolvedOvers < 1) {
      setErrorMsg('Overs must be a whole number of at least 1.');
      return;
    }

    setErrorMsg('');
    const created = createMatch({
      tournamentId: selectedTournamentId,
      teamA: { name: teamAName.trim(), color: teamAColor, players: teamAPlayers },
      teamB: { name: teamBName.trim(), color: teamBColor, players: teamBPlayers },
      overs: Math.floor(resolvedOvers),
      dateTime,
      tossWinner,
      tossDecision,
      saveTeamsForReuse,
    });
    navigate(`/matches/${created.id}/setup`);
  };

  return (
    <AppShell
      title="Create Match"
      backTo={activeTournament ? `/tournaments/${activeTournament.id}` : '/'}
      maxWidthClass="max-w-4xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Match Details Header */}
        <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#1E2E4A]">
            <div>
              <h1 className="text-xl font-bold text-white">New Match Setup</h1>
              <p className="text-xs text-[#94A3B8]">
                Teams and players stay independent for each match.
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-[#94A3B8]">Match Number</p>
              <p className="font-display text-2xl font-bold text-[#4ADE80] tabular-nums">
                #{nextMatchNumber}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="match-tournament"
                className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
              >
                Tournament
              </label>
              <select
                id="match-tournament"
                value={selectedTournamentId}
                onChange={(e) => setSelectedTournamentId(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
              >
                {tournaments.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.ballType})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="match-datetime"
                className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
              >
                Match Date & Time
              </label>
              <input
                id="match-datetime"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
              />
            </div>
          </div>

          {/* Overs Selector */}
          <div>
            <span className="block text-sm font-semibold text-[#E2E8F0] mb-2">
              Overs per Innings
            </span>
            <div className="grid grid-cols-4 gap-2">
              {(['4', '5', '6', 'custom'] as const).map((opt) => {
                const active = oversPreset === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setOversPreset(opt)}
                    className={`min-h-[48px] rounded-xl border text-sm font-bold transition-colors ${
                      active
                        ? 'bg-[#16A34A] border-[#22C55E] text-white'
                        : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1] hover:border-[#3A5076]'
                    }`}
                  >
                    {opt === 'custom' ? 'Custom' : `${opt} Ov`}
                  </button>
                );
              })}
            </div>
            {oversPreset === 'custom' && (
              <div className="mt-3 max-w-[180px]">
                <label
                  htmlFor="custom-overs"
                  className="block text-xs text-[#94A3B8] mb-1"
                >
                  Enter any number of overs
                </label>
                <input
                  id="custom-overs"
                  type="number"
                  min={1}
                  value={customOvers}
                  onChange={(e) => setCustomOvers(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-mono font-bold tabular-nums text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                />
              </div>
            )}
          </div>
        </section>

        {/* Team A & Team B Panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {(['teamA', 'teamB'] as const).map((key) => {
            const label = key === 'teamA' ? 'Team A' : 'Team B';
            const teamName = key === 'teamA' ? teamAName : teamBName;
            const teamColorHex = key === 'teamA' ? teamAColor : teamBColor;
            const otherColorHex = key === 'teamA' ? teamBColor : teamAColor;
            const teamColorObj = getTeamColorOption(teamColorHex);
            const players = key === 'teamA' ? teamAPlayers : teamBPlayers;

            return (
              <section
                key={key}
                className="rounded-2xl bg-[#131E33] border-2 p-5 space-y-4 transition-colors"
                style={{ borderColor: hexToRgba(teamColorObj.hex, 0.55) }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3.5 w-3.5 rounded-full shrink-0"
                      style={{ backgroundColor: teamColorObj.hex }}
                    />
                    <Users
                      className="h-4 w-4 shrink-0"
                      style={{ color: teamColorObj.textHex }}
                    />
                    <h2
                      className="font-display text-xl font-extrabold tracking-wide uppercase truncate"
                      style={{ color: teamColorObj.textHex }}
                    >
                      {teamName.trim() || label}
                    </h2>
                  </div>
                  <span className="text-xs text-[#94A3B8] tabular-nums shrink-0">
                    {players.length} players
                  </span>
                </div>

                {savedTeams.length > 0 && (
                  <div>
                    <label
                      htmlFor={`reuse-${key}`}
                      className="block text-xs text-[#94A3B8] mb-1"
                    >
                      Reuse Saved Team
                    </label>
                    <select
                      id={`reuse-${key}`}
                      defaultValue=""
                      onChange={(e) => {
                        if (e.target.value) loadSavedTeam(key, e.target.value);
                      }}
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white border-2 border-[#CBD5E1] text-xs font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                    >
                      <option value="">Select saved team...</option>
                      {savedTeams.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name} ({st.players.length} players)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label
                    htmlFor={`name-${key}`}
                    className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
                  >
                    {label} Name
                  </label>
                  <input
                    id={`name-${key}`}
                    type="text"
                    value={teamName}
                    onChange={(e) => handleTeamNameChange(key, e.target.value)}
                    placeholder={`Enter ${label} name`}
                    className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
                  />
                </div>

                {/* Team Color Picker */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-[#CBD5E1]">
                      Team Color:{' '}
                      <span style={{ color: teamColorObj.textHex }}>
                        {teamColorObj.name}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        selectTeamColor(
                          key,
                          pickDistinctTeamColor(otherColorHex)
                        )
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#94A3B8] hover:text-white transition-colors"
                    >
                      <Shuffle className="h-3 w-3" />
                      <span>Change</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {TEAM_COLOR_PALETTE.map((c) => {
                      const isSelected =
                        c.hex.toLowerCase() === teamColorHex.toLowerCase();
                      const isOtherTeam =
                        c.hex.toLowerCase() === otherColorHex.toLowerCase();
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => selectTeamColor(key, c.hex)}
                          title={
                            isOtherTeam
                              ? `${c.name} (swap with other team)`
                              : c.name
                          }
                          aria-label={`${label} color ${c.name}`}
                          className={`h-9 rounded-lg flex items-center justify-center transition-transform active:scale-95 ${
                            isSelected
                              ? 'ring-2 ring-white ring-offset-2 ring-offset-[#131E33] scale-105'
                              : isOtherTeam
                                ? 'opacity-45 hover:opacity-80'
                                : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        >
                          {isSelected && (
                            <Check className="h-4 w-4 text-white drop-shadow" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-[#94A3B8] mb-1.5">
                    {teamName.trim()
                      ? `${teamName.trim()} player names (Optional — you can also add players during the match)`
                      : `${label} player names (Optional — you can also add players during the match)`}
                  </p>
                  <QuickAddPlayer
                    placeholder={
                      teamName.trim()
                        ? `${teamName.trim()} player name (optional)`
                        : `${label} player name (optional)`
                    }
                    onAdd={(val) => addPlayer(key, val)}
                  />
                </div>

                {players.length > 0 && (
                  <ul className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {players.map((p, idx) => (
                      <li
                        key={p.id}
                        className="min-h-[40px] px-3 rounded-lg bg-[#0B1220] border border-[#1E2E4A] flex items-center justify-between gap-2 text-sm"
                      >
                        <span className="truncate text-[#E2E8F0]">
                          <span className="text-[#64748B] font-mono tabular-nums mr-2 text-xs">
                            {idx + 1}.
                          </span>
                          {p.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removePlayer(key, p.id)}
                          className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-md text-[#94A3B8] hover:text-[#F87171] hover:bg-[#1B2A44] transition-colors"
                          aria-label={`Remove ${p.name}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>

        {/* Toss Section */}
        <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 space-y-4">
          <h2 className="text-base font-bold text-white">Toss Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="block text-sm font-semibold text-[#E2E8F0] mb-2">
                Toss Winner
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(['teamA', 'teamB'] as const).map((key) => {
                  const selected = tossWinner === key;
                  const display =
                    (key === 'teamA' ? teamAName.trim() : teamBName.trim()) ||
                    (key === 'teamA' ? 'Team A' : 'Team B');
                  const cObj = getTeamColorOption(
                    key === 'teamA' ? teamAColor : teamBColor
                  );
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setTossWinner(key)}
                      className="min-h-[48px] px-3 rounded-xl border-2 font-display text-lg font-bold tracking-wide uppercase truncate transition-colors"
                      style={
                        selected
                          ? {
                              backgroundColor: hexToRgba(cObj.hex, 0.25),
                              borderColor: cObj.hex,
                              color: '#FFFFFF',
                            }
                          : {
                              backgroundColor: '#0B1220',
                              borderColor: '#263859',
                              color: '#CBD5E1',
                            }
                      }
                    >
                      {display}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#E2E8F0] mb-2">
                Toss Decision
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(['Batting', 'Bowling'] as TossDecision[]).map((dec) => {
                  const selected = tossDecision === dec;
                  return (
                    <button
                      key={dec}
                      type="button"
                      onClick={() => setTossDecision(dec)}
                      className={`min-h-[48px] px-3 rounded-xl border text-sm font-bold transition-colors ${
                        selected
                          ? 'bg-[#16A34A] border-[#22C55E] text-white'
                          : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1] hover:border-[#3A5076]'
                      }`}
                    >
                      {dec}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <label className="flex items-center gap-2.5 pt-2 text-sm text-[#CBD5E1] cursor-pointer">
            <input
              type="checkbox"
              checked={saveTeamsForReuse}
              onChange={(e) => setSaveTeamsForReuse(e.target.checked)}
              className="h-4 w-4 accent-[#16A34A] rounded"
            />
            <span>Save teams & players to library for future matches</span>
          </label>
        </section>

        {errorMsg && (
          <div className="rounded-xl bg-[#7F1D1D]/30 border border-[#DC2626]/60 px-4 py-3 text-sm font-medium text-[#FCA5A5]">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          className="w-full min-h-[54px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-base font-bold transition-colors"
        >
          Save Match & Continue to Setup
        </button>
      </form>
    </AppShell>
  );
}
