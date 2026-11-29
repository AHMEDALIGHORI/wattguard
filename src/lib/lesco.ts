export type DiscoId = 'LESCO' | 'KE' | 'IESCO' | 'MEPCO' | 'FESCO' | 'GEPCO';

export interface DiscoProfile {
  id: DiscoId;
  name: string;
  city: string;
  peakWindow: string;
  peakRatePkr: number;
  offPeakRatePkr: number;
  tariffMultiplier: number;
}

export const DISCO_PROFILES: DiscoProfile[] = [
  {
    id: 'LESCO',
    name: 'LESCO',
    city: 'Lahore & Kasur',
    peakWindow: '6 PM – 10 PM',
    peakRatePkr: 48.0,
    offPeakRatePkr: 41.68,
    tariffMultiplier: 1.0,
  },
  {
    id: 'KE',
    name: 'K-Electric',
    city: 'Karachi',
    peakWindow: '6:30 PM – 10:30 PM',
    peakRatePkr: 49.5,
    offPeakRatePkr: 42.9,
    tariffMultiplier: 1.03,
  },
  {
    id: 'IESCO',
    name: 'IESCO',
    city: 'Islamabad & Rawalpindi',
    peakWindow: '6 PM – 10 PM',
    peakRatePkr: 48.0,
    offPeakRatePkr: 41.68,
    tariffMultiplier: 1.0,
  },
  {
    id: 'MEPCO',
    name: 'MEPCO',
    city: 'Multan & South Punjab',
    peakWindow: '6 PM – 10 PM',
    peakRatePkr: 48.0,
    offPeakRatePkr: 41.68,
    tariffMultiplier: 1.0,
  },
  {
    id: 'FESCO',
    name: 'FESCO',
    city: 'Faisalabad',
    peakWindow: '6 PM – 10 PM',
    peakRatePkr: 48.0,
    offPeakRatePkr: 41.68,
    tariffMultiplier: 1.0,
  },
  {
    id: 'GEPCO',
    name: 'GEPCO',
    city: 'Gujranwala & Sialkot',
    peakWindow: '6 PM – 10 PM',
    peakRatePkr: 48.0,
    offPeakRatePkr: 41.68,
    tariffMultiplier: 1.0,
  },
];

export type SlabCategory =
  | 'lifeline-50'
  | 'lifeline-100'
  | 'protected-100'
  | 'protected-200'
  | 'unprotected-100'
  | 'unprotected-200'
  | 'unprotected-300'
  | 'unprotected-400'
  | 'unprotected-500'
  | 'unprotected-600'
  | 'unprotected-700'
  | 'unprotected-700plus';

export interface SlabTier {
  id: SlabCategory;
  label: string;
  rangeText: string;
  minUnits: number;
  maxUnits: number;
  ratePkr: number;
  fixedChargePkr: number;
  isProtected: boolean;
  riskLevel: 'safe' | 'caution' | 'danger';
}

/**
 * LESCO Residential Single-Phase Tariff Reference (NEPRA / DISCO 2025–2026 schedule).
 * Note: Protected status applies when consumption stays <= 200 kWh for 6 consecutive months.
 * Crossing 200 kWh shifts the entire bill into unprotected slabs and increases fixed charges.
 */
