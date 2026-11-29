import type { ApplianceItem, CycleProjection } from './lesco';
import { formatPkr } from './lesco';

export type Lang = 'en' | 'ur';

export const COPY = {
  en: {
    brandSub: 'Pakistan Slab Planner',
    heroTitle: 'Spot the 200-unit electricity cliff before your bill arrives',
    heroSub:
      'Enter or scan your meter reading to project your monthly Pakistan electricity bill and test exact daily appliance cutbacks.',
    meterReadingLabel: 'Meter reading',
    plannedBill: 'Planned month-end bill',
    projectedBill: 'Projected month-end bill',
    perPerson: 'per person',
    usedSoFar: 'Used so far',
    unchangedPace: 'Unchanged pace',
    safeDailyBudget: 'Safe daily budget',
    planSaving: 'Estimated plan saving',
    cliffJump: '201 kWh cliff jump',
    shareTitle: 'Share plan with roommates or family',
    shareSub: 'Copy this summary straight into your flat or family WhatsApp group',
    copyText: 'Copy text',
    copied: 'Copied',
    whatsapp: 'WhatsApp',
    signIn: 'Sign in',
    syncCloud: 'Save to cloud',
    synced: 'Synced',
    syncing: 'Syncing…',
    choosePreset: 'Select Lahore sample',
  },
  ur: {
    brandSub: 'پاکستان سلیب پلانر',
    heroTitle: 'بل آنے سے پہلے 200 یونٹ بجلی سلیب کلف سے بچیں',
    heroSub:
      'اپنے میٹر کی ریڈنگ درج کریں یا تصویر اسکین کریں، ماہانہ بل کا اندازہ دیکھیں اور روزانہ بجلی بچانے کا پلان بنائیں۔',
    meterReadingLabel: 'میٹر ریڈنگ',
    plannedBill: 'پلان کے بعد متوقع بل',
    projectedBill: 'موجودہ رفتار سے متوقع بل',
    perPerson: 'فی فرد',
    usedSoFar: 'اب تک استعمال شدہ یونٹس',
    unchangedPace: 'موجودہ رفتار پر ماہانہ یونٹس',
    safeDailyBudget: 'محفوظ روزانہ بجٹ',
    planSaving: 'پلان سے متوقع بچت',
    cliffJump: '201 یونٹ پر بل کا اضافہ',
    shareTitle: 'روم میٹس یا فیملی کے ساتھ پلان شیئر کریں',
    shareSub: 'یہ خلاصہ سیدھا اپنے واٹس ایپ گروپ میں کاپی یا شیئر کریں',
    copyText: 'ٹیکسٹ کاپی کریں',
    copied: 'کاپی ہو گیا',
    whatsapp: 'واٹس ایپ',
    signIn: 'سائن ان',
    syncCloud: 'کلاؤڈ میں محفوظ کریں',
    synced: 'محفوظ ہو گیا',
    syncing: 'محفوظ ہو رہا ہے…',
    choosePreset: 'لاہور نمونہ منتخب کریں',
  },
} as const;

export function buildLocalizedWhatsAppPlan(
  lang: Lang,
  householdName: string,
  projection: CycleProjection,
  appliances: ApplianceItem[],
  roommateCount: number
): string {
  const split = Math.max(1, roommateCount);
  const perPersonPlanned = Math.round(projection.simulatedBill.totalBillPkr / split);

  if (lang === 'ur') {
    const changes = appliances
      .map((a) => {
        const diff = a.currentHoursPerDay - a.targetHoursPerDay;
        if (Math.abs(diff) < 0.25) return null;
        const kwhDay = (a.watts * a.quantity * diff) / 1000;
        const action =
          diff > 0
            ? `روزانہ ${diff.toFixed(1)} گھنٹے کم چلائیں`
            : `روزانہ ${Math.abs(diff).toFixed(1)} گھنٹے زیادہ`;
        return `- ${a.name}: ${action} (${kwhDay > 0 ? '-' : '+'}${Math.abs(kwhDay).toFixed(1)} kWh/دن)`;
      })
      .filter(Boolean);

    const lines = [
      `WattGuard لیسکو بچت پلان — ${householdName}`,
      `دن ${projection.daysElapsed} از ${projection.billingCycleDays} (باقی ${projection.daysRemaining} دن)`,
      ``,
      `اب تک استعمال: ${projection.unitsUsedSoFar} kWh (${projection.dailyAverageUnits.toFixed(1)} kWh/دن)`,
      `موجودہ رفتار: ${projection.projectedMonthEndUnits} kWh (~${formatPkr(projection.projectedBill.totalBillPkr)})`,
      `ہدف سلیب: ${projection.targetSlabUnits} kWh (محفوظ روزانہ بجٹ: ${projection.safeDailyBudgetUnits.toFixed(1)} kWh/دن)`,
    ];

    if (changes.length > 0) {
      lines.push(``);
      lines.push(`روزانہ طے شدہ تبدیلیاں:`);
      lines.push(...(changes as string[]));
      lines.push(``);
      lines.push(
        `نیا متوقع بل: ${projection.simulatedMonthEndUnits} kWh (~${formatPkr(projection.simulatedBill.totalBillPkr)})`
      );
      if (projection.monthlySavingsPkr > 0) {
        lines.push(`اس ماہ کی متوقع بچت: ${formatPkr(projection.monthlySavingsPkr)}`);
      }
    }

    if (split > 1) {
      lines.push(`فی فرد حصہ (${split} افراد): ~${formatPkr(perPersonPlanned)}`);
    }

    return lines.join('\n');
  }

  // English version with optional roommate split
  const changes = appliances
    .map((a) => {
      const diff = a.currentHoursPerDay - a.targetHoursPerDay;
      if (Math.abs(diff) < 0.25) return null;
      const kwhDay = (a.watts * a.quantity * diff) / 1000;
      const direction =
        diff > 0
          ? `cut by ${diff.toFixed(1)} h/day`
          : `add ${Math.abs(diff).toFixed(1)} h/day`;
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

  if (split > 1) {
    lines.push(`Split (${split} roommates): ~${formatPkr(perPersonPlanned)} each`);
  }

  return lines.join('\n');
}
