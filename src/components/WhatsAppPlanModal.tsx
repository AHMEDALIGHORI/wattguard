import { useState } from 'react';
import { Check, Copy, Send } from 'lucide-react';
import type { ApplianceItem, CycleProjection } from '../lib/lesco';
import { buildLocalizedWhatsAppPlan, COPY, type Lang } from '../lib/i18n';

interface WhatsAppExportProps {
  lang: Lang;
  householdName: string;
  projection: CycleProjection;
  appliances: ApplianceItem[];
  roommateCount: number;
}

export function WhatsAppExport({
  lang,
  householdName,
  projection,
  appliances,
  roommateCount,
}: WhatsAppExportProps) {
  const [copied, setCopied] = useState(false);
  const t = COPY[lang];

  const planText = buildLocalizedWhatsAppPlan(
    lang,
    householdName,
    projection,
    appliances,
    roommateCount
  );
  const waHref = `https://wa.me/?text=${encodeURIComponent(planText)}`;

  async function handleCopy() {
    let success = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(planText);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = planText;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  }

  return (
    <section
      aria-label="Shareable WhatsApp energy plan"
      className="rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#111921] to-[#0c1218] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-medium text-slate-100">{t.shareTitle}</h2>
          <p className="mt-0.5 text-sm text-slate-400">{t.shareSub}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-sm font-medium text-slate-100 transition-colors duration-150 hover:bg-white/[0.09]"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.75} />
                {t.copied}
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 shrink-0 text-slate-300" strokeWidth={1.5} />
                {t.copyText}
              </>
            )}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-400 px-3.5 py-2 text-sm font-semibold text-slate-950 transition-opacity duration-150 hover:opacity-90"
          >
            <Send className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            {t.whatsapp}
          </a>
        </div>
      </div>

      <pre
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
        className="num mt-4 overflow-x-auto whitespace-pre-wrap rounded-xl border border-white/[0.06] bg-[#070b0e] p-4 text-xs leading-relaxed text-slate-300"
      >
        {planText}
      </pre>
    </section>
  );
}
