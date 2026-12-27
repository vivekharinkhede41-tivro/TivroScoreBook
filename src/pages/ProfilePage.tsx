import React, { useState } from 'react';
import { Check, Trash2, Users } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { QuickAddPlayer } from '../components/common/QuickAddPlayer';
import { StorageSettingsCard } from '../components/storage/StorageSettingsCard';
import { AboutFeedbackCard } from '../components/profile/AboutFeedbackCard';
import { useScorebook } from '../context/ScorebookContext';
import { generateId } from '../utils/scoringEngine';

export function ProfilePage() {
  const {
    profile,
    savedTeams,
    storageMode,
    updateProfile,
    upsertSavedTeam,
    deleteSavedTeam,
  } = useScorebook();

  const [name, setName] = useState(profile.name);
  const [homeGround, setHomeGround] = useState(profile.homeGround);
  const [defaultOvers, setDefaultOvers] = useState(String(profile.defaultOvers));
  const [savedNotice, setSavedNotice] = useState(false);

  const [newTeamName, setNewTeamName] = useState('');

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const overs = Math.max(1, Math.floor(Number(defaultOvers) || 6));
    updateProfile({
      name: name.trim() || 'Match Scorer',
      homeGround: homeGround.trim() || 'Village Cricket Ground',
      defaultOvers: overs,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleCreateTeam = () => {
    if (!newTeamName.trim()) return;
    upsertSavedTeam({ name: newTeamName.trim(), players: [] });
    setNewTeamName('');
  };

  return (
    <AppShell title="Profile & Storage" backTo="/" maxWidthClass="max-w-4xl">
      <div className="space-y-6">
        {/* Scorer Profile */}
        <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-6">
          <h1 className="text-lg font-bold text-white">Scorer Profile</h1>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            {storageMode === 'drive'
              ? 'Synced permanently to your Google Drive folder.'
              : 'Saved locally on this phone.'}
          </p>

          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
                >
                  Scorer Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-ground"
                  className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
                >
                  Home Ground
                </label>
                <input
                  id="profile-ground"
                  type="text"
                  value={homeGround}
                  onChange={(e) => setHomeGround(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-overs"
                  className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
                >
                  Default Overs
                </label>
                <input
                  id="profile-overs"
                  type="number"
                  min={1}
                  value={defaultOvers}
                  onChange={(e) => setDefaultOvers(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-mono font-bold tabular-nums text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="min-h-[46px] px-5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-sm font-bold inline-flex items-center gap-2 transition-colors"
            >
              {savedNotice ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Saved</span>
                </>
              ) : (
                <span>Save Profile</span>
              )}
            </button>
          </form>
        </section>

        {/* Saved Teams Library */}
        <section className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#4ADE80]" />
            <h2 className="text-lg font-bold text-white">
              Saved Teams & Players
            </h2>
          </div>
          <p className="text-xs text-[#94A3B8]">
            Reuse these teams quickly when creating new matches. Each match
            keeps its own copy so past scorecards never change.
          </p>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="New team name"
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleCreateTeam}
              disabled={!newTeamName.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:bg-[#1B2A44] disabled:text-[#64748B] text-white text-sm font-bold whitespace-nowrap"
            >
              Add Team
            </button>
          </div>

          {savedTeams.length === 0 ? (
            <p className="text-sm text-[#64748B] py-3">
              No saved teams yet. Teams created inside matches are also saved
              here automatically.
            </p>
          ) : (
            <div className="space-y-3">
              {savedTeams.map((team) => (
                <div
                  key={team.id}
                  className="rounded-xl bg-[#0B1220] border border-[#1E2E4A] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-white">
                        {team.name}
                      </h3>
                      <p className="text-xs text-[#94A3B8] tabular-nums">
                        {team.players.length} players
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteSavedTeam(team.id)}
                      className="min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-[#F87171] hover:bg-[#1B2A44]"
                      aria-label={`Delete ${team.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {team.players.length > 0 && (
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">
                      {team.players.map((p) => p.name).join(', ')}
                    </p>
                  )}

                  <QuickAddPlayer
                    placeholder="Add player to this team"
                    onAdd={(playerName) => {
                      upsertSavedTeam({
                        ...team,
                        players: [
                          ...team.players,
                          { id: generateId('plr'), name: playerName },
                        ],
                      });
                    }}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Storage & Saved Records Manager */}
        <StorageSettingsCard />

        {/* About & Feedback / Help */}
        <AboutFeedbackCard />
      </div>
    </AppShell>
  );
}
