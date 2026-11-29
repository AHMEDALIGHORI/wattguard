import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  Copy,
  FileSearch,
  Loader2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { calculateLescoBill, formatPkr, type DiscoId } from '../lib/lesco';
import {
  extractTextFromPdfFile,
  parsePakistaniBillText,
  type ParsedBillData,
} from '../lib/billParser';

interface AIBillAuditorProps {
  disco: DiscoId;
  actualUnits: number;
  isProtectedEligible: boolean;
  onApplyParsedBill?: (bill: ParsedBillData) => void;
}

export function AIBillAuditor({
  disco,
  actualUnits,
  isProtectedEligible,
  onApplyParsedBill,
}: AIBillAuditorProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [billedUnits, setBilledUnits] = useState<number>(Math.max(214, actualUnits + 28));
  const [billedAmount, setBilledAmount] = useState<number>(
    calculateLescoBill(Math.max(214, actualUnits + 28), false).totalBillPkr + 950
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [parsedBill, setParsedBill] = useState<ParsedBillData | null>(null);
  const [copied, setCopied] = useState(false);

  const activeDisco = parsedBill?.disco || disco;
  const auditUnits = parsedBill ? parsedBill.billedUnits : actualUnits;
  const expectedBill = calculateLescoBill(auditUnits, isProtectedEligible || auditUnits <= 200);
  const expectedForBilledUnits = calculateLescoBill(
    billedUnits,
    isProtectedEligible || billedUnits <= 200
  );

  const unitDiscrepancy = parsedBill ? 0 : billedUnits - actualUnits;
  const amountDiscrepancy = billedAmount - expectedForBilledUnits.totalBillPkr;
  const isDetectionMode = parsedBill?.chargeMode === 'DET';
  const suspectedOverbill =
    (!parsedBill && (unitDiscrepancy > 10 || billedAmount - expectedBill.totalBillPkr > 600)) ||
    (Boolean(parsedBill) && amountDiscrepancy > 250);
  const slabJumpTriggered = !parsedBill && actualUnits <= 200 && billedUnits > 200 && isProtectedEligible;

  async function handleBillUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError('');

    try {
      if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
        const rawText = await extractTextFromPdfFile(file);
        const localParsed = parsePakistaniBillText(rawText);

        // Also enrich via Cloudflare Worker AI if any field is missing
        let finalBill = localParsed;
        if (localParsed.billedUnits === 0 || localParsed.billedAmountPkr === 0) {
          try {
            const res = await fetch('/api/ai/scan-bill', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ billText: rawText }),
            });
            if (res.ok) {
              const aiData = (await res.json()) as Partial<ParsedBillData>;
              finalBill = {
                ...localParsed,
                disco: (aiData.disco as DiscoId) || localParsed.disco,
                billedUnits: aiData.billedUnits || localParsed.billedUnits,
                billedAmountPkr: aiData.billedAmountPkr || localParsed.billedAmountPkr,
                previousReading: aiData.previousReading ?? localParsed.previousReading,
                currentReading: aiData.currentReading ?? localParsed.currentReading,
                tariffNote: aiData.tariffNote || localParsed.tariffNote,
                chargeMode: aiData.chargeMode || localParsed.chargeMode,
                source: 'pdf-text-ai',
              };
            }
          } catch {
            // Keep local parser result
          }
        }

        if (finalBill.billedUnits <= 0 && finalBill.billedAmountPkr <= 0) {
          setUploadError('Could not read units or amount from this PDF. Try a clear image or enter values below.');
        } else {
          setParsedBill(finalBill);
          setBilledUnits(finalBill.billedUnits);
          setBilledAmount(finalBill.billedAmountPkr);
        }
      } else if (file.type.startsWith('image/')) {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        const res = await fetch('/api/ai/scan-bill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageBase64: base64, mimeType: file.type }),
        });
        if (!res.ok) throw new Error('Vision API could not parse bill image');
        const aiData = (await res.json()) as ParsedBillData;
        setParsedBill(aiData);
        if (aiData.billedUnits > 0) setBilledUnits(aiData.billedUnits);
        if (aiData.billedAmountPkr > 0) setBilledAmount(aiData.billedAmountPkr);
      } else {
        setUploadError('Please upload a PDF E-Bill (.pdf) or bill photo (.png, .jpg).');
      }
    } catch {
      setUploadError('Unable to read that file automatically. Please enter units and amount below.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  const complaintText = `Subject: Request for Bill Correction & Meter Reading Verification (${activeDisco})

Dear ${activeDisco} Sub-Divisional Officer (SDO),

My electricity bill charges ${billedUnits} kWh (${formatPkr(billedAmount)})${
    isDetectionMode ? ' under Energy Detection (DET) mode while physical meter readings did not advance' : ''
  }. Expected tariff calculation for ${auditUnits} kWh is ${formatPkr(expectedBill.totalBillPkr)}.${
    slabJumpTriggered
      ? ' This excess estimation incorrectly pushed my meter above the 200 kWh Protected slab threshold.'
      : ''
  }

Please verify the physical meter snapshot and issue a revised bill under the correct slab.

Generated via WattGuard Bill Auditor`;

  function handleLoadSampleOverbill() {
    setParsedBill(null);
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
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.05)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
            <FileSearch className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-medium text-slate-100">
              AI bill upload &amp; overbilling auditor
            </h2>
            <p className="mt-0.5 text-sm text-slate-400">
              Upload any Pakistani PDF E-Bill or bill photo (KE, LESCO, IESCO, MEPCO) to audit tariff math
            </p>
          </div>
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/pdf,image/*"
        onChange={handleBillUpload}
        className="hidden"
        aria-label="Upload PDF E-Bill or bill photo"
      />

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-2 text-sm font-semibold text-slate-950 transition-opacity hover:opacity-90 disabled:opacity-55"
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          )}
          {uploading ? 'Reading bill…' : 'Upload PDF / Photo Bill'}
        </button>

        <button
          type="button"
          onClick={handleLoadSampleOverbill}
          className="inline-flex min-h-[38px] cursor-pointer items-center rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/[0.08]"
        >
          Test overbill case
        </button>
      </div>

      {uploadError ? <p className="mt-2 text-xs text-rose-400">{uploadError}</p> : null}

      {/* Extracted PDF/Photo bill summary strip */}
      {parsedBill ? (
        <div className="mt-4 rounded-xl bg-[#070b0e]/85 p-3.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="num rounded bg-emerald-500/15 px-2 py-0.5 font-medium text-emerald-300">
                {parsedBill.disco}
              </span>
              <span className="text-slate-200 font-medium">{parsedBill.tariffNote}</span>
              {parsedBill.chargeMode ? (
                <span className="num rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
                  Mode: {parsedBill.chargeMode}
                </span>
              ) : null}
            </div>
            {onApplyParsedBill ? (
              <button
                type="button"
                onClick={() => onApplyParsedBill(parsedBill)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
              >
                Load into dashboard
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
          {parsedBill.previousReading !== undefined && parsedBill.currentReading !== undefined ? (
            <div className="num mt-2 text-slate-400">
              Meter readings on bill: {parsedBill.previousReading} → {parsedBill.currentReading} kWh
              {parsedBill.dueDate ? ` · Due: ${parsedBill.dueDate}` : ''}
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="audit-billed-units" className="block text-xs text-slate-400">
            Units charged on bill (kWh)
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
            Total payable on bill (PKR)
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
        className={`mt-4 rounded-xl p-4 ${
          suspectedOverbill
            ? 'bg-rose-500/[0.10]'
            : isDetectionMode
              ? 'bg-amber-500/[0.10]'
              : 'bg-emerald-500/[0.10]'
        }`}
      >
        <div className="flex items-start gap-2.5">
          {suspectedOverbill ? (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" strokeWidth={1.75} />
          ) : isDetectionMode ? (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" strokeWidth={1.75} />
          ) : (
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.75} />
          )}
          <div>
            <div
              className={`text-sm font-medium ${
                suspectedOverbill
                  ? 'text-rose-200'
                  : isDetectionMode
                    ? 'text-amber-200'
                    : 'text-emerald-200'
              }`}
            >
              {suspectedOverbill
                ? `Suspected overbilling detected (+${formatPkr(Math.max(0, billedAmount - expectedForBilledUnits.totalBillPkr))})`
                : isDetectionMode
                  ? `Tariff math is accurate (${formatPkr(expectedForBilledUnits.totalBillPkr)}), but billed under Energy Detection (DET)`
                  : `Bill matches expected ${expectedForBilledUnits.slab.label} tariff (${formatPkr(expectedForBilledUnits.totalBillPkr)})`}
            </div>
            <p className="mt-0.5 text-xs text-slate-300">
              {expectedForBilledUnits.slab.label}:{' '}
              <span className="num font-medium">{billedUnits} kWh</span> → Energy{' '}
              <span className="num">{formatPkr(expectedForBilledUnits.energyChargePkr)}</span> + ED{' '}
              <span className="num">{formatPkr(expectedForBilledUnits.electricityDutyPkr)}</span> + GST{' '}
              <span className="num">{formatPkr(expectedForBilledUnits.gstPkr)}</span> ={' '}
              <span className="num font-medium text-slate-100">
                {formatPkr(expectedForBilledUnits.totalBillPkr)}
              </span>
              {isDetectionMode
                ? '. Note: Physical readings did not change (DET mode)—verify meter health with your DISCO.'
                : '.'}
            </p>
          </div>
        </div>

        {suspectedOverbill || isDetectionMode ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
            <span className="text-xs text-slate-400">
              Ready-to-file {activeDisco} SDO / Helpline (118) verification draft
            </span>
            <button
              type="button"
              onClick={handleCopyComplaint}
              className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-white/[0.14]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Draft copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy {activeDisco} complaint draft
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