export const LESCO_SLABS: SlabTier[] = [
  {
    id: 'lifeline-50',
    label: 'Life Line 1–50',
    rangeText: '1 to 50 kWh',
    minUnits: 0,
    maxUnits: 50,
    ratePkr: 3.95,
    fixedChargePkr: 0,
    isProtected: true,
    riskLevel: 'safe',
  },
  {
    id: 'lifeline-100',
    label: 'Life Line 51–100',
    rangeText: '51 to 100 kWh',
    minUnits: 51,
    maxUnits: 100,
    ratePkr: 7.74,
    fixedChargePkr: 0,
    isProtected: true,
    riskLevel: 'safe',
  },
  {
    id: 'protected-100',
    label: 'Protected 1–100',
    rangeText: '1 to 100 kWh',
    minUnits: 0,
    maxUnits: 100,
    ratePkr: 11.69,
    fixedChargePkr: 0,
    isProtected: true,
    riskLevel: 'safe',
  },
  {
    id: 'protected-200',
    label: 'Protected 101–200',
    rangeText: '101 to 200 kWh',
    minUnits: 101,
    maxUnits: 200,
    ratePkr: 14.16,
    fixedChargePkr: 0,
    isProtected: true,
    riskLevel: 'safe',
  },
  {
    id: 'unprotected-100',
    label: 'Unprotected 1–100',
    rangeText: '1 to 100 kWh',
    minUnits: 0,
    maxUnits: 100,
    ratePkr: 23.59,
    fixedChargePkr: 0,
    isProtected: false,
    riskLevel: 'caution',
  },
  {
    id: 'unprotected-200',
    label: 'Unprotected 101–200',
    rangeText: '101 to 200 kWh',
    minUnits: 101,
    maxUnits: 200,
    ratePkr: 30.07,
    fixedChargePkr: 0,
    isProtected: false,
    riskLevel: 'caution',
  },
  {
    id: 'unprotected-300',
    label: 'Slab 201–300',
    rangeText: '201 to 300 kWh',
    minUnits: 201,
    maxUnits: 300,
    ratePkr: 34.26,
    fixedChargePkr: 200,
    isProtected: false,
    riskLevel: 'danger',
  },
  {
    id: 'unprotected-400',
    label: 'Slab 301–400',
    rangeText: '301 to 400 kWh',
    minUnits: 301,
    maxUnits: 400,
    ratePkr: 39.15,
    fixedChargePkr: 400,
    isProtected: false,
    riskLevel: 'danger',
  },
  {
    id: 'unprotected-500',
    label: 'Slab 401–500',
    rangeText: '401 to 500 kWh',
    minUnits: 401,
    maxUnits: 500,
    ratePkr: 41.36,
    fixedChargePkr: 600,
    isProtected: false,
    riskLevel: 'danger',
  },
  {
    id: 'unprotected-600',
    label: 'Slab 501–600',
    rangeText: '501 to 600 kWh',
    minUnits: 501,
    maxUnits: 600,
    ratePkr: 42.78,
    fixedChargePkr: 800,
    isProtected: false,
    riskLevel: 'danger',
  },
  {
    id: 'unprotected-700',
    label: 'Slab 601–700',
    rangeText: '601 to 700 kWh',
    minUnits: 601,
    maxUnits: 700,
    ratePkr: 43.92,
    fixedChargePkr: 1000,
    isProtected: false,
    riskLevel: 'danger',
  },
  {
    id: 'unprotected-700plus',
    label: 'Above 700',
    rangeText: '701+ kWh',
    minUnits: 701,
    maxUnits: 99999,
    ratePkr: 48.84,
    fixedChargePkr: 1000,
    isProtected: false,
    riskLevel: 'danger',
  },
];

export interface BillBreakdown {
  units: number;
  slab: SlabTier;
  energyChargePkr: number;
  fixedChargePkr: number;
  electricityDutyPkr: number;
  gstPkr: number;
  tvFeePkr: number;
  totalBillPkr: number;
  effectiveUnitRatePkr: number;
}

export interface ApplianceItem {
  id: string;
  name: string;
  category: 'Cooling' | 'Kitchen & Water' | 'Room & Study';
  watts: number;
  quantity: number;
  currentHoursPerDay: number;
  targetHoursPerDay: number;
  maxHoursPerDay: number;
  note: string;
}

export interface MeterLogEntry {
  id: string;
  dayOfCycle: number;
  reading: number;
  dateLabel: string;
}

export interface CycleProjection {
  unitsUsedSoFar: number;
  daysElapsed: number;
  daysRemaining: number;
  billingCycleDays: number;
  dailyAverageUnits: number;
  projectedMonthEndUnits: number;
  simulatedMonthEndUnits: number;
  dailySavingsUnits: number;
  remainingCycleSavingsUnits: number;
  targetSlabUnits: number;
  safeDailyBudgetUnits: number;
  unitsLeftToTarget: number;
  projectedBill: BillBreakdown;
  simulatedBill: BillBreakdown;
  atTargetBill: BillBreakdown;
  justAboveTargetBill: BillBreakdown;
  cliffJumpPkr: number;
  monthlySavingsPkr: number;
  willCrossTarget: boolean;
  simulatedWillCrossTarget: boolean;
}

/**
 * Calculate estimated LESCO residential monthly bill for a given unit count.
 */
