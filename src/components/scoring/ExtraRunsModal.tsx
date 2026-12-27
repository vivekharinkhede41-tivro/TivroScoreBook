import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { ExtraType, NoBallSubType } from '../../types/cricket';

interface ExtraRunsModalProps {
  type: ExtraType | null;
  onClose: () => void;
  onConfirm: (runs: number, noBallSubType?: NoBallSubType) => void;
}

export function ExtraRunsModal({
  type,
  onClose,
  onConfirm,
}: ExtraRunsModalProps) {
  const [noBallSubType, setNoBallSubType] = useState<NoBallSubType>('bat');

  useEffect(() => {
    if (type) {
      setNoBallSubType('bat');
    }
  }, [type]);

  if (!type) return null;

  const titleMap: Record<ExtraType, string> = {
    wide: 'Wide Ball',
    noBall: 'No Ball',
    bye: 'Bye Runs',
    legBye: 'Leg Bye Runs',
  };

  const hintMap: Record<ExtraType, string> = {
    wide: 'Adds 1 penalty run + extra runs below. Does NOT count as a legal ball.',
    noBall: 'Adds 1 penalty run + runs below. Does NOT count as a legal ball.',
    bye: 'Counts as a legal ball. Runs go to team extras, not the bowler.',
    legBye: 'Counts as a legal ball. Runs go to team extras, not the bowler.',
  };

  const runOptions =
    type === 'wide'
      ? [
          { value: 0, label: 'Wd (1)' },
          { value: 1, label: 'Wd + 1 (2)' },
          { value: 2, label: 'Wd + 2 (3)' },
          { value: 3, label: 'Wd + 3 (4)' },
          { value: 4, label: 'Wd + 4 (5)' },
        ]
      : type === 'noBall'
        ? [
            { value: 0, label: 'Nb (1)' },
            { value: 1, label: 'Nb + 1 (2)' },
            { value: 2, label: 'Nb + 2 (3)' },
            { value: 3, label: 'Nb + 3 (4)' },
            { value: 4, label: 'Nb + 4 (5)' },
            { value: 6, label: 'Nb + 6 (7)' },
          ]
        : [
            { value: 1, label: '1' },
            { value: 2, label: '2' },
            { value: 3, label: '3' },
            { value: 4, label: '4' },
          ];

  const isOrangeExtra = type === 'wide' || type === 'noBall';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#131E33] border p-4 pb-6 sm:pb-4 shadow-2xl ${
          isOrangeExtra ? 'border-[#FB923C]/50' : 'border-[#3B82F6]/50'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3
              className={`text-base font-bold ${
                isOrangeExtra ? 'text-[#FDBA74]' : 'text-[#93C5FD]'
              }`}
            >
              {titleMap[type]}
            </h3>
            <p className="mt-0.5 text-[11px] text-[#94A3B8]">{hintMap[type]}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-[#1B2A44]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {type === 'noBall' && (
          <div className="mt-3">
            <p className="text-[11px] font-semibold text-[#CBD5E1] mb-1.5">
              Extra runs scored as:
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'bat', label: 'Off Bat' },
                  { id: 'bye', label: 'Bye' },
                  { id: 'legBye', label: 'Leg Bye' },
                ] as { id: NoBallSubType; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setNoBallSubType(opt.id)}
                  className={`min-h-[36px] rounded-lg border text-xs font-bold transition-colors ${
                    noBallSubType === opt.id
                      ? 'bg-[#2563EB] border-[#60A5FA] text-white'
                      : 'bg-[#0B1220] border-[#263859] text-[#CBD5E1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-3 grid grid-cols-3 gap-2">
          {runOptions.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onConfirm(opt.value, type === 'noBall' ? noBallSubType : undefined);
                onClose();
              }}
              className={`min-h-[42px] px-2 rounded-xl border text-xs sm:text-sm font-bold text-white tabular-nums transition-colors ${
                isOrangeExtra
                  ? 'bg-[#EA580C]/85 hover:bg-[#EA580C] border-[#FB923C]/70'
                  : 'bg-[#1D4ED8]/80 hover:bg-[#2563EB] border-[#60A5FA]/70'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
