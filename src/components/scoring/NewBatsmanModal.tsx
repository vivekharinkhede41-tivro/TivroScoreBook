import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ComputedInnings } from '../../types/cricket';

interface NewBatsmanModalProps {
  open: boolean;
  state: ComputedInnings;
  onClose: () => void;
  onConfirm: (batsmanId?: string, newBatsmanName?: string) => void;
}

export function NewBatsmanModal({
  open,
  state,
  onClose,
  onConfirm,
}: NewBatsmanModalProps) {
  const [newName, setNewName] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setNewName('');
      setSelectedId('');
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const handleSave = () => {
    const typed = newName.trim();
    if (!typed && !selectedId) {
      setError('Enter the new batsman name or pick from the squad.');
      return;
    }
    setError('');
    onConfirm(typed ? undefined : selectedId, typed || undefined);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-[#131E33] border border-[#263859] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2E4A] flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-[#4ADE80]">
              {state.battingTeamName.toUpperCase()}
            </p>
            <h3 className="mt-0.5 text-lg font-bold text-white">
              Add New Batsman
            </h3>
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

        <div className="p-5 space-y-4">
          <div>
            <label
              htmlFor="delayed-new-batsman"
              className="block text-xs font-semibold text-[#E2E8F0] mb-1.5"
            >
              New Batsman Name
            </label>
            <input
              id="delayed-new-batsman"
              type="text"
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                if (e.target.value.trim()) setSelectedId('');
                if (error) setError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSave();
                }
              }}
              placeholder="Enter new batsman name"
              autoFocus
              className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
            />
          </div>

          {state.availableNextBatsmen.length > 0 && (
            <div>
              <label
                htmlFor="delayed-batsman-select"
                className="block text-xs text-[#94A3B8] mb-1.5"
              >
                Or pick from squad list:
              </label>
              <select
                id="delayed-batsman-select"
                value={selectedId}
                onChange={(e) => {
                  setSelectedId(e.target.value);
                  if (e.target.value) setNewName('');
                  if (error) setError('');
                }}
                className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
              >
                <option value="">Or select from team list...</option>
                {state.availableNextBatsmen.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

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
            Later
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[48px] rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-sm font-bold text-white"
          >
            Add Batsman
          </button>
        </div>
      </div>
    </div>
  );
}
