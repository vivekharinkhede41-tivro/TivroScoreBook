import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { DeliveryDisplay } from '../../types/cricket';

interface BallHistoryStripProps {
  deliveries: DeliveryDisplay[];
}

export function BallHistoryStrip({ deliveries }: BallHistoryStripProps) {
  const [showAllOvers, setShowAllOvers] = useState(false);

  const oversMap = new Map<number, DeliveryDisplay[]>();
  for (const d of deliveries) {
    const list = oversMap.get(d.overNumber) ?? [];
    list.push(d);
    oversMap.set(d.overNumber, list);
  }
  const overEntries = Array.from(oversMap.entries()).sort((a, b) => a[0] - b[0]);
  const latestOverEntry = overEntries[overEntries.length - 1];

  const renderBallChip = (d: DeliveryDisplay) => {
    let classes = 'bg-white text-[#0F172A] border-white/80';
    if (d.isWicket) {
      classes = 'bg-[#DC2626] text-white border-[#F87171]';
    } else if (d.label === '4') {
      classes = 'bg-[#0EA5E9] text-white border-[#7DD3FC]';
    } else if (d.label === '6') {
      classes = 'bg-[#16A34A] text-white border-[#86EFAC]';
    } else if (!d.isLegal || d.isExtra) {
      classes = 'bg-[#F59E0B] text-[#0B1220] border-[#FDE68A]';
    }
    return (
      <span
        key={d.id}
        title={`${d.bowlerName} · ${d.isLegal ? 'Legal ball' : 'Extra / Re-ball'}`}
        className={`min-w-[34px] h-[34px] px-1 rounded-full border font-mono text-xs font-extrabold flex items-center justify-center tabular-nums shrink-0 shadow-xs ${classes}`}
      >
        {d.label}
      </span>
    );
  };

  const latestBalls = latestOverEntry ? latestOverEntry[1] : [];
  const latestLegalCount = latestBalls.filter((b) => b.isLegal).length;
  const latestIllegalCount = latestBalls.length - latestLegalCount;
  const emptySlots = Math.max(0, 6 - latestLegalCount);

  return (
    <section aria-label="Over deliveries" className="space-y-1.5">
      {/* 6 Circular Current-Over Balls Row */}
      <div className="px-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 overflow-x-auto py-0.5">
          {latestBalls.map(renderBallChip)}
          {Array.from({ length: emptySlots }).map((_, idx) => (
            <span
              key={`empty-${idx}`}
              aria-hidden="true"
              className="w-[34px] h-[34px] rounded-full bg-[#E2E8F0]/90 shrink-0"
            />
          ))}
        </div>

        {overEntries.length > 0 && (
          <button
            type="button"
            onClick={() => setShowAllOvers((v) => !v)}
            className="min-h-[30px] px-2 rounded-lg text-[11px] font-semibold text-[#CBD5E1] hover:text-white hover:bg-[#131E33] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors"
            title="Check all overs"
          >
            <span className="font-mono tabular-nums">
              {latestLegalCount}/6
              {latestIllegalCount > 0 ? `+${latestIllegalCount}` : ''}
            </span>
            {showAllOvers ? (
              <ChevronUp className="h-3.5 w-3.5 text-[#94A3B8]" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
            )}
          </button>
        )}
      </div>

      {/* Expandable Over-by-Over Check */}
      {showAllOvers && overEntries.length > 0 && (
        <div className="rounded-xl bg-[#0F182A] border border-[#1E2E4A] px-3.5 pb-3 pt-1 space-y-2.5">
          {overEntries.map(([overNum, balls]) => {
            const legalCount = balls.filter((b) => b.isLegal).length;
            const illegalCount = balls.length - legalCount;
            const runs = balls.reduce((sum, b) => sum + b.runsAdded, 0);
            const bowlers = Array.from(
              new Set(balls.map((b) => b.bowlerName))
            ).join(', ');
            return (
              <div
                key={overNum}
                className="pt-2 border-t first:border-t-0 first:pt-1.5 border-[#1E2E4A]/70 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white">
                    Over {overNum} ·{' '}
                    <span className="text-[#CBD5E1]">{bowlers}</span>
                  </span>
                  <span className="font-mono text-[11px] tabular-nums">
                    <span
                      className={
                        legalCount === 6
                          ? 'text-[#4ADE80] font-bold'
                          : 'text-[#FBBF24] font-bold'
                      }
                    >
                      {legalCount}/6 legal
                    </span>
                    {illegalCount > 0 && (
                      <span className="text-[#FBBF24]">
                        {' '}
                        (+{illegalCount} extra)
                      </span>
                    )}
                    <span className="text-[#94A3B8]"> · {runs} runs</span>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {balls.map(renderBallChip)}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
