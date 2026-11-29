import { useState } from 'react';
import { AlertTriangle, Check, Copy, FileSearch, ShieldCheck } from 'lucide-react';
import { calculateLescoBill, formatPkr, type DiscoId } from '../lib/lesco';

interface AIBillAuditorProps {
  disco: DiscoId;
  actualUnits: number;
  isProtectedEligible: boolean;
}

export function AIBillAuditor({
  disco,
  actualUnits,
  isProtectedEligible,
}: AIBillAuditorProps) {
  const [billedUnits, setBilledUnits] = useState<number>(Math.max(214, actualUnits + 28));
  const [billedAmount, setBilledAmount] = useState<number>(
    calculateLescoBill(Math.max(214, actualUnits + 28), false).totalBillPkr + 950
  );
  const [copied, setCopied] = useState(false);

  const expectedBill = calculateLescoBill(actualUnits, isProtectedEligible);
  const expectedForBilledUnits = calculateLescoBill(billedUnits, isProtectedEligible);

  const unitDiscrepancy = billedUnits - actualUnits;
  const amountDiscrepancy = billedAmount - expectedBill.totalBillPkr;
  const suspectedOverbill = unitDiscrepancy > 10 || amountDiscrepancy > 600;
  const slabJumpTriggered = actualUnits <= 200 && billedUnits > 200 && isProtectedEligible;

  const complaintText = `Subject: Request for Bill Correction & Meter Reading Verification (${disco})

Dear ${disco} Sub-Divisional Officer (SDO),

My physical electricity meter shows ${actualUnits} kWh for this cycle (estimated payable bill: ${formatPkr(expectedBill.totalBillPkr)}), whereas the issued bill charges ${billedUnits} kWh (${formatPkr(billedAmount)}).${
    slabJumpTriggered
      ? ' This excess estimation incorrectly pushed my meter above the 200 kWh Protected slab threshold.'
      : ''
  }

Suspected overcharge: ${formatPkr(Math.max(0, amountDiscrepancy))} (${Math.max(0, unitDiscrepancy)} excess units).
Please verify the meter snapshot and issue a revised bill under the correct slab.

Generated via WattGuard Bill Auditor`;

  function handleLoadSampleOverbill() {
    const sampleUnits = Math.max(218, actualUnits + 34);
    setBilledUnits(sampleUnits);
    setBilledAmount(calculateLescoBill(sampleUnits, false).totalBillPkr + 1120);
  }

  async function handleCopyComplaint() {
    try {
      await navigator.clipboard.writeText(complaintText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = complaintText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  return (
    <section
      aria-label="AI paper bill overbilling auditor"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
            <FileSearch className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-medium text-slate-100">
              AI paper bill &amp; overbilling auditor
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Compare your paper {disco} bill against actual meter units to catch estimation errors
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLoadSampleOverbill}
          className="inline-flex min-h-[34px] cursor-pointer items-center rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
        >
          Test overbill case
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="audit-billed-units" className="block text-xs text-slate-400">
            Units charged on paper bill (kWh)
          </label>
          <input
            id="audit-billed-units"
            type="number"
            inputMode="numeric"
            min={0}
            value={billedUnits}
            onChange={(e) => setBilledUnits(Math.max(0, Number(e.target.value) || 0))}
            className="num mt-1 h-10 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-3 text-sm text-slate-100"
          />
        </div>
        <div>
          <label htmlFor="audit-billed-amount" className="block text-xs text-slate-400">
            Total payable on paper bill (PKR)
          </label>
          <input
            id="audit-billed-amount"
            type="number"
            inputMode="numeric"
            min={0}
            value={billedAmount}
            onChange={(e) => setBilledAmount(Math.max(0, Number(e.target.value) || 0))}
            className="num mt-1 h-10 w-full rounded-lg border border-white/[0.12] bg-[#070b0e] px-3 text-sm text-slate-100"
          />
        </div>
      </div>

      {/* Audit Verdict */}
      <div
        className={`mt-4 rounded-xl border p-4 ${
          suspectedOverbill
            ? 'border-rose-500/35 bg-rose-500/[0.08]'
            : 'border-emerald-500/30 bg-emerald-500/[0.08]'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            {suspectedOverbill ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" strokeWidth={1.75} />
            ) : (
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.75} />
            )}
            <div>
              <div
                className={`text-sm font-medium ${
                  suspectedOverbill ? 'text-rose-200' : 'text-emerald-200'
                }`}
              >
                {suspectedOverbill
                  ? `Suspected overbilling detected (+${formatPkr(Math.max(0, amountDiscrepancy))})`
                  : 'Bill matches expected tariff schedule'}
              </div>
              <p className="mt-0.5 text-xs text-slate-300">
                Actual meter units: <span className="num font-medium">{actualUnits} kWh</span> (est.{' '}
                <span className="num font-medium">{formatPkr(expectedBill.totalBillPkr)}</span>).{' '}
                {slabJumpTriggered
                  ? 'Warning: Excess units pushed your bill across the 200 kWh Protected cliff.'
                  : `Tariff estimate for ${billedUnits} kWh is ${formatPkr(expectedForBilledUnits.totalBillPkr)}.`}
              </p>
            </div>
          </div>
        </div>

        {suspectedOverbill ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
            <span className="text-xs text-slate-400">
              Ready-to-file {disco} SDO / Roshni Helpline (118) complaint draft
            </span>
            <button
              type="button"
              onClick={handleCopyComplaint}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/30"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Complaint copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy {disco} complaint letter
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
