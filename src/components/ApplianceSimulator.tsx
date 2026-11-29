import { useState } from 'react';
import { Plus, RotateCcw, SlidersHorizontal, Trash2, Users, Zap } from 'lucide-react';
import type { ApplianceItem, CycleProjection } from '../lib/lesco';
import { formatPkr } from '../lib/lesco';

interface ApplianceSimulatorProps {
  appliances: ApplianceItem[];
  projection: CycleProjection;
  roommateCount: number;
  onChangeRoommateCount: (count: number) => void;
  onUpdateTargetHours: (id: string, hours: number) => void;
  onAddAppliance: (item: ApplianceItem) => void;
  onRemoveAppliance: (id: string) => void;
  onAutoFit: () => void;
  onReset: () => void;
}

export function ApplianceSimulator({
  appliances,
  projection,
  roommateCount,
  onChangeRoommateCount,
  onUpdateTargetHours,
  onAddAppliance,
  onRemoveAppliance,
  onAutoFit,
  onReset,
}: ApplianceSimulatorProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newWatts, setNewWatts] = useState('450');
  const [newQty, setNewQty] = useState('1');
  const [newHours, setNewHours] = useState('3');

  const hasChanges = appliances.some(
    (a) => Math.abs(a.currentHoursPerDay - a.targetHoursPerDay) >= 0.1
  );

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    const watts = Math.max(5, Math.min(5000, Number(newWatts) || 100));
    const quantity = Math.max(1, Math.min(20, Number(newQty) || 1));
    const hours = Math.max(0.25, Math.min(24, Number(newHours) || 2));
    if (!trimmed) return;

    onAddAppliance({
      id: `custom-${Date.now()}`,
      name: trimmed,
      category: 'Room & Study',
      watts,
      quantity,
      currentHoursPerDay: hours,
      targetHoursPerDay: hours,
      maxHoursPerDay: Math.max(12, Math.ceil(hours * 2)),
      note: 'Custom household appliance',
    });
    setNewName('');
    setNewWatts('450');
    setNewQty('1');
    setNewHours('3');
    setShowAddForm(false);
  }

  const perPersonBill = Math.round(
    projection.simulatedBill.totalBillPkr / Math.max(1, roommateCount)
  );

  return (
    <section
      aria-label="Appliance cutback simulator"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-medium text-slate-100">
            Stay-under-slab appliance simulator
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Adjust daily hours or add your own devices for the remaining {projection.daysRemaining} days
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {projection.willCrossTarget ? (
            <button
              type="button"
              onClick={onAutoFit}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-2 text-sm font-semibold text-slate-950 transition-opacity duration-150 hover:opacity-90 active:scale-[0.98]"
            >
              <SlidersHorizontal className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              Auto-fit under {projection.targetSlabUnits} kWh
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 transition-colors duration-150 hover:bg-emerald-500/20"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            Add appliance
          </button>
          {hasChanges ? (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.03] px-3 py-2 text-sm text-slate-300 transition-colors duration-150 hover:bg-white/[0.08] hover:text-slate-100"
            >
              <RotateCcw className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
              Reset
            </button>
          ) : null}
        </div>
      </div>

      {/* Add custom appliance inline drawer */}
      {showAddForm ? (
        <form
          onSubmit={handleAddSubmit}
          className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-emerald-500/25 bg-[#080d11] p-4 sm:grid-cols-12 sm:items-end"
        >
          <div className="sm:col-span-5">
            <label htmlFor="custom-app-name" className="block text-xs text-slate-400">
              Appliance name
            </label>
            <input
              id="custom-app-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Gaming PC, UPS, Electric Heater…"
              className="mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#0d141b] px-3 text-sm text-slate-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="custom-app-watts" className="block text-xs text-slate-400">
              Watts
            </label>
            <input
              id="custom-app-watts"
              type="number"
              inputMode="numeric"
              min={5}
              max={5000}
              value={newWatts}
              onChange={(e) => setNewWatts(e.target.value)}
              className="num mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#0d141b] px-2.5 text-sm text-slate-100"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="custom-app-qty" className="block text-xs text-slate-400">
              Qty
            </label>
            <input
              id="custom-app-qty"
              type="number"
              inputMode="numeric"
              min={1}
              max={20}
              value={newQty}
              onChange={(e) => setNewQty(e.target.value)}
              className="num mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#0d141b] px-2.5 text-sm text-slate-100"
            />
          </div>
          <div className="sm:col-span-3 flex items-end gap-2">
            <div className="flex-1">
              <label htmlFor="custom-app-hours" className="block text-xs text-slate-400">
                Hrs/day
              </label>
              <input
                id="custom-app-hours"
                type="number"
                step="0.25"
                min={0.25}
                max={24}
                value={newHours}
                onChange={(e) => setNewHours(e.target.value)}
                className="num mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#0d141b] px-2.5 text-sm text-slate-100"
              />
            </div>
            <button
              type="submit"
              className="h-9 shrink-0 cursor-pointer rounded-lg bg-emerald-500 px-3 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Add
            </button>
          </div>
        </form>
      ) : null}

      {/* Roommate Bill Split Strip (borderless recessed well) */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#070b0e]/85 px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Users className="h-4 w-4 text-teal-400" strokeWidth={1.75} aria-hidden="true" />
          <span>Split bill by roommates</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => onChangeRoommateCount(n)}
              className={`num h-8 w-8 cursor-pointer rounded-lg text-xs font-medium transition-colors duration-150 ${
                roommateCount === n
                  ? 'bg-emerald-500 text-slate-950'
                  : 'border border-white/[0.1] bg-white/[0.03] text-slate-300 hover:bg-white/[0.08]'
              }`}
              aria-label={`Split bill between ${n} ${n === 1 ? 'person' : 'people'}`}
            >
              {n}
            </button>
          ))}
          <span className="num ml-2 text-xs text-emerald-300">
            {formatPkr(perPersonBill)} / person
          </span>
        </div>
      </div>

      {/* Live simulation impact strip (borderless recessed well) */}
      <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl bg-[#070b0e]/85 px-4 py-3.5 sm:grid-cols-3">
        <div>
          <div className="text-xs text-slate-400">Daily reduction</div>
          <div className="num mt-0.5 text-lg font-medium text-slate-100">
            {projection.dailySavingsUnits >= 0 ? '-' : '+'}
            {Math.abs(projection.dailySavingsUnits).toFixed(1)} kWh/day
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">New month-end estimate</div>
          <div
            className={`num mt-0.5 text-lg font-medium ${
              projection.simulatedWillCrossTarget ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {projection.simulatedMonthEndUnits} kWh
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Estimated bill saving</div>
          <div
            className={`num mt-0.5 text-lg font-medium ${
              projection.monthlySavingsPkr > 0 ? 'text-emerald-400' : 'text-slate-400'
            }`}
          >
            {projection.monthlySavingsPkr > 0
              ? formatPkr(projection.monthlySavingsPkr)
              : 'Rs\u00A00'}
          </div>
        </div>
      </div>

      {/* Hairline-separated appliance rows */}
      <div className="mt-4 divide-y divide-white/[0.07]">
        {appliances.map((item) => {
          const deltaHours = item.currentHoursPerDay - item.targetHoursPerDay;
          const kwhPerDayDelta = (item.watts * item.quantity * deltaHours) / 1000;
          const cycleUnitsSaved = kwhPerDayDelta * projection.daysRemaining;
          const effectiveRate = projection.projectedBill.effectiveUnitRatePkr || 30;
          const approxRsSaved = Math.round(cycleUnitsSaved * effectiveRate);
          const isReduced = deltaHours > 0.05;
          const isIncreased = deltaHours < -0.05;

          return (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-12 sm:items-center sm:gap-4"
            >
              {/* Name & meta */}
              <div className="sm:col-span-5">
                <div className="flex items-center justify-between gap-2 sm:justify-start">
                  <label
                    htmlFor={`slider-${item.id}`}
                    className="text-sm font-medium text-slate-100"
                  >
                    {item.name}
                  </label>
                  <span className="num text-xs text-slate-400">
                    {item.watts} W{item.quantity > 1 ? ` × ${item.quantity}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveAppliance(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="ml-auto inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-rose-400 sm:ml-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
                <p className="mt-0.5 text-xs text-slate-400">{item.note}</p>
              </div>

              {/* Slider control */}
              <div className="sm:col-span-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Now: <span className="num text-slate-300">{item.currentHoursPerDay} h</span></span>
                  <span className="font-medium text-emerald-300">
                    Plan: <span className="num">{item.targetHoursPerDay} h/day</span>
                  </span>
                </div>
                <input
                  id={`slider-${item.id}`}
                  type="range"
                  min={0}
                  max={item.maxHoursPerDay}
                  step={0.25}
                  value={item.targetHoursPerDay}
                  onChange={(e) => onUpdateTargetHours(item.id, Number(e.target.value))}
                  className="wg-slider"
                  aria-label={`${item.name} daily target hours`}
                />
              </div>

              {/* Delta output */}
              <div className="flex items-baseline justify-between sm:col-span-3 sm:flex-col sm:items-end">
                <span
                  className={`num text-sm font-medium ${
                    isReduced
                      ? 'text-emerald-400'
                      : isIncreased
                        ? 'text-rose-400'
                        : 'text-slate-400'
                  }`}
                >
                  {isReduced
                    ? `-${Math.abs(cycleUnitsSaved).toFixed(0)} kWh`
                    : isIncreased
                      ? `+${Math.abs(cycleUnitsSaved).toFixed(0)} kWh`
                      : 'No change'}
                </span>
                <span className="num text-xs text-slate-400">
                  {isReduced
                    ? `saves ~${formatPkr(approxRsSaved)}`
                    : isIncreased
                      ? `adds ~${formatPkr(Math.abs(approxRsSaved))}`
                      : `${((item.watts * item.quantity * item.targetHoursPerDay) / 1000).toFixed(1)} kWh/day`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Subtle footer tip */}
      <div className="mt-2 flex items-center gap-2 border-t border-white/[0.07] pt-3.5 text-xs text-slate-400">
        <Zap className="h-3.5 w-3.5 shrink-0 text-emerald-400" strokeWidth={1.5} aria-hidden="true" />
        <span>
          Peak hours in Lahore (6 PM to 10 PM) draw the same kWh on single-phase meters, but batching iron and motor runs prevents forgotten run-time.
        </span>
      </div>
    </section>
  );
}
