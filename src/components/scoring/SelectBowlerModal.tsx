import { useEffect, useState } from 'react';
import { ComputedInnings, Player } from '../../types/cricket';
import { formatOvers } from '../../utils/scoringEngine';

interface SelectBowlerModalProps {
  open: boolean;
  isEndOfOver: boolean;
  bowlingTeamName: string;
  bowlingPlayers: Player[];
  state: ComputedInnings;
  onSelect: (bowlerId?: string, newBowlerName?: string) => void;
  onClose?: () => void;
}

export function SelectBowlerModal({
  open,
  isEndOfOver,
  bowlingTeamName,
  bowlingPlayers,
  state,
  onSelect,
  onClose,
}: SelectBowlerModalProps) {
  const [selectedId, setSelectedId] = useState('');
  const [newBowlerName, setNewBowlerName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setSelectedId('');
      setNewBowlerName('');
      setErrorMsg('');
    }
  }, [open]);

  if (!open) return null;

  // ALWAYS block the bowler who just completed the previous over (never allow consecutive overs!)
  const blockedBowlerId = isEndOfOver ? state.lastCompletedBowlerId : null;
  const blockedBowler = blockedBowlerId
    ? bowlingPlayers.find((p) => p.id === blockedBowlerId)
    : null;

  const handleConfirm = () => {
    const typed = newBowlerName.trim();

    if (typed) {
      if (
        blockedBowler &&
        blockedBowler.name.trim().toLowerCase() === typed.toLowerCase()
      ) {
        setErrorMsg(
          `${blockedBowler.name} just completed the previous over. Enter a different bowler.`
        );
        return;
      }
      setErrorMsg('');
      onSelect(undefined, typed);
      return;
    }

    if (!selectedId) {
      setErrorMsg('Type a new bowler name or pick a different bowler below.');
      return;
    }

    if (blockedBowlerId && selectedId === blockedBowlerId) {
      setErrorMsg('Same bowler cannot bowl two overs in a row.');
      return;
    }

    setErrorMsg('');
    onSelect(selectedId, undefined);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#131E33] border border-[#263859] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2E4A]">
          <p className="text-[11px] font-bold tracking-[0.14em] text-[#FBBF24]">
            {isEndOfOver
              ? `OVER ${state.currentOverIndex} COMPLETE · 6/6 LEGAL BALLS`
              : 'CHANGE BOWLER'}
          </p>
          <h3 className="mt-0.5 text-lg font-bold text-white">
            Select New Bowler · {bowlingTeamName}
          </h3>
          {isEndOfOver && (
            <p className="mt-1 text-xs text-[#CBD5E1]">
              Score: {state.totalRuns}/{state.wickets} ({state.oversText} ov).
              {blockedBowler
                ? ` ${blockedBowler.name} cannot bowl consecutive overs.`
                : ' Strike has been rotated automatically.'}
            </p>
          )}
        </div>

        <div className="p-4 overflow-y-auto space-y-4">
          {/* Prominent Light-Yellow New Bowler Input */}
          <div>
            <label
              htmlFor="new-bowler-name"
              className="block text-xs font-semibold text-[#FDE68A] mb-1.5"
            >
              Enter New Bowler Name
            </label>
            <input
              id="new-bowler-name"
              type="text"
              value={newBowlerName}
              onChange={(e) => {
                setNewBowlerName(e.target.value);
                if (e.target.value.trim()) setSelectedId('');
                if (errorMsg) setErrorMsg('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirm();
                }
              }}
              placeholder="Enter new bowler name"
              autoFocus
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          {/* Existing Squad List */}
          {bowlingPlayers.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#94A3B8]">
                Or pick from {bowlingTeamName}:
              </p>
              {bowlingPlayers.map((player) => {
                const bStat = state.bowlingStats.find(
                  (b) => b.playerId === player.id
                );
                const blocked = blockedBowlerId === player.id;
                const active = !newBowlerName.trim() && selectedId === player.id;
                return (
                  <button
                    key={player.id}
                    type="button"
                    disabled={blocked}
                    onClick={() => {
                      setSelectedId(player.id);
                      setNewBowlerName('');
                      setErrorMsg('');
                    }}
                    className={`w-full min-h-[50px] px-4 rounded-xl border flex items-center justify-between gap-2 text-left transition-colors ${
                      active
                        ? 'bg-[#16A34A]/20 border-[#22C55E] text-white'
                        : blocked
                          ? 'bg-[#0B1220]/50 border-[#1E2E4A] text-[#64748B] cursor-not-allowed'
                          : 'bg-[#0B1220] border-[#263859] text-[#E2E8F0] hover:border-[#3A5076]'
                    }`}
                  >
                    <span className="font-semibold truncate">
                      {player.name}
                      {blocked && (
                        <span className="ml-2 text-[11px] font-normal text-[#F87171]">
                          (Bowled last over)
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-xs text-[#94A3B8] tabular-nums shrink-0">
                      {bStat
                        ? `${formatOvers(bStat.legalBalls)}-${bStat.maidens}-${bStat.runsConceded}-${bStat.wickets}`
                        : '0.0-0-0-0'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-semibold text-[#F87171]">{errorMsg}</p>
          )}
        </div>

        <div className="p-4 border-t border-[#1E2E4A] bg-[#0F182A] flex items-center gap-3">
          {!isEndOfOver && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[48px] rounded-xl bg-[#1B2A44] text-sm font-semibold text-[#E2E8F0]"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            disabled={!newBowlerName.trim() && !selectedId}
            onClick={handleConfirm}
            className="flex-1 min-h-[48px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:bg-[#1B2A44] disabled:text-[#64748B] text-sm font-bold text-white"
          >
            Start Next Over
          </button>
        </div>
      </div>
    </div>
  );
}
