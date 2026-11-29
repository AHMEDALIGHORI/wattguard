import type { DiscoId } from './lesco';

export interface ParsedBillData {
  disco: DiscoId;
  customerName?: string;
  previousReading?: number;
  currentReading?: number;
  billedUnits: number;
  billedAmountPkr: number;
  tariffNote: string;
  chargeMode?: string;
  dueDate?: string;
  source: 'pdf-text-ai' | 'vision-ai' | 'pdf-parser';
}

/**
 * Extract raw text from page 1 of a PDF file in the browser using pdfjs-dist.
 */
export async function extractTextFromPdfFile(file: File): Promise<string> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();

  const arrayBuffer = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const page = await doc.getPage(1);
  const content = await page.getTextContent();
  const strings = content.items
    .map((item) => ('str' in item ? item.str : ''))
    .filter(Boolean);
  return strings.join(' ');
}

/**
 * Parse structured fields from Pakistani electricity E-Bill text (KE, LESCO, IESCO, MEPCO, FESCO, GEPCO).
 */
export function parsePakistaniBillText(rawText: string): ParsedBillData {
  const text = rawText.replace(/\s+/g, ' ').trim();
  const upper = text.toUpperCase();

  // Detect DISCO
  let disco: DiscoId = 'LESCO';
  if (upper.includes('K-ELECTRIC') || upper.includes('KE.COM.PK') || upper.includes('KE NTN') || /\bKE\b/.test(upper)) {
    disco = 'KE';
  } else if (upper.includes('IESCO')) {
    disco = 'IESCO';
  } else if (upper.includes('MEPCO')) {
    disco = 'MEPCO';
  } else if (upper.includes('FESCO')) {
    disco = 'FESCO';
  } else if (upper.includes('GEPCO')) {
    disco = 'GEPCO';
  }

  // Detect units: "20 units =", "Variable Upto 50 Units (Life Line) 20", "Units Consumed 184", "Energy Detection 20.01"
  let billedUnits = 0;
  const unitsPatterns = [
    /(\d{1,4})\s*units\s*=/i,
    /Variable\s+Upto\s+50\s+Units[^0-9]*(\d{1,4})/i,
    /Energy\s+Detection\s+(\d{1,4}(?:\.\d+)?)/i,
    /Units\s+(?:Consumed|Billed|Charged)\s*[:\-]?\s*(\d{1,4})/i,
    /Total\s+Units\s*[:\-]?\s*(\d{1,4})/i,
  ];
  for (const rx of unitsPatterns) {
    const m = text.match(rx);
    if (m && Number(m[1]) > 0) {
      billedUnits = Math.round(Number(m[1]));
      break;
    }
  }

  // Detect payable amount: "Amount Payable within Due Date 95", "Amount Due ... Rs. 95", "Current Bill Amount 94.62", "20 units = Rs.94.62"
  let billedAmountPkr = 0;
  const amountPatterns = [
    /Amount\s+Payable\s+within\s+Due\s+Date\s*(?:Rs\.?)?\s*([\d,]+(?:\.\d+)?)/i,
    /Current\s+Bill\s+Amount\s*(?:Rs\.?)?\s*([\d,]+(?:\.\d+)?)/i,
    /units\s*=\s*Rs\.?\s*([\d,]+(?:\.\d+)?)/i,
    /Amount\s+Due[^0-9]{0,20}(?:Rs\.?)?\s*([\d,]+(?:\.\d+)?)/i,
    /Payable\s+Within\s+Due\s+Date\s*(?:Rs\.?)?\s*([\d,]+(?:\.\d+)?)/i,
  ];
  for (const rx of amountPatterns) {
    const m = text.match(rx);
    if (m) {
      const val = Number(m[1].replace(/,/g, ''));
      if (Number.isFinite(val) && val > 0) {
        billedAmountPkr = Math.round(val);
        break;
      }
    }
  }

  // Detect previous & current meter readings: "Energy 268 268 0"
  let previousReading: number | undefined;
  let currentReading: number | undefined;
  const readingMatch = text.match(/Energy\s+(\d{2,6})\s+(\d{2,6})\s+\d+/i);
  if (readingMatch) {
    previousReading = Number(readingMatch[1]);
    currentReading = Number(readingMatch[2]);
    if (billedUnits === 0 && currentReading > previousReading) {
      billedUnits = currentReading - previousReading;
    }
  }

  // Detect charge mode (e.g. DET = Energy Detection / Estimated)
  let chargeMode: string | undefined;
  const modeMatch = text.match(/Bill\s+Charge\s+Mode\s*:\s*([A-Z]+)/i);
  if (modeMatch) {
    chargeMode = modeMatch[1].toUpperCase();
  }

  // Detect due date
  let dueDate: string | undefined;
  const dueMatch = text.match(/(\d{1,2}(?:st|nd|rd|th)?[-\s]+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[-\s]+\d{2,4})/i);
  if (dueMatch) {
    dueDate = dueMatch[1];
  }

  // Detect tariff note
  let tariffNote = 'Residential A1-R';
  if (upper.includes('LIFE LINE') || upper.includes('LIFELINE')) {
    tariffNote = 'Life Line (Upto 50 Units @ Rs 3.95)';
  } else if (upper.includes('PROTECTED')) {
    tariffNote = 'Protected Residential';
  }

  return {
    disco,
    previousReading,
    currentReading,
    billedUnits,
    billedAmountPkr,
    tariffNote,
    chargeMode,
    dueDate,
    source: 'pdf-parser',
  };
}
