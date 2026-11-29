import { useState } from 'react';
import { Activity, ArrowRight, Check, Loader2 } from 'lucide-react';
import { formatPkr, type ApplianceItem, type CycleProjection } from '../lib/lesco';

interface AICutbackCoachProps {
  householdName: string;
  projection: CycleProjection;
  appliances: ApplianceItem[];
  onApplyAutoFit: () => void;
}

interface CoachTip {
  title: string;
  detail: string;
  savingsKwh: number;
  savingsPkr: number;
}

interface CoachResponse {
  headline: string;
  tips: CoachTip[];
  engine: 'gemini-2.5-flash' | 'cloudflare-workers-ai' | 'smart-heuristic';
  failoverUsed?: boolean;
}

function buildLocalCoachAdvice(
  projection: CycleProjection,
  appliances: ApplianceItem[]
): CoachResponse {
  const rate = projection.projectedBill.effectiveUnitRatePkr || 32;
  const sorted = [...appliances]
    .filter((a) => a.id !== 'fridge' && a.id !== 'laptops' && a.currentHoursPerDay > 0)
    .sort((a, b) => b.watts * b.quantity * b.currentHoursPerDay - a.watts * a.quantity * a.currentHoursPerDay);

  const tips: CoachTip[] = sorted.slice(0, 3).map((app) => {
    const cutHrs = Math.min(app.currentHoursPerDay, app.watts >= 1000 ? 1.5 : 1.0);
    const savedKwh = Math.round(((app.watts * app.quantity * cutHrs) / 1000) * projection.daysRemaining);
    const savedPkr = Math.round(savedKwh * rate);

    let detail = `Reduce ${app.name} by ${cutHrs} h/day for the remaining ${projection.daysRemaining} days.`;
    if (app.name.toLowerCase().includes('ac')) {
      detail = `Set ${app.name} to 26°C with timer off ${cutHrs} h earlier each night to trim compressor draw.`;
    } else if (app.name.toLowerCase().includes('iron')) {
      detail = `Batch pressing twice a week instead of daily heating to save ${cutHrs} h/day of 1000 W spikes.`;
    } else if (app.name.toLowerCase().includes('kettle') || app.name.toLowerCase().includes('dispenser')) {
      detail = `Switch off the hot-water coil overnight and boil only needed cups.`;
    }

    return {
      title: `Trim ${app.name} by ${cutHrs} h/day`,
      detail,
      savingsKwh: savedKwh,
      savingsPkr: savedPkr,
    };
  });

  const headline = projection.willCrossTarget
    ? `Trim ${Math.max(1, projection.projectedMonthEndUnits - projection.targetSlabUnits)} kWh over the next ${projection.daysRemaining} days to stay inside ${projection.targetSlabUnits} kWh.`
    : `Your current pace stays under ${projection.targetSlabUnits} kWh. Applying these trims adds a safe buffer before bill day.`;

  return {
    headline,
    tips,
    engine: 'smart-heuristic',
  };
}

export function AICutbackCoach({
  householdName,
  projection,
  appliances,
  onApplyAutoFit,
}: AICutbackCoachProps) {
  const [loading, setLoading] = useState(false);
  const [advice, setAdvice] = useState<CoachResponse | null>(null);
  const [applied, setApplied] = useState(false);

  async function handleGenerate() {
    setLoading(true);
    setApplied(false);

    try {
      const res = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          householdName,
          unitsUsedSoFar: projection.unitsUsedSoFar,
          projectedMonthEndUnits: projection.projectedMonthEndUnits,
          targetSlabUnits: projection.targetSlabUnits,
          daysRemaining: projection.daysRemaining,
          effectiveRatePkr: projection.projectedBill.effectiveUnitRatePkr,
          appliances: appliances.map((a) => ({
            name: a.name,
            watts: a.watts,
            quantity: a.quantity,
            currentHoursPerDay: a.currentHoursPerDay,
          })),
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as CoachResponse;
        if (data && Array.isArray(data.tips) && data.tips.length > 0) {
          setAdvice(data);
          setLoading(false);
          return;
        }
      }
      throw new Error('fallback');
    } catch {
      await new Promise((r) => setTimeout(r, 450));
      setAdvice(buildLocalCoachAdvice(projection, appliances));
    } finally {
      setLoading(false);
    }
  }

  function handleApply() {
    onApplyAutoFit();
    setApplied(true);
  }

  return (
    <section
      aria-label="AI smart cutback coach"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-300">
            <Activity className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-medium text-slate-100">
              AI electricity cutback coach
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Get 3 tailored daily adjustments based on your meter pace and appliances
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-2 text-sm font-semibold text-slate-950 transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.985] disabled:opacity-55"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          )}
          {loading ? 'Analyzing usage…' : advice ? 'Refresh AI plan' : 'Generate AI plan'}
        </button>
      </div>

      {advice ? (
        <div className="mt-4 space-y-3">
          {/* Recessed borderless summary well (Hallmark surface ladder: no card inside card) */}
          <p className="rounded-xl bg-[#070b0e]/85 px-4 py-3 text-sm text-slate-200">
            {advice.headline}
          </p>

          <div className="divide-y divide-white/[0.06] rounded-xl bg-[#070b0e]/75 px-4">
            {advice.tips.map((tip, idx) => (
              <div key={idx} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-slate-100">
                    {idx + 1}. {tip.title}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{tip.detail}</p>
                </div>
                <div className="num shrink-0 text-right text-xs font-medium text-emerald-400">
                  -{tip.savingsKwh} kWh (~{formatPkr(tip.savingsPkr)})
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="num text-xs text-slate-500">
              Engine:{' '}
              {advice.engine === 'gemini-2.5-flash'
                ? 'Gemini 2.5 Flash'
                : advice.engine === 'cloudflare-workers-ai'
                  ? 'Cloudflare Workers AI'
                  : 'WattGuard Smart Solver'}
              {advice.failoverUsed ? ' (auto-failover)' : ' · Dual-AI failover active'}
            </span>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-[background-color,transform] duration-150 hover:bg-emerald-500/20 active:scale-[0.985]"
            >
              {applied ? (
                <>
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  Applied to sliders
                </>
              ) : (
                'Apply recommended cutbacks'
              )}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
