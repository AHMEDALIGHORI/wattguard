import type { CycleProjection } from '../lib/lesco';
import { formatPkr } from '../lib/lesco';

interface BillBreakdownTableProps {
  projection: CycleProjection;
  roommateCount: number;
}

export function BillBreakdownTable({
  projection,
  roommateCount,
}: BillBreakdownTableProps) {
  const { projectedBill, simulatedBill } = projection;
  const hasPlanDiff =
    Math.abs(projection.simulatedMonthEndUnits - projection.projectedMonthEndUnits) >= 1;
  const split = Math.max(1, roommateCount);

  const rows = [
    {
      label: 'Tariff slab',
      current: projectedBill.slab.label,
      planned: simulatedBill.slab.label,
      isText: true,
    },
    {
      label: 'Energy charge',
      current: formatPkr(projectedBill.energyChargePkr),
      planned: formatPkr(simulatedBill.energyChargePkr),
    },
    {
      label: 'LESCO fixed charge',
      current: formatPkr(projectedBill.fixedChargePkr),
      planned: formatPkr(simulatedBill.fixedChargePkr),
    },
    {
      label: 'Electricity duty (1.5%)',
      current: formatPkr(projectedBill.electricityDutyPkr),
      planned: formatPkr(simulatedBill.electricityDutyPkr),
    },
    {
      label: 'General sales tax (18%)',
      current: formatPkr(projectedBill.gstPkr),
      planned: formatPkr(simulatedBill.gstPkr),
    },
    {
      label: 'PTV fee',
      current: formatPkr(projectedBill.tvFeePkr),
      planned: formatPkr(simulatedBill.tvFeePkr),
    },
  ];

  return (
    <section
      aria-label="Estimated LESCO bill breakdown"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-medium text-slate-100">
            Estimated LESCO bill breakdown
          </h2>
          <p className="mt-0.5 text-sm text-slate-400">
            Single-phase residential schedule (excludes monthly FPA)
          </p>
        </div>
        <span className="num rounded-md bg-white/[0.04] px-2 py-0.5 text-xs text-slate-300">
          Rs {simulatedBill.effectiveUnitRatePkr}/kWh
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-white/[0.12] text-xs text-slate-400">
              <th className="py-2.5 pr-3 font-medium">Component</th>
              <th className="py-2.5 px-2 text-right font-medium whitespace-nowrap">
                Pace ({projectedBill.units})
              </th>
              <th className="py-2.5 pl-2 text-right font-medium whitespace-nowrap">
                {hasPlanDiff ? `Plan (${simulatedBill.units})` : 'Plan'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.07]">
            {rows.map((row) => (
              <tr key={row.label}>
                <td className="py-2.5 pr-3 text-slate-400">{row.label}</td>
                <td
                  className={`py-2.5 px-2 text-right text-slate-200 ${
                    row.isText ? 'text-xs' : 'num'
                  }`}
                >
                  {row.current}
                </td>
                <td
                  className={`py-2.5 pl-2 text-right ${
                    row.isText ? 'text-xs font-medium' : 'num'
                  } ${hasPlanDiff ? 'text-slate-100' : 'text-slate-500'}`}
                >
                  {row.planned}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-white/[0.14]">
              <td className="pt-3.5 pr-3 font-medium text-slate-100">
                Estimated payable bill
              </td>
              <td className="num pt-3.5 px-2 text-right font-medium text-slate-200">
                {formatPkr(projectedBill.totalBillPkr)}
              </td>
              <td
                className={`num pt-3.5 pl-2 text-right text-base font-medium ${
                  projection.monthlySavingsPkr > 0 ? 'text-emerald-400' : 'text-slate-100'
                }`}
              >
                {formatPkr(simulatedBill.totalBillPkr)}
              </td>
            </tr>
            {split > 1 ? (
              <tr>
                <td className="pt-2 pr-3 text-xs text-teal-300">
                  Per roommate ({split} people)
                </td>
                <td className="num pt-2 px-2 text-right text-xs text-slate-400">
                  {formatPkr(Math.round(projectedBill.totalBillPkr / split))}
                </td>
                <td className="num pt-2 pl-2 text-right text-sm font-medium text-teal-300">
                  {formatPkr(Math.round(simulatedBill.totalBillPkr / split))}
                </td>
              </tr>
            ) : null}
          </tfoot>
        </table>
      </div>
    </section>
  );
}
