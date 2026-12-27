import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, MapPin, Trophy } from 'lucide-react';
import { AppShell } from '../components/common/AppShell';
import { useScorebook } from '../context/ScorebookContext';
import { BallType } from '../types/cricket';

export function CreateTournamentPage() {
  const navigate = useNavigate();
  const { createTournament } = useScorebook();

  const today = new Date().toISOString().split('T')[0];
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [date, setDate] = useState(today);
  const [ballType, setBallType] = useState<BallType>('Tennis Ball');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!name.trim()) nextErrors.name = 'Enter a tournament name.';
    if (!location.trim()) nextErrors.location = 'Enter the village or ground location.';
    if (!date) nextErrors.date = 'Select a tournament date.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const created = createTournament({
      name,
      location,
      date,
      ballType,
    });
    navigate(`/tournaments/${created.id}`);
  };

  return (
    <AppShell
      title="Create Tournament"
      backTo="/"
      maxWidthClass="max-w-2xl"
    >
      <div className="rounded-2xl bg-[#131E33] border border-[#1E2E4A] p-5 sm:p-7">
        <div className="flex items-center gap-3 pb-5 border-b border-[#1E2E4A]">
          <div className="h-11 w-11 rounded-xl bg-[#16A34A]/15 border border-[#22C55E]/30 flex items-center justify-center shrink-0">
            <Trophy className="h-5 w-5 text-[#4ADE80]" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">New Tournament</h1>
            <p className="text-xs text-[#94A3B8]">
              Add unlimited matches inside any tournament after saving.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5" noValidate>
          <div>
            <label
              htmlFor="trn-name"
              className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
            >
              Tournament Name
            </label>
            <input
              id="trn-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: '' }));
              }}
              placeholder="Enter tournament name"
              className="w-full min-h-[48px] px-4 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
            {errors.name && (
              <p className="mt-1.5 text-xs font-medium text-[#F87171]">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="trn-location"
              className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
            >
              Tournament Location
            </label>
            <div className="relative">
              <MapPin className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="trn-location"
                type="text"
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  if (errors.location) setErrors((p) => ({ ...p, location: '' }));
                }}
                placeholder="Enter ground or village location"
                className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
              />
            </div>
            {errors.location && (
              <p className="mt-1.5 text-xs font-medium text-[#F87171]">
                {errors.location}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="trn-date"
              className="block text-sm font-semibold text-[#E2E8F0] mb-1.5"
            >
              Tournament Date
            </label>
            <div className="relative">
              <Calendar className="h-4 w-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="trn-date"
                type="date"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  if (errors.date) setErrors((p) => ({ ...p, date: '' }));
                }}
                className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
              />
            </div>
            {errors.date && (
              <p className="mt-1.5 text-xs font-medium text-[#F87171]">
                {errors.date}
              </p>
            )}
          </div>

          <div>
            <span className="block text-sm font-semibold text-[#E2E8F0] mb-2">
              Ball Type
            </span>
            <div className="grid grid-cols-2 gap-3">
              {(['Tennis Ball', 'Leather Ball'] as BallType[]).map((type) => {
                const selected = ballType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setBallType(type)}
                    className={`min-h-[52px] px-4 rounded-xl border text-sm font-bold transition-colors ${
                      selected
                        ? 'bg-[#16A34A] border-[#22C55E] text-white'
                        : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1] hover:border-[#3A5076]'
                    }`}
                  >
                    {type}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[52px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-base font-bold transition-colors mt-2"
          >
            Save Tournament
          </button>
        </form>
      </div>
    </AppShell>
  );
}
