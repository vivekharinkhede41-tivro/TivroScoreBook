import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface ChangeOversModalProps {
  open: boolean;
  currentOvers: number;
  completedOvers: number;
  onClose: () => void;
  onSave: (newOvers: number) => void;
}

export function ChangeOversModal({
  open,
  currentOvers,
  completedOvers,
  onClose,
  onSave,
}: ChangeOversModalProps) {
  const [oversValue, setOversValue] = useState(String(currentOvers));
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setOversValue(String(currentOvers));
      setError('');
    }
  }, [open, currentOvers]);

  if (!open) return null;

  const minAllowed = Math.max(1, completedOvers);

  const handleSave = (val: number) => {
    const clean = Math.floor(val);
    if (!Number.isFinite(clean) || clean < minAllowed) {
      setError(`Overs must be at least ${minAllowed}.`);
      return;
    }
    onSave(clean);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#131E33] border border-[#263859] p-5 pb-7 sm:pb-5 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-white">Change Match Overs</h3>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Adjust overs anytime during a live match (e.g., 5 overs reduced to 4 overs).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-[#1B2A44]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[4, 5, 6, 8].map((ov) => {
            const disabled = ov < minAllowed;
            const active = Number(oversValue) === ov;
            return (
              <button
                key={ov}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setOversValue(String(ov));
                  setError('');
                }}
                className={`min-h-[48px] rounded-xl border text-sm font-bold tabular-nums transition-colors ${
                  active
                    ? 'bg-[#16A34A] border-[#22C55E] text-white'
                    : disabled
                      ? 'bg-[#0B1220]/40 border-[#1E2E4A] text-[#475569] cursor-not-allowed'
                      : 'bg-[#0B1220] border-[#263859] text-[#E2E8F0] hover:border-[#3A5076]'
                }`}
              >
                {ov} Ov
              </button>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="live-custom-overs"
            className="block text-xs font-semibold text-[#CBD5E1] mb-1.5"
          >
            Or enter any number of overs (min {minAllowed})
          </label>
          <input
            id="live-custom-overs"
            type="number"
            min={minAllowed}
            value={oversValue}
            onChange={(e) => {
              setOversValue(e.target.value);
              setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSave(Number(oversValue));
              }
            }}
            className="w-full min-h-[48px] px-4 rounded-xl bg-white border-2 border-[#CBD5E1] text-base font-mono font-bold tabular-nums text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
          />
          {error && (
            <p className="mt-1.5 text-xs font-medium text-[#F87171]">{error}</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-sm font-semibold text-[#E2E8F0]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSave(Number(oversValue))}
            className="min-h-[48px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-sm font-bold text-white"
          >
            Update Overs
          </button>
        </div>
      </div>
    </div>
  );
}
