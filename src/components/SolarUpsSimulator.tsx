import { useState } from 'react';
import { BatteryCharging, Sun } from 'lucide-react';
import { formatPkr, type CycleProjection } from '../lib/lesco';

interface SolarUpsSimulatorProps {
  projection: CycleProjection;
}

const SOLAR_KITS = [
  { kw: 3, costPkr: 480000, monthlyKwh: 360, label: '3 kW Hybrid' },
  { kw: 5, costPkr: 720000, monthlyKwh: 620, label: '5 kW Net-Metering' },
  { kw: 10, costPkr: 1180000, monthlyKwh: 1240, label: '10 kW Net-Metering' },
];

export function SolarUpsSimulator({ projection }: SolarUpsSimulatorProps) {
  const [selectedKw, setSelectedKw] = useState<number>(5);
  const [upsOutageHours, setUpsOutageHours] = useState<number>(3);

  const kit = SOLAR_KITS.find((k) => k.kw === selectedKw) || SOLAR_KITS[1];
  const monthlyBill = Math.max(3500, projection.projectedBill.totalBillPkr);
  const effectiveRate = Math.max(25, projection.projectedBill.effectiveUnitRatePkr || 38);

  // Monthly value generated in Lahore sunlight (~124 kWh/kW/month)
  const monthlySolarSavings = Math.round(
    Math.min(monthlyBill, kit.monthlyKwh * effectiveRate * 0.85) +
      Math.max(0, kit.monthlyKwh - projection.projectedMonthEndUnits) * 22
  );
  const paybackMonths = Math.max(
    12,
    Math.round(kit.costPkr / Math.max(1000, monthlySolarSavings))
  );
  const paybackYears = (paybackMonths / 12).toFixed(1);

  // UPS lead-acid battery charging loss (~22% inefficiency on 500W avg backup load)
  const upsMonthlyWastedKwh = Math.round(upsOutageHours * 0.5 * 0.24 * 30);
  const upsMonthlyWastePkr = Math.round(upsMonthlyWastedKwh * effectiveRate);

  return (
    <section
      aria-label="Solar ROI and UPS loss simulator"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
            <Sun className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-medium text-slate-100">
              Solar net-metering ROI &amp; UPS loss estimator
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Estimate Lahore rooftop solar payback and hidden UPS battery charging waste
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {SOLAR_KITS.map((item) => (
            <button
              key={item.kw}
              type="button"
              onClick={() => setSelectedKw(item.kw)}
              className={`num min-h-[34px] cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                selectedKw === item.kw
                  ? 'bg-amber-400 text-slate-950'
                  : 'border border-white/[0.1] bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
              }`}
            >
              {item.kw} kW
            </button>
          ))}
        </div>
      </div>

      {/* Solar KPIs (borderless recessed well) */}
      <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl bg-[#070b0e]/85 p-4 sm:grid-cols-3">
        <div>
          <div className="text-xs text-slate-400">{kit.label} est. cost</div>
          <div className="num mt-0.5 text-lg font-medium text-slate-100">
            {formatPkr(kit.costPkr)}
          </div>
          <div className="num text-[11px] text-slate-500">~{kit.monthlyKwh} kWh/mo output</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Est. monthly offset</div>
          <div className="num mt-0.5 text-lg font-medium text-emerald-400">
            {formatPkr(monthlySolarSavings)}/mo
          </div>
          <div className="text-[11px] text-slate-500">Includes net-metering export</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Payback period</div>
          <div className="num mt-0.5 text-lg font-medium text-amber-300">
            {paybackYears} yrs
          </div>
          <div className="num text-[11px] text-slate-500">({paybackMonths} months)</div>
        </div>
      </div>

      {/* UPS Battery Charging Loss (borderless recessed well) */}
      <div className="mt-4 rounded-xl bg-[#070b0e]/85 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <BatteryCharging className="h-4 w-4 text-teal-400" strokeWidth={1.75} />
            <span>Hidden UPS / Inverter charging loss</span>
          </div>
          <span className="num text-xs font-medium text-rose-300">
            +{upsMonthlyWastedKwh} kWh/mo wasted (~{formatPkr(upsMonthlyWastePkr)})
          </span>
        </div>

        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Daily load-shedding / backup hours</span>
            <span className="num font-medium text-slate-200">{upsOutageHours} h/day</span>
          </div>
          <input
            type="range"
            min={0}
            max={10}
            step={1}
            value={upsOutageHours}
            onChange={(e) => setUpsOutageHours(Number(e.target.value))}
            className="wg-slider"
            aria-label="Daily UPS load-shedding hours"
          />
          <p className="text-xs text-slate-500">
            Older tubular lead-acid UPS units lose ~22% energy during recharge; switching to lithium or keeping UPS off unused circuits avoids hidden slab creep.
          </p>
        </div>
      </div>
    </section>
  );
}
