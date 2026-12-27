import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface RenamePlayerModalProps {
  open: boolean;
  roleLabel: string; // e.g., "Batsman" or "Bowler"
  currentName: string;
  onClose: () => void;
  onSave: (newName: string) => void;
}

export function RenamePlayerModal({
  open,
  roleLabel,
  currentName,
  onClose,
  onSave,
}: RenamePlayerModalProps) {
  const [name, setName] = useState(currentName);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(currentName);
      setError('');
    }
  }, [open, currentName]);

  if (!open) return null;

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a player name.');
      return;
    }
    onSave(trimmed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#131E33] border border-[#263859] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2E4A] flex items-center justify-between gap-2">
          <h3 className="text-lg font-bold text-white">
            Edit {roleLabel} Name
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-[#1B2A44]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <label
            htmlFor="rename-player-input"
            className="block text-xs font-semibold text-[#CBD5E1]"
          >
            Correct spelling or enter new name
          </label>
          <input
            id="rename-player-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSave();
              }
            }}
            placeholder={`Enter ${roleLabel.toLowerCase()} name`}
            autoFocus
            className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
          />
          {error && (
            <p className="text-xs font-semibold text-[#F87171]">{error}</p>
          )}
        </div>

        <div className="p-4 border-t border-[#1E2E4A] bg-[#0F182A] grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-xl bg-[#1B2A44] hover:bg-[#263859] text-sm font-semibold text-[#E2E8F0]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[48px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-sm font-bold text-white"
          >
            Save Name
          </button>
        </div>
      </div>
    </div>
  );
}
