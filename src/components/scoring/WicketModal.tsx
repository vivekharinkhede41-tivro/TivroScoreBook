import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ComputedInnings, WicketType } from '../../types/cricket';
import { WICKET_TYPE_LABELS } from '../../utils/scoringEngine';

interface WicketModalProps {
  open: boolean;
  state: ComputedInnings;
  onClose: () => void;
  onConfirm: (payload: {
    type: WicketType;
    dismissedPlayerId: string;
    newBatsmanId?: string;
    newBatsmanName?: string;
    runs: number;
    onWideOrNoBall: 'none' | 'wide' | 'noBall';
    fielderName?: string;
  }) => void;
}

const WICKET_TYPES: WicketType[] = [
  'bowled',
  'caught',
  'lbw',
  'runOut',
  'stumped',
  'hitWicket',
];

export function WicketModal({
  open,
  state,
  onClose,
  onConfirm,
}: WicketModalProps) {
  const [type, setType] = useState<WicketType>('bowled');
  const [dismissedId, setDismissedId] = useState(state.strikerId);
  const [selectedExistingId, setSelectedExistingId] = useState('');
  const [newBatsmanName, setNewBatsmanName] = useState('');
  const [runsCompleted, setRunsCompleted] = useState(0);
  const [illegal, setIllegal] = useState<'none' | 'wide' | 'noBall'>('none');
  const [fielderName, setFielderName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const willBeAllOut = state.wickets + 1 >= state.maxWickets;

  useEffect(() => {
    if (open) {
      setType('bowled');
      setDismissedId(state.strikerId);
      setSelectedExistingId('');
      setNewBatsmanName('');
      setRunsCompleted(0);
      setIllegal('none');
      setFielderName('');
      setErrorMsg('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const striker = state.battingStats.find((b) => b.playerId === state.strikerId);
  const nonStriker = state.battingStats.find(
    (b) => b.playerId === state.nonStrikerId
  );
  const currentBatters = [striker, nonStriker].filter(Boolean) as NonNullable<
    typeof striker
  >[];

  const needsFielder =
    type === 'caught' || type === 'runOut' || type === 'stumped';

  const handleConfirm = () => {
    if (!dismissedId) {
      setErrorMsg('Select the dismissed batsman.');
      return;
    }

    const typedName = newBatsmanName.trim();

    setErrorMsg('');
    onConfirm({
      type,
      dismissedPlayerId: dismissedId,
      newBatsmanId:
        willBeAllOut || typedName ? undefined : selectedExistingId || undefined,
      newBatsmanName: willBeAllOut ? undefined : typedName || undefined,
      runs: runsCompleted,
      onWideOrNoBall: illegal,
      fielderName: fielderName.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#131E33] border border-[#263859] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1E2E4A] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white">Record Wicket</h3>
            <p className="text-xs text-[#94A3B8] tabular-nums">
              {willBeAllOut
                ? '10th wicket (All Out)'
                : `Wicket #${state.wickets + 1} of 10 · Select type & new batsman`}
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

        <div className="p-5 overflow-y-auto space-y-4">
          {/* Wicket Type */}
          <div>
            <span className="block text-xs font-semibold text-[#CBD5E1] mb-2">
              Wicket Type
            </span>
            <div className="grid grid-cols-3 gap-2">
              {WICKET_TYPES.map((wt) => (
                <button
                  key={wt}
                  type="button"
                  onClick={() => {
                    setType(wt);
                    if (wt !== 'runOut') {
                      setDismissedId(state.strikerId);
                      setRunsCompleted(0);
                    }
                  }}
                  className={`min-h-[44px] px-2 rounded-xl border text-xs font-bold transition-colors ${
                    type === wt
                      ? 'bg-[#DC2626] border-[#F87171] text-white'
                      : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1]'
                  }`}
                >
                  {WICKET_TYPE_LABELS[wt]}
                </button>
              ))}
            </div>
          </div>

          {/* Dismissed Batsman */}
          <div>
            <span className="block text-xs font-semibold text-[#CBD5E1] mb-2">
              Dismissed Batsman
            </span>
            <div className="grid grid-cols-2 gap-2">
              {currentBatters.map((b) => (
                <button
                  key={b.playerId}
                  type="button"
                  onClick={() => setDismissedId(b.playerId)}
                  className={`min-h-[44px] px-3 rounded-xl border text-sm font-semibold truncate transition-colors ${
                    dismissedId === b.playerId
                      ? 'bg-[#DC2626]/25 border-[#F87171] text-white'
                      : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1]'
                  }`}
                >
                  {b.playerName}
                  {b.playerId === state.strikerId ? ' *' : ''}
                </button>
              ))}
            </div>
          </div>

          {/* Optional Fielder Name */}
          {needsFielder && (
            <div>
              <label
                htmlFor="fielder-name"
                className="block text-xs font-semibold text-[#CBD5E1] mb-1.5"
              >
                Fielder / Keeper Name (Optional)
              </label>
              <input
                id="fielder-name"
                type="text"
                value={fielderName}
                onChange={(e) => setFielderName(e.target.value)}
                placeholder="Enter fielder name (optional)"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
              />
            </div>
          )}

          {/* Runs completed (for Run Out) */}
          {type === 'runOut' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Runs Completed
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRunsCompleted(r)}
                      className={`min-h-[42px] rounded-lg border text-sm font-bold tabular-nums ${
                        runsCompleted === r
                          ? 'bg-[#16A34A] border-[#22C55E] text-white'
                          : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#CBD5E1] mb-1.5">
                  Ball Type
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'none', label: 'Legal' },
                      { id: 'wide', label: 'Wide' },
                      { id: 'noBall', label: 'No Ball' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIllegal(opt.id)}
                      className={`min-h-[42px] rounded-lg border text-xs font-bold ${
                        illegal === opt.id
                          ? 'bg-[#D97706] border-[#FBBF24] text-white'
                          : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* New Batsman (type directly OR choose existing) */}
          {!willBeAllOut && (
            <div className="space-y-3 pt-2 border-t border-[#1E2E4A]">
              <div>
                <label
                  htmlFor="new-batsman-name"
                  className="block text-xs font-semibold text-[#4ADE80] mb-1.5"
                >
                  New Batsman Name (Optional now — you can add right after wicket)
                </label>
                <input
                  id="new-batsman-name"
                  type="text"
                  value={newBatsmanName}
                  onChange={(e) => {
                    setNewBatsmanName(e.target.value);
                    if (e.target.value.trim()) setSelectedExistingId('');
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Enter new batsman name (optional)"
                  className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-semibold text-[#0F172A] placeholder:text-[#64748B] focus:border-[#22C55E] focus:outline-none"
                />
              </div>

              {state.availableNextBatsmen.length > 0 && (
                <div>
                  <label
                    htmlFor="next-batsman-select"
                    className="block text-xs text-[#94A3B8] mb-1.5"
                  >
                    Or pick from squad list:
                  </label>
                  <select
                    id="next-batsman-select"
                    value={selectedExistingId}
                    onChange={(e) => {
                      setSelectedExistingId(e.target.value);
                      if (e.target.value) setNewBatsmanName('');
                      if (errorMsg) setErrorMsg('');
                    }}
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-white border-2 border-[#CBD5E1] text-sm font-medium text-[#0F172A] focus:border-[#22C55E] focus:outline-none"
                  >
                    <option value="">Skip for now / Choose later...</option>
                    {state.availableNextBatsmen.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <p className="text-xs font-medium text-[#F87171]">{errorMsg}</p>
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
            onClick={handleConfirm}
            className="min-h-[48px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-sm font-bold text-white"
          >
            Confirm Wicket
          </button>
        </div>
      </div>
    </div>
  );
}
