import { useState } from 'react';
import { Clock } from 'lucide-react';
import { DISCO_PROFILES, formatPkr, type DiscoId } from '../lib/lesco';

interface TouSchedulerProps {
  disco: DiscoId;
}

interface ShiftableTask {
  id: string;
  name: string;
  kwhPerMonth: number;
  shiftedOffPeak: boolean;
  recommendedWindow: string;
}

const INITIAL_TASKS: ShiftableTask[] = [
  {
    id: 'iron',
    name: 'Clothes iron (1000 W)',
    kwhPerMonth: 28,
    shiftedOffPeak: true,
    recommendedWindow: 'Morning 8 AM – 11 AM',
  },
  {
    id: 'motor',
    name: 'Water pump motor (1 HP)',
    kwhPerMonth: 22,
    shiftedOffPeak: true,
    recommendedWindow: 'Before 5 PM or after 10 PM',
  },
  {
    id: 'washer',
    name: 'Washing machine / dryer',
    kwhPerMonth: 18,
    shiftedOffPeak: false,
    recommendedWindow: 'Daytime 11 AM – 4 PM',
  },
  {
    id: 'ac-precool',
    name: 'Pre-cool room before 6 PM',
    kwhPerMonth: 45,
    shiftedOffPeak: false,
    recommendedWindow: 'Cool at 5 PM, fan + 27°C till 10 PM',
  },
];

export function TouScheduler({ disco }: TouSchedulerProps) {
  const [tasks, setTasks] = useState<ShiftableTask[]>(INITIAL_TASKS);
  const profile = DISCO_PROFILES.find((d) => d.id === disco) || DISCO_PROFILES[0];
  const spreadPkr = Math.max(1, profile.peakRatePkr - profile.offPeakRatePkr);

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, shiftedOffPeak: !t.shiftedOffPeak } : t))
    );
  }

  const shiftedKwh = tasks
    .filter((t) => t.shiftedOffPeak)
    .reduce((sum, t) => sum + t.kwhPerMonth, 0);
  const monthlyTouSavings = Math.round(shiftedKwh * spreadPkr * 1.18); // incl. 18% GST

  return (
    <section
      aria-label="24-hour Peak and Off-Peak TOU scheduler"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300">
            <Clock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-medium text-slate-100">
              24-hour peak / off-peak (TOU) scheduler
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              {profile.name} peak window ({profile.peakWindow}): Rs {profile.peakRatePkr.toFixed(2)} vs off-peak Rs {profile.offPeakRatePkr.toFixed(2)}/kWh
            </p>
          </div>
        </div>

        <span className="num rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300">
          TOU saving: {formatPkr(monthlyTouSavings)}/mo
        </span>
      </div>

      {/* Visual 24-hour timeline bar */}
      <div className="mt-4">
        <div className="grid grid-cols-24 gap-0.5 overflow-hidden rounded-lg border border-white/[0.08] bg-[#070b0e] p-1">
          {Array.from({ length: 24 }, (_, hour) => {
            const isPeak = hour >= 18 && hour < 22;
            return (
              <div
                key={hour}
                title={`${hour}:00 — ${isPeak ? 'Peak tariff' : 'Off-peak tariff'}`}
                className={`h-5 rounded-[2px] ${
                  isPeak ? 'bg-rose-500/80' : 'bg-emerald-500/35'
                }`}
              />
            );
          })}
        </div>
        <div className="num mt-1.5 flex justify-between text-[11px] text-slate-500">
          <span>12 AM</span>
          <span>6 AM</span>
          <span>12 PM</span>
          <span className="font-medium text-rose-300">6 PM–10 PM Peak</span>
          <span>12 AM</span>
        </div>
      </div>

      {/* Shiftable tasks */}
      <div className="mt-4 divide-y divide-white/[0.07]">
        {tasks.map((task) => {
          const taskSaving = Math.round(task.kwhPerMonth * spreadPkr * 1.18);
          return (
            <label
              key={task.id}
              className="flex cursor-pointer items-center justify-between gap-3 py-3"
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={task.shiftedOffPeak}
                  onChange={() => toggleTask(task.id)}
                  className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-emerald-500"
                />
                <div>
                  <div className="text-sm font-medium text-slate-100">{task.name}</div>
                  <div className="text-xs text-slate-400">{task.recommendedWindow}</div>
                </div>
              </div>
              <span
                className={`num shrink-0 text-xs font-medium ${
                  task.shiftedOffPeak ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                {task.shiftedOffPeak ? `-${formatPkr(taskSaving)}/mo` : `${task.kwhPerMonth} kWh`}
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}
