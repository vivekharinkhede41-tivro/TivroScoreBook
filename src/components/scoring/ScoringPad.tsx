import { useState } from 'react';
import {
  CheckCircle2,
  LayoutGrid,
  MoreHorizontal,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ExtraType } from '../../types/cricket';

interface ScoringPadProps {
  disabled: boolean;
  canUndo: boolean;
  inningsNumber?: 1 | 2;
  onRun: (runs: number) => void;
  onExtra: (type: ExtraType) => void;
  onWicket: () => void;
  onUndo: () => void;
  onChangeOvers?: () => void;
  onChangeBowler?: () => void;
  onCompleteInnings?: () => void;
}

export function ScoringPad({
  disabled,
  canUndo,
  inningsNumber = 1,
  onRun,
  onExtra,
  onWicket,
  onUndo,
  onChangeOvers,
  onChangeBowler,
  onCompleteInnings,
}: ScoringPadProps) {
  const [showHighRuns, setShowHighRuns] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);

  return (
    <section
      aria-label="Scoring buttons"
      className="rounded-2xl bg-white p-2.5 sm:p-3 shadow-xl space-y-2.5"
    >
      {/* Asymmetric 2/3 Left Runs + 1/3 Right Extras (matches live reference keypad) */}
      <div className="grid grid-cols-3 gap-2 items-stretch">
        {/* Left 2 Columns: 0/1, 2/3, 4/6, OUT/UNDO/5,7 */}
        <div className="col-span-2 grid grid-rows-4 gap-2">
          {/* Row 1: 0, 1 */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRun(0)}
              className="min-h-[54px] sm:min-h-[58px] rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.97] disabled:opacity-40 text-[#0F172A] font-display text-3xl font-extrabold tabular-nums transition-all"
            >
              0
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRun(1)}
              className="min-h-[54px] sm:min-h-[58px] rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.97] disabled:opacity-40 text-[#0F172A] font-display text-3xl font-extrabold tabular-nums transition-all"
            >
              1
            </button>
          </div>

          {/* Row 2: 2, 3 */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRun(2)}
              className="min-h-[54px] sm:min-h-[58px] rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.97] disabled:opacity-40 text-[#0F172A] font-display text-3xl font-extrabold tabular-nums transition-all"
            >
              2
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRun(3)}
              className="min-h-[54px] sm:min-h-[58px] rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.97] disabled:opacity-40 text-[#0F172A] font-display text-3xl font-extrabold tabular-nums transition-all"
            >
              3
            </button>
          </div>

          {/* Row 3: 4 (Blue), 6 (Green) */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRun(4)}
              className="min-h-[54px] sm:min-h-[58px] rounded-xl bg-[#1DA1F2] hover:bg-[#0284C7] active:scale-[0.97] disabled:opacity-40 text-white font-display text-3xl font-extrabold tabular-nums transition-all shadow-sm"
            >
              4
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onRun(6)}
              className="min-h-[54px] sm:min-h-[58px] rounded-xl bg-[#34A853] hover:bg-[#16A34A] active:scale-[0.97] disabled:opacity-40 text-white font-display text-3xl font-extrabold tabular-nums transition-all shadow-sm"
            >
              6
            </button>
          </div>

          {/* Row 4: OUT (Red), UNDO, 5,7 */}
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              disabled={disabled}
              onClick={onWicket}
              className="min-h-[52px] sm:min-h-[56px] rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] active:scale-[0.97] disabled:opacity-40 text-white font-display text-xl font-extrabold tracking-wide transition-all shadow-sm"
            >
              OUT
            </button>
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              className="min-h-[52px] sm:min-h-[56px] rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.97] disabled:opacity-40 text-[#0F172A] font-display text-lg font-extrabold tracking-wide transition-all"
            >
              UNDO
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowHighRuns(true)}
              className="min-h-[52px] sm:min-h-[56px] rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.97] disabled:opacity-40 text-[#0F172A] font-display text-xl font-extrabold tabular-nums transition-all"
            >
              5,7
            </button>
          </div>
        </div>

        {/* Right 1 Column: WD, NB, BYE, LB, ••• */}
        <div className="col-span-1 flex flex-col gap-2">
          <button
            type="button"
            disabled={disabled}
            onClick={() => onExtra('wide')}
            className="flex-1 min-h-[42px] rounded-xl bg-[#F1F5F9] hover:bg-[#FEF3C7] active:scale-[0.97] disabled:opacity-40 text-[#B45309] text-base font-extrabold tracking-wide transition-all"
          >
            WD
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onExtra('noBall')}
            className="flex-1 min-h-[42px] rounded-xl bg-[#F1F5F9] hover:bg-[#FCE7F3] active:scale-[0.97] disabled:opacity-40 text-[#BE185D] text-base font-extrabold tracking-wide transition-all"
          >
            NB
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onExtra('bye')}
            className="flex-1 min-h-[42px] rounded-xl bg-[#F1F5F9] hover:bg-[#CCFBF1] active:scale-[0.97] disabled:opacity-40 text-[#0F766E] text-base font-extrabold tracking-wide transition-all"
          >
            BYE
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onExtra('legBye')}
            className="flex-1 min-h-[42px] rounded-xl bg-[#F1F5F9] hover:bg-[#F3E8FF] active:scale-[0.97] disabled:opacity-40 text-[#7E22CE] text-base font-extrabold tracking-wide transition-all"
          >
            LB
          </button>
          <button
            type="button"
            onClick={() => setShowMoreMenu(true)}
            aria-label="More match options"
            className="flex-1 min-h-[42px] rounded-xl bg-[#F1F5F9] hover:bg-[#E2E8F0] active:scale-[0.97] text-[#0F172A] inline-flex items-center justify-center transition-all"
          >
            <MoreHorizontal className="h-6 w-6" />
          </button>
        </div>
      </div>

      {/* Bottom Sleek Gradient Action Bar (Complete Innings / Match) */}
      {onCompleteInnings && (
        <button
          type="button"
          onClick={onCompleteInnings}
          className="w-full min-h-[48px] px-4 rounded-xl bg-gradient-to-r from-[#6366F1] via-[#8B5CF6] to-[#D946EF] hover:opacity-95 active:scale-[0.99] text-white text-sm font-bold flex items-center justify-between gap-2 shadow-md transition-all"
        >
          <span className="inline-flex items-center gap-2.5">
            <span className="h-7 w-7 rounded-lg bg-white/25 inline-flex items-center justify-center">
              <LayoutGrid className="h-4 w-4 text-white" />
            </span>
            <span>
              {inningsNumber === 1
                ? 'Complete First Innings'
                : 'Complete Match & Scorecard'}
            </span>
          </span>
          <CheckCircle2 className="h-5 w-5 text-white/90 shrink-0" />
        </button>
      )}

      {/* Compact 5 / 7 Runs Picker */}
      {showHighRuns && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xs rounded-2xl bg-[#131E33] border border-[#263859] p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Select Runs</h3>
              <button
                type="button"
                onClick={() => setShowHighRuns(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-[#1B2A44]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {[5, 7].map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    onRun(r);
                    setShowHighRuns(false);
                  }}
                  className="min-h-[52px] rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-display text-3xl font-extrabold tabular-nums"
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* More Options Popup (•••) */}
      {showMoreMenu && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full sm:max-w-xs rounded-t-3xl sm:rounded-2xl bg-[#131E33] border border-[#263859] p-4 pb-6 sm:pb-4 shadow-2xl space-y-2.5">
            <div className="flex items-center justify-between pb-1">
              <h3 className="text-base font-bold text-white">Match Options</h3>
              <button
                type="button"
                onClick={() => setShowMoreMenu(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-[#94A3B8] hover:text-white hover:bg-[#1B2A44]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {onChangeOvers && (
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  onChangeOvers();
                }}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#263859] text-sm font-semibold text-white flex items-center gap-2.5"
              >
                <SlidersHorizontal className="h-4 w-4 text-[#4ADE80]" />
                <span>Change Match Overs</span>
              </button>
            )}
            {onChangeBowler && (
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  onChangeBowler();
                }}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#0B1220] hover:bg-[#1B2A44] border border-[#263859] text-sm font-semibold text-white flex items-center gap-2.5"
              >
                <MoreHorizontal className="h-4 w-4 text-[#FBBF24]" />
                <span>Change Current Bowler</span>
              </button>
            )}
            {onCompleteInnings && (
              <button
                type="button"
                onClick={() => {
                  setShowMoreMenu(false);
                  onCompleteInnings();
                }}
                className="w-full min-h-[46px] px-4 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-sm font-bold text-white flex items-center gap-2.5"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {inningsNumber === 1
                    ? 'Complete First Innings'
                    : 'Complete Match & Result'}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
