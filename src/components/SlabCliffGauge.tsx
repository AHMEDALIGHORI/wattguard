import type { CycleProjection } from '../lib/lesco';
import { formatPkr } from '../lib/lesco';

interface SlabCliffGaugeProps {
  projection: CycleProjection;
  isProtectedEligible: boolean;
  onSelectTarget: (units: number) => void;
}

const MAX_SCALE = 500;
const SEGMENTS = [
  { start: 0, end: 100, label: '0–100', target: 100 },
  { start: 100, end: 200, label: '101–200', target: 200 },
  { start: 200, end: 300, label: '201–300', target: 300 },
  { start: 300, end: 400, label: '301–400', target: 400 },
  { start: 400, end: 500, label: '401–500+', target: 500 },
];

function pct(units: number): number {
  return Math.max(0, Math.min(100, (units / MAX_SCALE) * 100));
}

export function SlabCliffGauge({
  projection,
  isProtectedEligible,
  onSelectTarget,
}: SlabCliffGaugeProps) {
  const usedPct = pct(projection.unitsUsedSoFar);
  const projectedPct = pct(projection.projectedMonthEndUnits);
  const simulatedPct = pct(projection.simulatedMonthEndUnits);
  const targetPct = pct(projection.targetSlabUnits);
  const hasSimulationDiff =
    Math.abs(projection.simulatedMonthEndUnits - projection.projectedMonthEndUnits) >= 1;

  const activeEndUnits = hasSimulationDiff
    ? projection.simulatedMonthEndUnits
    : projection.projectedMonthEndUnits;
  const activeOverTarget = activeEndUnits > projection.targetSlabUnits;

  return (
    <section
      aria-label="LESCO slab cliff gauge"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-slate-100">
            LESCO slab cliff meter
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            {isProtectedEligible && projection.targetSlabUnits === 200
              ? `Crossing 200 kWh removes protected status and adds ${formatPkr(projection.cliffJumpPkr)} immediately at 201 kWh.`
              : `Target cap set to ${projection.targetSlabUnits} kWh. Click any slab below to switch your cap.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-gradient-to-r from-emerald-400 to-teal-400" />
            Used ({projection.unitsUsedSoFar})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
            Current pace ({projection.projectedMonthEndUnits})
          </span>
          {hasSimulationDiff ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-400" />
              With plan ({projection.simulatedMonthEndUnits})
            </span>
          ) : null}
        </div>
      </div>

      {/* Main horizontal instrument track */}
      <div className="relative mt-9 mb-3">
        {/* Target cliff marker label */}
        <div
          className={`absolute -top-7 z-10 -translate-x-1/2 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ${
            activeOverTarget
              ? 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
              : 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30'
          }`}
          style={{
            left: `${Math.min(90, Math.max(10, targetPct))}%`,
          }}
        >
          <span className="num">{projection.targetSlabUnits}</span> cap
          {projection.targetSlabUnits === 200 && isProtectedEligible ? ' (protected cliff)' : ''}
        </div>

        {/* Bar container */}
        <div className="relative h-11 w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#070b0e]">
          {/* Subtle slab tick dividers */}
          {[20, 40, 60, 80].map((mark) => (
            <div
              key={mark}
              className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/[0.08]"
              style={{ left: `${mark}%` }}
            />
          ))}

          {/* Protected zone subtle tint up to 200 kWh */}
          {isProtectedEligible ? (
            <div
              className="pointer-events-none absolute top-0 bottom-0 left-0 bg-emerald-500/[0.07]"
              style={{ width: '40%' }}
            />
          ) : null}

          {/* Projected pace fill */}
          <div
            className={`absolute top-0 bottom-0 left-0 border-r-2 ${
              projection.willCrossTarget
                ? 'border-rose-400 bg-gradient-to-r from-amber-500/15 via-rose-500/20 to-rose-500/35'
                : 'border-amber-400 bg-amber-500/15'
            }`}
            style={{ width: `${projectedPct}%` }}
          />

          {/* Simulated plan fill */}
          {hasSimulationDiff ? (
            <div
              className={`absolute top-1.5 bottom-1.5 left-0 rounded-r-md border-r-2 ${
                projection.simulatedWillCrossTarget
                  ? 'border-amber-400 bg-amber-400/20'
                  : 'border-emerald-400 bg-gradient-to-r from-emerald-500/20 to-teal-400/35'
              }`}
              style={{ width: `${simulatedPct}%` }}
            />
          ) : null}

          {/* Units used so far (solid emerald-teal gradient bar) */}
          <div
            className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-emerald-600 via-emerald-500 to-teal-400"
            style={{ width: `${usedPct}%` }}
          />

          {/* Target vertical cliff line */}
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-amber-400"
            style={{ left: `${targetPct}%` }}
          />
        </div>

        {/* Interactive slab buttons underneath (responsive: 2-col on tiny phones, 3-col on sm, 5-col on md+) */}
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-5">
          {SEGMENTS.map((seg) => {
            const isSelected = projection.targetSlabUnits === seg.target;
            return (
              <button
                key={seg.target}
                type="button"
                onClick={() => onSelectTarget(seg.target)}
                className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-center rounded-lg px-2.5 py-1.5 text-left transition-colors duration-150 ${
                  isSelected
                    ? 'border border-emerald-500/40 bg-emerald-500/10'
                    : 'border border-transparent bg-white/[0.02] hover:bg-white/[0.05]'
                }`}
              >
                <span className="num text-xs font-medium text-slate-100">
                  {seg.label}
                </span>
                <span
                  className={`text-[11px] ${
                    isSelected ? 'text-emerald-300' : 'text-slate-400'
                  }`}
                >
                  {seg.target === 200 && isProtectedEligible
                    ? 'Protected max'
                    : isSelected
                      ? 'Active cap'
                      : 'Set cap'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom contextual status row */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4 text-sm">
        <div className="text-slate-400">
          Safe daily budget for remaining{' '}
          <span className="num font-medium text-slate-100">
            {projection.daysRemaining}
          </span>{' '}
          days:{' '}
          <span className="num font-medium text-emerald-300">
            {projection.safeDailyBudgetUnits.toFixed(1)} kWh/day
          </span>{' '}
          (current average:{' '}
          <span className="num font-medium text-slate-100">
            {projection.dailyAverageUnits.toFixed(1)} kWh/day
          </span>
          )
        </div>

        <div
          className={`num rounded-md px-2.5 py-1 text-xs font-medium ${
            activeOverTarget
              ? 'bg-rose-500/15 text-rose-300'
              : 'bg-emerald-500/15 text-emerald-300'
          }`}
        >
          {activeOverTarget
            ? `${activeEndUnits - projection.targetSlabUnits} kWh above ${projection.targetSlabUnits} cap`
            : `${projection.targetSlabUnits - activeEndUnits} kWh buffer under ${projection.targetSlabUnits} cap`}
        </div>
      </div>
    </section>
  );
}
