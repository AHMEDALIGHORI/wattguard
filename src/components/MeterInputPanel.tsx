import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { MeterLogEntry } from '../lib/lesco';

interface MeterInputPanelProps {
  householdName: string;
  previousReading: number;
  currentReading: number;
  daysElapsed: number;
  billingCycleDays: number;
  isProtectedEligible: boolean;
  meterLog: MeterLogEntry[];
  onChange: (patch: {
    householdName?: string;
    previousReading?: number;
    currentReading?: number;
    daysElapsed?: number;
    billingCycleDays?: number;
    isProtectedEligible?: boolean;
  }) => void;
  onAddLogEntry: (dayOfCycle: number, reading: number) => void;
  onRemoveLogEntry: (id: string) => void;
}

export function MeterInputPanel({
  householdName,
  previousReading,
  currentReading,
  daysElapsed,
  billingCycleDays,
  isProtectedEligible,
  meterLog,
  onChange,
  onAddLogEntry,
  onRemoveLogEntry,
}: MeterInputPanelProps) {
  const [logDay, setLogDay] = useState<string>(String(Math.min(billingCycleDays, daysElapsed + 1)));
  const [logReading, setLogReading] = useState<string>(String(currentReading + 7));
  const [logError, setLogError] = useState<string>('');

  useEffect(() => {
    setLogDay(String(Math.min(billingCycleDays, daysElapsed + 1)));
    setLogReading(String(currentReading + 7));
    setLogError('');
  }, [billingCycleDays, daysElapsed, currentReading]);

  const readingInvalid = currentReading < previousReading;

  function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    const d = Number(logDay);
    const r = Number(logReading);
    if (!Number.isFinite(d) || d < 1 || d > billingCycleDays) {
      setLogError(`Enter a cycle day between 1 and ${billingCycleDays}.`);
      return;
    }
    if (!Number.isFinite(r) || r < previousReading) {
      setLogError(`Reading must be at least ${previousReading} kWh.`);
      return;
    }
    setLogError('');
    onAddLogEntry(Math.round(d), Math.round(r));
    setLogDay(String(Math.min(billingCycleDays, Math.round(d) + 2)));
    setLogReading(String(Math.round(r) + 12));
  }

  return (
    <section
      aria-label="Meter readings and cycle settings"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <h2 className="text-base font-medium text-slate-100">
        Meter reading &amp; billing cycle
      </h2>
      <p className="mt-0.5 text-sm text-slate-400">
        Copy the previous reading from your last LESCO bill and enter today’s number off your meter
      </p>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="wg-prev-reading"
            className="block text-xs font-medium text-slate-300"
          >
            Previous bill reading (kWh)
          </label>
          <input
            id="wg-prev-reading"
            type="number"
            inputMode="numeric"
            min={0}
            value={previousReading}
            onChange={(e) =>
              onChange({ previousReading: Math.max(0, Number(e.target.value) || 0) })
            }
            className="num mt-1.5 h-10 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-3 text-sm text-slate-100 focus:border-emerald-500"
          />
        </div>

        <div>
          <label
            htmlFor="wg-curr-reading"
            className="block text-xs font-medium text-slate-300"
          >
            Current meter reading (kWh)
          </label>
          <input
            id="wg-curr-reading"
            type="number"
            inputMode="numeric"
            min={0}
            value={currentReading}
            onChange={(e) =>
              onChange({ currentReading: Math.max(0, Number(e.target.value) || 0) })
            }
            className="num mt-1.5 h-10 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-3 text-sm text-slate-100 focus:border-emerald-500"
          />
          {readingInvalid ? (
            <p className="mt-1 text-xs text-rose-400">
              Current reading should be equal to or higher than previous reading.
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="wg-days-elapsed"
            className="block text-xs font-medium text-slate-300"
          >
            Days elapsed since last bill
          </label>
          <input
            id="wg-days-elapsed"
            type="number"
            inputMode="numeric"
            min={1}
            max={billingCycleDays}
            value={daysElapsed}
            onChange={(e) =>
              onChange({
                daysElapsed: Math.max(
                  1,
                  Math.min(billingCycleDays, Number(e.target.value) || 1)
                ),
              })
            }
            className="num mt-1.5 h-10 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-3 text-sm text-slate-100 focus:border-emerald-500"
          />
        </div>

        <div>
          <label
            htmlFor="wg-household"
            className="block text-xs font-medium text-slate-300"
          >
            Home or hostel label
          </label>
          <input
            id="wg-household"
            type="text"
            value={householdName}
            onChange={(e) => onChange({ householdName: e.target.value })}
            placeholder="Raiwind Rd Shared Flat"
            className="mt-1.5 h-10 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-3 text-sm text-slate-100 focus:border-emerald-500"
          />
        </div>
      </div>

      {/* Protected eligibility toggle */}
      <div className="mt-4 flex items-start justify-between gap-4 rounded-xl border border-white/[0.06] bg-[#080d11] px-3.5 py-3">
        <div>
          <label
            htmlFor="wg-protected-toggle"
            className="text-sm font-medium text-slate-100"
          >
            Protected consumer status
          </label>
          <p className="mt-0.5 text-xs text-slate-400">
            Keep enabled if this meter stayed at or below 200 kWh for the past 6 months
          </p>
        </div>
        <input
          id="wg-protected-toggle"
          type="checkbox"
          checked={isProtectedEligible}
          onChange={(e) => onChange({ isProtectedEligible: e.target.checked })}
          className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-emerald-500"
        />
      </div>

      {/* Quick meter reading logger */}
      <div className="mt-5 border-t border-white/[0.08] pt-4">
        <h3 className="text-sm font-medium text-slate-100">
          Cycle reading log
        </h3>
        <form onSubmit={handleLogSubmit} className="mt-3 flex flex-wrap items-end gap-2">
          <div className="w-24">
            <label htmlFor="log-day" className="block text-xs text-slate-400">
              Day
            </label>
            <input
              id="log-day"
              type="number"
              inputMode="numeric"
              min={1}
              max={billingCycleDays}
              value={logDay}
              onChange={(e) => setLogDay(e.target.value)}
              className="num mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-2.5 text-sm text-slate-100"
            />
          </div>
          <div className="min-w-[130px] flex-1">
            <label htmlFor="log-reading" className="block text-xs text-slate-400">
              Meter reading (kWh)
            </label>
            <input
              id="log-reading"
              type="number"
              inputMode="numeric"
              value={logReading}
              onChange={(e) => setLogReading(e.target.value)}
              className="num mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-2.5 text-sm text-slate-100"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 text-sm font-medium text-emerald-300 transition-colors duration-150 hover:bg-emerald-500/20"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden="true" />
            Log reading
          </button>
        </form>
        {logError ? (
          <p className="mt-1.5 text-xs text-rose-400">{logError}</p>
        ) : null}

        {meterLog.length > 0 ? (
          <ul className="mt-3 divide-y divide-white/[0.06] text-xs">
            {meterLog.slice(-5).map((entry) => (
              <li key={entry.id} className="flex items-center justify-between py-2">
                <span className="num text-slate-400">
                  Day {entry.dayOfCycle}
                </span>
                <div className="flex items-center gap-3">
                  <span className="num font-medium text-slate-200">
                    {entry.reading} kWh (+{Math.max(0, entry.reading - previousReading)})
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveLogEntry(entry.id)}
                    aria-label={`Remove day ${entry.dayOfCycle} reading`}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors duration-150 hover:bg-white/[0.06] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
