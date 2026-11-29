interface MeterCounterProps {
  value: number;
  digits?: number;
  unit?: string;
  label?: string;
  highlightLastDigit?: boolean;
}

/**
 * Backlit digital LESCO kWh meter readout.
 */
export function MeterCounter({
  value,
  digits = 5,
  unit = 'kWh',
  label,
  highlightLastDigit = true,
}: MeterCounterProps) {
  const safeValue = Math.max(0, Math.round(value));
  const rawStr = String(safeValue).padStart(digits, '0');
  const chars = rawStr.slice(-Math.max(digits, rawStr.length)).split('');

  return (
    <div className="inline-flex flex-col gap-2">
      {label ? (
        <span className="text-xs font-medium text-slate-400">{label}</span>
      ) : null}
      <div
        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-[#05080b] p-2 shadow-inner"
        aria-label={`${safeValue} ${unit}`}
      >
        <div className="flex items-center gap-1" aria-hidden="true">
          {chars.map((char, idx) => {
            const isLast = highlightLastDigit && idx === chars.length - 1;
            return (
              <span
                key={idx}
                className={`num inline-flex h-9 w-7 items-center justify-center rounded-md text-base font-medium ${
                  isLast
                    ? 'bg-gradient-to-b from-amber-400 to-amber-500 text-slate-950'
                    : 'border border-white/[0.06] bg-gradient-to-b from-slate-800 to-slate-900 text-emerald-300'
                }`}
              >
                {char}
              </span>
            );
          })}
        </div>
        <span className="num px-1.5 text-xs font-medium text-slate-400">
          {unit}
        </span>
      </div>
    </div>
  );
}
