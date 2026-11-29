import { useState } from 'react';
import type { CycleProjection, MeterLogEntry } from '../lib/lesco';

interface PaceChartProps {
  projection: CycleProjection;
  previousReading: number;
  meterLog: MeterLogEntry[];
}

export function PaceChart({
  projection,
  previousReading,
  meterLog,
}: PaceChartProps) {
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const width = 680;
  const height = 250;
  const pad = { top: 20, right: 24, bottom: 34, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxDays = projection.billingCycleDays;
  const rawMaxUnits = Math.max(
    projection.targetSlabUnits * 1.18,
    projection.projectedMonthEndUnits * 1.12,
    projection.simulatedMonthEndUnits * 1.12,
    120
  );
  const maxUnits = Math.ceil(rawMaxUnits / 50) * 50;

  const xOf = (day: number) => pad.left + ((day - 1) / Math.max(1, maxDays - 1)) * plotW;
  const yOf = (units: number) =>
    pad.top + plotH - (Math.max(0, units) / Math.max(1, maxUnits)) * plotH;

  const sortedLog = [...meterLog]
    .filter((entry) => entry.dayOfCycle >= 1 && entry.dayOfCycle <= projection.daysElapsed)
    .sort((a, b) => a.dayOfCycle - b.dayOfCycle);

  const actualPoints: Array<{ day: number; units: number }> = [];
  if (sortedLog.length === 0 || sortedLog[0].dayOfCycle > 1) {
    actualPoints.push({ day: 1, units: 0 });
  }
  for (const item of sortedLog) {
    actualPoints.push({
      day: item.dayOfCycle,
      units: Math.max(0, item.reading - previousReading),
    });
  }
  const lastActual = actualPoints[actualPoints.length - 1];
  if (!lastActual || lastActual.day !== projection.daysElapsed) {
    actualPoints.push({
      day: projection.daysElapsed,
      units: projection.unitsUsedSoFar,
    });
  } else {
    lastActual.units = projection.unitsUsedSoFar;
  }

  const actualPath = actualPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${xOf(p.day).toFixed(1)} ${yOf(p.units).toFixed(1)}`)
    .join(' ');

  const actualAreaPath = `${actualPath} L ${xOf(projection.daysElapsed).toFixed(1)} ${yOf(0).toFixed(1)} L ${xOf(1).toFixed(1)} ${yOf(0).toFixed(1)} Z`;

  const startProj = { day: projection.daysElapsed, units: projection.unitsUsedSoFar };
  const endCurrentPace = { day: maxDays, units: projection.projectedMonthEndUnits };
  const endSimulated = { day: maxDays, units: projection.simulatedMonthEndUnits };

  const currentPacePath = `M ${xOf(startProj.day).toFixed(1)} ${yOf(startProj.units).toFixed(1)} L ${xOf(endCurrentPace.day).toFixed(1)} ${yOf(endCurrentPace.units).toFixed(1)}`;
  const simulatedPath = `M ${xOf(startProj.day).toFixed(1)} ${yOf(startProj.units).toFixed(1)} L ${xOf(endSimulated.day).toFixed(1)} ${yOf(endSimulated.units).toFixed(1)}`;

  const hasPlanDiff =
    Math.abs(projection.simulatedMonthEndUnits - projection.projectedMonthEndUnits) >= 1;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxUnits * t));
  const xTicks = [1, 10, 20, maxDays].filter((d, i, arr) => d <= maxDays && arr.indexOf(d) === i);

  const activeDay = hoveredDay ?? maxDays;
  const activeUnits =
    activeDay <= projection.daysElapsed
      ? Math.round((projection.unitsUsedSoFar / projection.daysElapsed) * activeDay)
      : Math.round(
          projection.unitsUsedSoFar +
            ((hasPlanDiff
              ? projection.simulatedMonthEndUnits
              : projection.projectedMonthEndUnits) -
              projection.unitsUsedSoFar) *
              ((activeDay - projection.daysElapsed) / Math.max(1, projection.daysRemaining))
        );

  return (
    <section
      aria-label="30-day consumption trajectory"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-medium text-slate-100">
            Cycle burn-rate trajectory
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Actual meter readings compared against your {projection.targetSlabUnits} kWh cap
          </p>
        </div>
        <div className="num rounded-md bg-white/[0.04] px-2.5 py-1 text-xs text-slate-300">
          Day {activeDay}: <span className="font-medium text-emerald-300">{activeUnits} kWh</span>
        </div>
      </div>

      <div className="mt-4 w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full min-w-[320px]"
          role="img"
          aria-label={`Line chart showing ${projection.unitsUsedSoFar} kWh used by day ${projection.daysElapsed}, projecting ${projection.projectedMonthEndUnits} kWh by day ${maxDays}`}
          onMouseLeave={() => setHoveredDay(null)}
        >
          <defs>
            <linearGradient id="wgActualFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#14b8a6" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines */}
          {yTicks.map((tick) => {
            const y = yOf(tick);
            return (
              <g key={tick}>
                <line
                  x1={pad.left}
                  x2={width - pad.right}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.07)"
                  strokeWidth="1"
                />
                <text
                  x={pad.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {/* X axis labels */}
          {xTicks.map((day) => (
            <text
              key={day}
              x={xOf(day)}
              y={height - 10}
              textAnchor="middle"
              fill="#94a3b8"
              fontSize="11"
              fontFamily="var(--font-mono)"
            >
              Day {day}
            </text>
          ))}

          {/* Target cap horizontal threshold */}
          <line
            x1={pad.left}
            x2={width - pad.right}
            y1={yOf(projection.targetSlabUnits)}
            y2={yOf(projection.targetSlabUnits)}
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          <rect
            x={pad.left + 6}
            y={yOf(projection.targetSlabUnits) - 21}
            width="92"
            height="17"
            rx="4"
            fill="#0c1218"
            stroke="rgba(245, 158, 11, 0.35)"
            strokeWidth="1"
          />
          <text
            x={pad.left + 12}
            y={yOf(projection.targetSlabUnits) - 9}
            textAnchor="start"
            fill="#fbbf24"
            fontSize="11"
            fontFamily="var(--font-mono)"
          >
            {projection.targetSlabUnits} kWh cap
          </text>

          {/* Subtle gradient area under actual readings */}
          <path d={actualAreaPath} fill="url(#wgActualFill)" />

          {/* Current pace projection line */}
          <path
            d={currentPacePath}
            fill="none"
            stroke={projection.willCrossTarget ? '#fb7185' : '#94a3b8'}
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <circle
            cx={xOf(endCurrentPace.day)}
            cy={yOf(endCurrentPace.units)}
            r="4"
            fill={projection.willCrossTarget ? '#fb7185' : '#94a3b8'}
          />

          {/* Simulated plan curve */}
          {hasPlanDiff ? (
            <>
              <path
                d={simulatedPath}
                fill="none"
                stroke={projection.simulatedWillCrossTarget ? '#fbbf24' : '#34d399'}
                strokeWidth="2.5"
              />
              <circle
                cx={xOf(endSimulated.day)}
                cy={yOf(endSimulated.units)}
                r="4.5"
                fill={projection.simulatedWillCrossTarget ? '#fbbf24' : '#34d399'}
              />
            </>
          ) : null}

          {/* Actual meter history line */}
          <path
            d={actualPath}
            fill="none"
            stroke="#2dd4bf"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {actualPoints.map((pt, idx) => (
            <circle
              key={`${pt.day}-${idx}`}
              cx={xOf(pt.day)}
              cy={yOf(pt.units)}
              r={idx === actualPoints.length - 1 ? 4.5 : 3}
              fill="#0c1218"
              stroke="#2dd4bf"
              strokeWidth="2"
            />
          ))}

          {/* Hover vertical scrub guide */}
          {hoveredDay !== null ? (
            <line
              x1={xOf(hoveredDay)}
              x2={xOf(hoveredDay)}
              y1={pad.top}
              y2={pad.top + plotH}
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
            />
          ) : null}

          {/* Invisible interactive hover columns */}
          {Array.from({ length: maxDays }, (_, idx) => idx + 1).map((day) => {
            const colW = plotW / maxDays;
            return (
              <rect
                key={day}
                x={xOf(day) - colW / 2}
                y={pad.top}
                width={colW}
                height={plotH}
                fill="transparent"
                onMouseEnter={() => setHoveredDay(day)}
              />
            );
          })}
        </svg>
      </div>

      {/* Chart legend */}
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-0.5 w-4 bg-teal-400" />
          Logged readings
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-rose-400" />
          Unchanged pace ({projection.projectedMonthEndUnits} kWh)
        </span>
        {hasPlanDiff ? (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-0.5 w-4 bg-emerald-400" />
            Adjusted appliance plan ({projection.simulatedMonthEndUnits} kWh)
          </span>
        ) : null}
      </div>
    </section>
  );
}