export function calculateLescoBill(
  rawUnits: number,
  isProtectedEligible: boolean = true
): BillBreakdown {
  const units = Math.max(0, Math.round(rawUnits));

  let slab: SlabTier;
  let energyCharge = 0;
  let isLifeline50 = false;

  if (units <= 50 && isProtectedEligible) {
    // NEPRA / KE / DISCO Life Line (<= 50 units): Rs 3.95/kWh, exempt from PTV fee
    slab = LESCO_SLABS[0];
    energyCharge = units * 3.95;
    isLifeline50 = true;
  } else if (units <= 200 && isProtectedEligible) {
    if (units <= 100) {
      slab = LESCO_SLABS[2];
      energyCharge = units * 11.69;
    } else {
      slab = LESCO_SLABS[3];
      energyCharge = 100 * 11.69 + (units - 100) * 14.16;
    }
  } else {
    // Unprotected progressive residential billing structure
    if (units <= 100) {
      slab = LESCO_SLABS[4];
      energyCharge = units * 23.59;
    } else if (units <= 200) {
      slab = LESCO_SLABS[5];
      energyCharge = 100 * 23.59 + (units - 100) * 30.07;
    } else if (units <= 300) {
      slab = LESCO_SLABS[6];
      energyCharge = 100 * 23.59 + 100 * 30.07 + (units - 200) * 34.26;
    } else if (units <= 400) {
      slab = LESCO_SLABS[7];
      energyCharge = 100 * 23.59 + 100 * 30.07 + 100 * 34.26 + (units - 300) * 39.15;
    } else if (units <= 500) {
      slab = LESCO_SLABS[8];
      energyCharge =
        100 * 23.59 + 100 * 30.07 + 100 * 34.26 + 100 * 39.15 + (units - 400) * 41.36;
    } else if (units <= 600) {
      slab = LESCO_SLABS[9];
      energyCharge =
        100 * 23.59 +
        100 * 30.07 +
        100 * 34.26 +
        100 * 39.15 +
        100 * 41.36 +
        (units - 500) * 42.78;
    } else if (units <= 700) {
      slab = LESCO_SLABS[10];
      energyCharge =
        100 * 23.59 +
        100 * 30.07 +
        100 * 34.26 +
        100 * 39.15 +
        100 * 41.36 +
        100 * 42.78 +
        (units - 600) * 43.92;
    } else {
      slab = LESCO_SLABS[11];
      energyCharge = units * 48.84;
    }
  }

  const fixedCharge = units > 0 ? slab.fixedChargePkr : 0;
  const electricityDuty = energyCharge * 0.015;
  const gst = (energyCharge + fixedCharge + electricityDuty) * 0.18;
  const tvFee = units > 0 && !isLifeline50 ? 35 : 0;
  const totalBill = Math.round(energyCharge + fixedCharge + electricityDuty + gst + tvFee);

  return {
    units,
    slab,
    energyChargePkr: Math.round(energyCharge),
    fixedChargePkr: fixedCharge,
    electricityDutyPkr: Math.round(electricityDuty),
    gstPkr: Math.round(gst),
    tvFeePkr: tvFee,
    totalBillPkr: totalBill,
    effectiveUnitRatePkr: units > 0 ? Number((totalBill / units).toFixed(1)) : 0,
  };
}

