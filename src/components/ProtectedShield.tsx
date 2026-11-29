import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { calculateLescoBill, formatPkr, type CycleProjection } from '../lib/lesco';

interface ProtectedShieldProps {
  history: number[];
  projection: CycleProjection;
  isProtectedEligible: boolean;
  onUpdateMonth: (index: number, units: number) => void;
}

const MONTH_LABELS = ['M-6', 'M-5', 'M-4', 'M-3', 'M-2', 'Last'];

export function ProtectedShield({
  history,
  projection,
  isProtectedEligible,
  onUpdateMonth,
}: ProtectedShieldProps) {
  const safeMonths = history.filter((u) => u <= 200).length;
  const activeEndUnits =
    Math.abs(projection.simulatedMonthEndUnits - projection.projectedMonthEndUnits) >= 1
      ? projection.simulatedMonthEndUnits
      : projection.projectedMonthEndUnits;

  const atRiskThisMonth = isProtectedEligible && activeEndUnits > 200;

  // True 6-month penalty: difference between unprotected vs protected bills for 185 kWh average over 6 consecutive months
  const avgProtectedBill = calculateLescoBill(185, true).totalBillPkr;
  const avgUnprotectedBill = calculateLescoBill(185, false).totalBillPkr;
  const sixMonthPenaltyPkr = Math.max(0, (avgUnprotectedBill - avgProtectedBill) * 6);

  return (
    <section
      aria-label="6-month LESCO protected status shield"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              atRiskThisMonth
                ? 'bg-rose-500/15 text-rose-400'
                : isProtectedEligible
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-amber-500/15 text-amber-400'
            }`}
          >
            {atRiskThisMonth ? (
              <ShieldAlert className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <ShieldCheck className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
            )}
          </span>
          <div>
            <h2 className="text-base font-medium text-slate-100">
              6-month LESCO protected shield
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              {atRiskThisMonth
                ? `Crossing 200 kWh this month removes Protected rates for the next 6 bills (~${formatPkr(sixMonthPenaltyPkr)} extra over 6 months).`
                : isProtectedEligible
                  ? `Protected status active (${safeMonths}/6 prior months <= 200 kWh). Staying under 200 kWh protects ~${formatPkr(sixMonthPenaltyPkr)} over the next 6 bills.`
                  : `Currently unprotected. Keep 6 consecutive months at or below 200 kWh to unlock Protected rates (saves ~${formatPkr(sixMonthPenaltyPkr)}/half-year).`}
            </p>
          </div>
        </div>

        <span
          className={`num shrink-0 rounded-md px-2.5 py-1 text-xs font-medium ${
            atRiskThisMonth
              ? 'bg-rose-500/15 text-rose-300'
              : isProtectedEligible
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
          }`}
        >
          {atRiskThisMonth
            ? `6-mo risk: +${formatPkr(sixMonthPenaltyPkr)}`
            : `${safeMonths}/6 months safe`}
        </span>
      </div>

      {/* 6-month interactive bar strip */}
      <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-6">
        {history.slice(0, 6).map((units, idx) => {
          const ok = units <= 200;
          return (
            <div
              key={idx}
              className={`flex flex-col rounded-xl border p-2.5 ${
                ok
                  ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
                  : 'border-rose-500/25 bg-rose-500/[0.06]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{MONTH_LABELS[idx]}</span>
                <span className={ok ? 'text-emerald-400' : 'text-rose-400'}>
                  {ok ? 'Safe' : 'Over'}
                </span>
              </div>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={999}
                value={units}
                aria-label={`${MONTH_LABELS[idx]} kWh consumption`}
                onChange={(e) =>
                  onUpdateMonth(idx, Math.max(0, Math.min(999, Number(e.target.value) || 0)))
                }
                className="num mt-1.5 w-full rounded-md border border-white/[0.08] bg-[#070b0e] px-2 py-1 text-sm font-medium text-slate-100"
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}