export function computeCycleProjection(params: {
  previousReading: number;
  currentReading: number;
  daysElapsed: number;
  billingCycleDays: number;
  targetSlabUnits: number;
  isProtectedEligible: boolean;
  appliances: ApplianceItem[];
}): CycleProjection {
  const billingCycleDays = Math.max(15, Math.min(35, Math.round(params.billingCycleDays)));
  const daysElapsed = Math.max(1, Math.min(billingCycleDays, Math.round(params.daysElapsed)));
  const daysRemaining = Math.max(0, billingCycleDays - daysElapsed);
  const unitsUsedSoFar = Math.max(0, Math.round(params.currentReading - params.previousReading));
  const dailyAverageUnits = unitsUsedSoFar / daysElapsed;
  const projectedMonthEndUnits = Math.round(
    unitsUsedSoFar + dailyAverageUnits * daysRemaining
  );

  // Calculate daily kWh saved from appliance adjustments
  const dailySavingsUnits = params.appliances.reduce((sum, item) => {
    const deltaHours = item.currentHoursPerDay - item.targetHoursPerDay;
    const kwhPerDay = (item.watts * item.quantity * deltaHours) / 1000;
    return sum + kwhPerDay;
  }, 0);

  const remainingCycleSavingsUnits = dailySavingsUnits * daysRemaining;
  const simulatedMonthEndUnits = Math.max(
    unitsUsedSoFar,
    Math.round(projectedMonthEndUnits - remainingCycleSavingsUnits)
  );

  const targetSlabUnits = params.targetSlabUnits;
  const unitsLeftToTarget = targetSlabUnits - unitsUsedSoFar;
  const safeDailyBudgetUnits =
    daysRemaining > 0 ? Math.max(0, unitsLeftToTarget / daysRemaining) : 0;

  const projectedBill = calculateLescoBill(
    projectedMonthEndUnits,
    params.isProtectedEligible
  );
  const simulatedBill = calculateLescoBill(
    simulatedMonthEndUnits,
    params.isProtectedEligible
  );
  const atTargetBill = calculateLescoBill(targetSlabUnits, params.isProtectedEligible);
  const justAboveTargetBill = calculateLescoBill(
    targetSlabUnits + 1,
    params.isProtectedEligible
  );

  const cliffJumpPkr = Math.max(0, justAboveTargetBill.totalBillPkr - atTargetBill.totalBillPkr);
  const monthlySavingsPkr = projectedBill.totalBillPkr - simulatedBill.totalBillPkr;

  return {
    unitsUsedSoFar,
    daysElapsed,
    daysRemaining,
    billingCycleDays,
    dailyAverageUnits,
    projectedMonthEndUnits,
    simulatedMonthEndUnits,
    dailySavingsUnits,
    remainingCycleSavingsUnits,
    targetSlabUnits,
    safeDailyBudgetUnits,
    unitsLeftToTarget,
    projectedBill,
    simulatedBill,
    atTargetBill,
    justAboveTargetBill,
    cliffJumpPkr,
    monthlySavingsPkr,
    willCrossTarget: projectedMonthEndUnits > targetSlabUnits,
    simulatedWillCrossTarget: simulatedMonthEndUnits > targetSlabUnits,
  };
}

export function formatPkr(amount: number): string {
  const abs = Math.abs(Math.round(amount));
  const formatted = abs.toLocaleString('en-PK');
  return amount < 0 ? `-Rs\u00A0${formatted}` : `Rs\u00A0${formatted}`;
}

export function formatUnits(units: number, decimals: number = 0): string {
  const val = decimals > 0 ? units.toFixed(decimals) : Math.round(units).toString();
  return `${val}\u00A0kWh`;
}

export function buildWhatsAppPlan(
  householdName: string,
  projection: CycleProjection,
  appliances: ApplianceItem[]
): string {
  const changes = appliances
    .map((a) => {
      const diff = a.currentHoursPerDay - a.targetHoursPerDay;
      if (Math.abs(diff) < 0.25) return null;
      const kwhDay = (a.watts * a.quantity * diff) / 1000;
      const direction = diff > 0 ? `cut by ${diff.toFixed(1)} h/day` : `add ${Math.abs(diff).toFixed(1)} h/day`;
      return `- ${a.name}: ${direction} (${kwhDay > 0 ? '-' : '+'}${Math.abs(kwhDay).toFixed(1)} kWh/day)`;
    })
    .filter(Boolean);

  const lines = [
    `WattGuard LESCO Plan — ${householdName}`,
    `Day ${projection.daysElapsed} of ${projection.billingCycleDays} (${projection.daysRemaining} days left)`,
    ``,
    `Used so far: ${projection.unitsUsedSoFar} kWh (${projection.dailyAverageUnits.toFixed(1)} kWh/day)`,
    `Current pace: ${projection.projectedMonthEndUnits} kWh (~${formatPkr(projection.projectedBill.totalBillPkr)})`,
    `Target cap: ${projection.targetSlabUnits} kWh (safe budget: ${projection.safeDailyBudgetUnits.toFixed(1)} kWh/day)`,
  ];

  if (changes.length > 0) {
    lines.push(``);
    lines.push(`Agreed daily adjustments:`);
    lines.push(...(changes as string[]));
    lines.push(``);
    lines.push(
      `New projected bill: ${projection.simulatedMonthEndUnits} kWh (~${formatPkr(projection.simulatedBill.totalBillPkr)})`
    );
    if (projection.monthlySavingsPkr > 0) {
      lines.push(`Estimated saving this cycle: ${formatPkr(projection.monthlySavingsPkr)}`);
    }
  } else {
    lines.push(``);
    lines.push(
      projection.willCrossTarget
        ? `Action needed: reduce daily usage by ${Math.max(0, projection.dailyAverageUnits - projection.safeDailyBudgetUnits).toFixed(1)} kWh/day to avoid crossing ${projection.targetSlabUnits} kWh.`
        : `On track to stay under ${projection.targetSlabUnits} kWh.`
    );
  }

  return lines.join('\n');
}
