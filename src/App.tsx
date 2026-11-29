import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Gauge, Globe, ScanLine, Sun, Zap } from 'lucide-react';
import {
  computeCycleProjection,
  DISCO_PROFILES,
  formatPkr,
  type ApplianceItem,
  type DiscoId,
  type MeterLogEntry,
} from './lib/lesco';
import { HOUSEHOLD_PRESETS, type HouseholdPreset } from './lib/presets';
import { COPY, type Lang } from './lib/i18n';
import type { CloudMeterPayload } from './lib/supabase';
import { MeterCounter } from './components/MeterCounter';
import { SlabCliffGauge } from './components/SlabCliffGauge';
import { PaceChart } from './components/PaceChart';
import { ApplianceSimulator } from './components/ApplianceSimulator';
import { MeterInputPanel } from './components/MeterInputPanel';
import { BillBreakdownTable } from './components/BillBreakdownTable';
import { WhatsAppExport } from './components/WhatsAppPlanModal';
import { ProtectedShield } from './components/ProtectedShield';
import { AIMeterScanner } from './components/AIMeterScanner';
import { AICutbackCoach } from './components/AICutbackCoach';
import { AIBillAuditor } from './components/AIBillAuditor';
import { VoiceAssistant } from './components/VoiceAssistant';
import { SolarUpsSimulator } from './components/SolarUpsSimulator';
import { TouScheduler } from './components/TouScheduler';
import { EnergyReportCard } from './components/EnergyReportCard';
import { AuthControls } from './components/AuthControls';

const EnergyMeter3D = lazy(() =>
  import('./components/EnergyMeter3D').then((m) => ({ default: m.EnergyMeter3D }))
);

type WorkspaceTab = 'overview' | 'ai' | 'solar';

interface AppState {
  activePresetId: string;
  disco: DiscoId;
  householdName: string;
  previousReading: number;
  currentReading: number;
  daysElapsed: number;
  billingCycleDays: number;
  targetSlabUnits: number;
  isProtectedEligible: boolean;
  roommateCount: number;
  appliances: ApplianceItem[];
  meterLog: MeterLogEntry[];
  sixMonthHistory: number[];
}

const STORAGE_KEY = 'wattguard_state_v3';

function defaultHistoryForPreset(preset: HouseholdPreset): number[] {
  if (preset.id === 'johar-family') return [285, 310, 294, 340, 322, 305];
  if (preset.id === 'hostel-room') return [82, 91, 88, 95, 84, 89];
  return [168, 182, 175, 191, 184, 179];
}

function defaultRoommatesForPreset(preset: HouseholdPreset): number {
  if (preset.id === 'comsats-flat') return 4;
  if (preset.id === 'hostel-room') return 2;
  return 1;
}

function stateFromPreset(preset: HouseholdPreset, disco: DiscoId = 'LESCO'): AppState {
  return {
    activePresetId: preset.id,
    disco,
    householdName: preset.name,
    previousReading: preset.previousReading,
    currentReading: preset.currentReading,
    daysElapsed: preset.daysElapsed,
    billingCycleDays: preset.billingCycleDays,
    targetSlabUnits: preset.targetSlabUnits,
    isProtectedEligible: preset.isProtectedEligible,
    roommateCount: defaultRoommatesForPreset(preset),
    appliances: preset.appliances.map((a) => ({ ...a })),
    meterLog: preset.meterLog.map((m) => ({ ...m })),
    sixMonthHistory: defaultHistoryForPreset(preset),
  };
}

function loadInitialState(): AppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && Array.isArray(parsed.appliances) && typeof parsed.currentReading === 'number') {
        return {
          ...stateFromPreset(HOUSEHOLD_PRESETS[0]),
          ...parsed,
          disco: parsed.disco || 'LESCO',
          sixMonthHistory:
            Array.isArray(parsed.sixMonthHistory) && parsed.sixMonthHistory.length === 6
              ? parsed.sixMonthHistory
              : defaultHistoryForPreset(HOUSEHOLD_PRESETS[0]),
          roommateCount: parsed.roommateCount || 1,
        };
      }
    }
  } catch {
    // Fallback to default Lahore preset
  }
  return stateFromPreset(HOUSEHOLD_PRESETS[0]);
}

export function App({ hasClerk = false }: { hasClerk?: boolean }) {
  const [state, setState] = useState<AppState>(() => loadInitialState());
  const [lang, setLang] = useState<Lang>('en');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const t = COPY[lang];

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const projection = useMemo(
    () =>
      computeCycleProjection({
        previousReading: state.previousReading,
        currentReading: state.currentReading,
        daysElapsed: state.daysElapsed,
        billingCycleDays: state.billingCycleDays,
        targetSlabUnits: state.targetSlabUnits,
        isProtectedEligible: state.isProtectedEligible,
        appliances: state.appliances,
      }),
    [state]
  );

  const handleHydrateFromCloud = useCallback((cloud: CloudMeterPayload) => {
    setState((prev) => ({
      ...prev,
      activePresetId: 'cloud-saved',
      householdName: cloud.household_name,
      previousReading: cloud.previous_reading,
      currentReading: cloud.current_reading,
      daysElapsed: cloud.days_elapsed,
      billingCycleDays: cloud.billing_cycle_days,
      targetSlabUnits: cloud.target_slab_units,
      isProtectedEligible: cloud.is_protected_eligible,
      roommateCount: cloud.roommate_count || 1,
      appliances: Array.isArray(cloud.appliances) && cloud.appliances.length > 0 ? cloud.appliances : prev.appliances,
      meterLog: Array.isArray(cloud.meter_log) ? cloud.meter_log : prev.meterLog,
      sixMonthHistory:
        Array.isArray(cloud.six_month_history) && cloud.six_month_history.length === 6
          ? cloud.six_month_history
          : prev.sixMonthHistory,
    }));
  }, []);

  function handleSelectPreset(preset: HouseholdPreset) {
    setState((prev) => stateFromPreset(preset, prev.disco));
  }

  function handleUpdateTargetHours(id: string, hours: number) {
    setState((prev) => ({
      ...prev,
      appliances: prev.appliances.map((item) =>
        item.id === id ? { ...item, targetHoursPerDay: hours } : item
      ),
    }));
  }

  function handleAddAppliance(item: ApplianceItem) {
    setState((prev) => ({
      ...prev,
      appliances: [...prev.appliances, item],
    }));
  }

  function handleRemoveAppliance(id: string) {
    setState((prev) => ({
      ...prev,
      appliances: prev.appliances.filter((a) => a.id !== id),
    }));
  }

  function handleResetPlan() {
    setState((prev) => ({
      ...prev,
      appliances: prev.appliances.map((item) => ({
        ...item,
        targetHoursPerDay: item.currentHoursPerDay,
      })),
    }));
  }

  function handleAutoFit() {
    setState((prev) => {
      const daysRemaining = Math.max(1, prev.billingCycleDays - prev.daysElapsed);
      const unitsUsed = Math.max(0, prev.currentReading - prev.previousReading);
      const dailyAvg = unitsUsed / Math.max(1, prev.daysElapsed);
      const projected = unitsUsed + dailyAvg * daysRemaining;
      let unitsToCut = Math.max(0, Math.ceil(projected - prev.targetSlabUnits) + 2);

      const nextAppliances = prev.appliances.map((a) => ({
        ...a,
        targetHoursPerDay: a.currentHoursPerDay,
      }));

      const order = nextAppliances
        .map((a, idx) => ({
          idx,
          priority: a.id === 'fridge' || a.id === 'laptops' ? 0 : a.watts * a.quantity,
        }))
        .sort((a, b) => b.priority - a.priority);

      for (const { idx, priority } of order) {
        if (unitsToCut <= 0) break;
        const app = nextAppliances[idx];
        if (priority === 0) continue;

        const minReasonable = app.id === 'ceiling-fans' ? Math.max(4, app.currentHoursPerDay * 0.6) : 0;
        const reducibleHours = Math.max(0, app.currentHoursPerDay - minReasonable);
        if (reducibleHours <= 0) continue;

        const kwhPerHourCut = ((app.watts * app.quantity) / 1000) * daysRemaining;
        const neededHours = unitsToCut / Math.max(0.01, kwhPerHourCut);
        const actualCut = Math.min(reducibleHours, Math.ceil(neededHours * 4) / 4);

        app.targetHoursPerDay = Number(Math.max(0, app.currentHoursPerDay - actualCut).toFixed(2));
        unitsToCut -= actualCut * kwhPerHourCut;
      }

      return { ...prev, appliances: nextAppliances };
    });
  }

  function handleAddLogEntry(dayOfCycle: number, reading: number) {
    setState((prev) => {
      const filtered = prev.meterLog.filter((m) => m.dayOfCycle !== dayOfCycle);
      const nextLog = [
        ...filtered,
        {
          id: `log-${Date.now()}`,
          dayOfCycle,
          reading,
          dateLabel: `Day ${dayOfCycle}`,
        },
      ].sort((a, b) => a.dayOfCycle - b.dayOfCycle);

      const latest = nextLog[nextLog.length - 1];
      return {
        ...prev,
        meterLog: nextLog,
        daysElapsed: latest ? Math.max(prev.daysElapsed, latest.dayOfCycle) : prev.daysElapsed,
        currentReading: latest ? Math.max(prev.currentReading, latest.reading) : prev.currentReading,
      };
    });
  }

  function handleRemoveLogEntry(id: string) {
    setState((prev) => ({
      ...prev,
      meterLog: prev.meterLog.filter((m) => m.id !== id),
    }));
  }

  function handleUpdateHistoryMonth(index: number, units: number) {
    setState((prev) => {
      const next = [...prev.sixMonthHistory];
      next[index] = units;
      const allSafe = next.every((u) => u <= 200);
      return {
        ...prev,
        sixMonthHistory: next,
        isProtectedEligible: allSafe,
      };
    });
  }

  const hasPlanDiff =
    Math.abs(projection.simulatedMonthEndUnits - projection.projectedMonthEndUnits) >= 1;
  const activeBill = hasPlanDiff ? projection.simulatedBill : projection.projectedBill;
  const activeUnits = hasPlanDiff
    ? projection.simulatedMonthEndUnits
    : projection.projectedMonthEndUnits;
  const activeOverTarget = activeUnits > projection.targetSlabUnits;

  const activeDailyUnits = Math.max(
    0.5,
    projection.dailyAverageUnits - (hasPlanDiff ? projection.dailySavingsUnits : 0)
  );

  const cloudPayload: Omit<CloudMeterPayload, 'clerk_user_id'> = {
    household_name: state.householdName,
    previous_reading: state.previousReading,
    current_reading: state.currentReading,
    days_elapsed: state.daysElapsed,
    billing_cycle_days: state.billingCycleDays,
    target_slab_units: state.targetSlabUnits,
    is_protected_eligible: state.isProtectedEligible,
    roommate_count: state.roommateCount,
    appliances: state.appliances,
    meter_log: state.meterLog,
    six_month_history: state.sixMonthHistory,
  };

  return (
    <div className="min-h-screen bg-[#070b0e] bg-[radial-gradient(ellipse_85%_50%_at_50%_-12%,rgba(16,185,129,0.16),transparent_65%),radial-gradient(ellipse_50%_35%_at_85%_5%,rgba(20,184,166,0.10),transparent_60%)] text-slate-100">
      {/* Fully responsive top navigation */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#070b0e]/95">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-8">
          <a
            href="#top"
            className="inline-flex shrink-0 items-center gap-2.5 text-slate-100 no-underline"
            aria-label="WattGuard home"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 text-slate-950">
              <Zap className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            </span>
            <span className="text-base font-semibold tracking-tight text-slate-100">
              WattGuard
            </span>
            <span className="hidden text-sm text-slate-400 xl:inline">
              {state.disco} · {t.brandSub}
            </span>
          </a>

          {/* Desktop preset switcher */}
          <nav
            aria-label="Sample Lahore households"
            className="hidden items-center gap-1.5 lg:flex"
          >
            {HOUSEHOLD_PRESETS.map((preset) => {
              const isActive = state.activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`min-h-[36px] shrink-0 cursor-pointer rounded-lg px-3 py-1.5 text-sm transition-colors duration-150 ${
                    isActive
                      ? 'border border-emerald-500/40 bg-emerald-500/12 font-medium text-emerald-300'
                      : 'border border-transparent text-slate-400 hover:bg-white/[0.05] hover:text-slate-100'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </nav>

          {/* Right actions: DISCO selector + EN/UR toggle + Clerk Auth */}
          <div className="flex shrink-0 items-center gap-2">
            <select
              aria-label="Select Pakistan DISCO utility provider"
              value={state.disco}
              onChange={(e) => setState((prev) => ({ ...prev, disco: e.target.value as DiscoId }))}
              className="num h-[36px] cursor-pointer rounded-lg border border-white/[0.12] bg-[#0c1218] px-2 text-xs font-medium text-emerald-300"
            >
              {DISCO_PROFILES.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.id}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'en' ? 'ur' : 'en'))}
              aria-label="Switch language between English and Urdu"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/[0.09]"
            >
              <Globe className="h-3.5 w-3.5 text-teal-400" strokeWidth={1.75} aria-hidden="true" />
              <span>{lang === 'en' ? 'اردو' : 'EN'}</span>
            </button>

            {hasClerk ? (
              <AuthControls
                lang={lang}
                currentPayload={cloudPayload}
                onHydrateFromCloud={handleHydrateFromCloud}
              />
            ) : null}
          </div>
        </div>

        {/* Mobile & tablet preset bar */}
        <div className="border-t border-white/[0.06] bg-[#090e13] px-4 py-2 lg:hidden">
          <div className="no-scrollbar mx-auto flex max-w-[1320px] items-center gap-2 overflow-x-auto">
            {HOUSEHOLD_PRESETS.map((preset) => {
              const isActive = state.activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  className={`min-h-[34px] shrink-0 cursor-pointer rounded-lg px-2.5 py-1 text-xs transition-colors ${
                    isActive
                      ? 'border border-emerald-500/40 bg-emerald-500/12 font-medium text-emerald-300'
                      : 'border border-white/[0.08] bg-white/[0.02] text-slate-400'
                  }`}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main
        id="top"
        dir={lang === 'ur' ? 'rtl' : 'ltr'}
        className="wg-enter mx-auto max-w-[1320px] px-4 pt-6 pb-16 sm:px-8 sm:pt-8"
      >
        {/* Asymmetric Hero Strip with live 3D LESCO Rotor */}
        <section className="grid grid-cols-1 gap-6 pb-8 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-col gap-5 lg:col-span-6">
            <div>
              <h1 className="max-w-[20ch] text-2xl font-semibold leading-[1.15] tracking-[-0.02em] text-slate-50 sm:text-4xl lg:text-[2.6rem]">
                {t.heroTitle}
              </h1>
              <p className="mt-3 max-w-[52ch] text-sm text-slate-400 sm:text-base">
                {t.heroSub}
              </p>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-white/[0.08] bg-gradient-to-br from-[#121c24] via-[#0e161d] to-[#0a1015] p-4 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:p-5">
              <div dir="ltr">
                <MeterCounter
                  value={state.currentReading}
                  digits={5}
                  label={`${state.disco} ${t.meterReadingLabel} · ${state.householdName}`}
                />
              </div>
              <div className="text-start sm:text-end">
                <div className="text-xs text-slate-400">
                  {hasPlanDiff ? t.plannedBill : t.projectedBill}
                </div>
                <div className="num mt-0.5 text-2xl font-semibold text-slate-50">
                  {formatPkr(activeBill.totalBillPkr)}
                </div>
                {state.roommateCount > 1 ? (
                  <div className="num text-xs text-teal-300">
                    {formatPkr(Math.round(activeBill.totalBillPkr / state.roommateCount))} {t.perPerson} ({state.roommateCount})
                  </div>
                ) : null}
                <div
                  className={`mt-1 inline-block rounded-md px-2 py-0.5 text-xs font-medium ${
                    activeOverTarget
                      ? 'bg-rose-500/15 text-rose-300'
                      : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {activeBill.slab.label}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6" dir="ltr">
            <Suspense
              fallback={
                <div className="flex h-[220px] w-full items-center justify-center rounded-2xl border border-white/[0.08] bg-[#0b131b] sm:h-[310px]">
                  <span className="num text-xs text-slate-400">Initializing 3D meter…</span>
                </div>
              }
            >
              <EnergyMeter3D
                activeUnits={activeUnits}
                targetSlabUnits={projection.targetSlabUnits}
                dailyUnits={activeDailyUnits}
                overCap={activeOverTarget}
              />
            </Suspense>
          </div>
        </section>

        {/* 4-column hairline stat strip */}
        <section
          aria-label="Key cycle figures"
          className="grid grid-cols-2 gap-y-5 border-y border-white/[0.08] py-5 lg:grid-cols-4"
        >
          <div className="pe-4 lg:border-e lg:border-white/[0.08]">
            <div className="text-xs text-slate-400">{t.usedSoFar}</div>
            <div className="num mt-1 text-xl font-semibold text-slate-50 sm:text-2xl">
              {projection.unitsUsedSoFar} kWh
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              Day {projection.daysElapsed}/{projection.billingCycleDays} ({projection.dailyAverageUnits.toFixed(1)}/day)
            </div>
          </div>

          <div className="ps-4 lg:border-e lg:border-white/[0.08] lg:px-6">
            <div className="text-xs text-slate-400">{t.unchangedPace}</div>
            <div
              className={`num mt-1 text-xl font-semibold sm:text-2xl ${
                projection.willCrossTarget ? 'text-rose-400' : 'text-slate-50'
              }`}
            >
              {projection.projectedMonthEndUnits} kWh
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              {projection.projectedMonthEndUnits > projection.targetSlabUnits
                ? `+${projection.projectedMonthEndUnits - projection.targetSlabUnits} vs ${projection.targetSlabUnits} cap`
                : `${projection.targetSlabUnits - projection.projectedMonthEndUnits} under ${projection.targetSlabUnits} cap`}
            </div>
          </div>

          <div className="pe-4 lg:border-e lg:border-white/[0.08] lg:px-6">
            <div className="text-xs text-slate-400">{t.safeDailyBudget}</div>
            <div className="num mt-1 text-xl font-semibold text-teal-300 sm:text-2xl">
              {projection.safeDailyBudgetUnits.toFixed(1)} kWh
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              {projection.daysRemaining} days left in cycle
            </div>
          </div>

          <div className="ps-4 lg:ps-6">
            <div className="text-xs text-slate-400">
              {projection.monthlySavingsPkr > 0 ? t.planSaving : t.cliffJump}
            </div>
            <div
              className={`num mt-1 text-xl font-semibold sm:text-2xl ${
                projection.monthlySavingsPkr > 0 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {projection.monthlySavingsPkr > 0
                ? formatPkr(projection.monthlySavingsPkr)
                : `+${formatPkr(projection.cliffJumpPkr)}`}
            </div>
            <div className="mt-0.5 text-xs text-slate-400">
              {projection.monthlySavingsPkr > 0
                ? `Down from ${formatPkr(projection.projectedBill.totalBillPkr)}`
                : `Jump at ${projection.targetSlabUnits + 1} kWh`}
            </div>
          </div>
        </section>

        {/* Visual Moment #1: Full-width LESCO Slab Cliff Gauge */}
        <div className="mt-6" dir="ltr">
          <SlabCliffGauge
            projection={projection}
            isProtectedEligible={state.isProtectedEligible}
            onSelectTarget={(units) =>
              setState((prev) => ({ ...prev, targetSlabUnits: units }))
            }
          />
        </div>

        {/* Clean 3-Tab Workspace Switcher (keeps 14 live features uncluttered & fast) */}
        <div
          role="tablist"
          aria-label="WattGuard workspace sections"
          dir="ltr"
          className="no-scrollbar mt-6 flex items-center gap-2 overflow-x-auto border-b border-white/[0.08] pb-3"
        >
          {[
            { id: 'overview' as const, label: 'Overview & Simulator', icon: Gauge },
            { id: 'ai' as const, label: 'AI Scanner, Auditor & Voice', icon: ScanLine },
            { id: 'solar' as const, label: 'Solar ROI, Peak TOU & Report', icon: Sun },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : 'border border-white/[0.08] bg-white/[0.02] text-slate-400 hover:bg-white/[0.06] hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: Overview & Simulator */}
        {activeTab === 'overview' ? (
          <div className="mt-6 space-y-6" dir="ltr">
            <ProtectedShield
              history={state.sixMonthHistory}
              projection={projection}
              isProtectedEligible={state.isProtectedEligible}
              onUpdateMonth={handleUpdateHistoryMonth}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="flex flex-col gap-6 lg:col-span-7">
                <PaceChart
                  projection={projection}
                  previousReading={state.previousReading}
                  meterLog={state.meterLog}
                />
                <ApplianceSimulator
                  appliances={state.appliances}
                  projection={projection}
                  roommateCount={state.roommateCount}
                  onChangeRoommateCount={(count) =>
                    setState((prev) => ({ ...prev, roommateCount: count }))
                  }
                  onUpdateTargetHours={handleUpdateTargetHours}
                  onAddAppliance={handleAddAppliance}
                  onRemoveAppliance={handleRemoveAppliance}
                  onAutoFit={handleAutoFit}
                  onReset={handleResetPlan}
                />
              </div>

              <div className="flex flex-col gap-6 lg:col-span-5">
                <MeterInputPanel
                  householdName={state.householdName}
                  previousReading={state.previousReading}
                  currentReading={state.currentReading}
                  daysElapsed={state.daysElapsed}
                  billingCycleDays={state.billingCycleDays}
                  isProtectedEligible={state.isProtectedEligible}
                  meterLog={state.meterLog}
                  onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                  onAddLogEntry={handleAddLogEntry}
                  onRemoveLogEntry={handleRemoveLogEntry}
                />
                <BillBreakdownTable
                  projection={projection}
                  roommateCount={state.roommateCount}
                />
              </div>
            </div>

            <WhatsAppExport
              lang={lang}
              householdName={state.householdName}
              projection={projection}
              appliances={state.appliances}
              roommateCount={state.roommateCount}
            />
          </div>
        ) : null}

        {/* TAB 2: AI Scanner, Bill Auditor, Cutback Coach & Voice Assistant */}
        {activeTab === 'ai' ? (
          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start" dir="ltr">
            <div className="flex flex-col gap-6 lg:col-span-6">
              <AIMeterScanner
                currentReading={state.currentReading}
                onApplyReading={(reading) =>
                  setState((prev) => ({
                    ...prev,
                    currentReading: Math.max(prev.previousReading, reading),
                  }))
                }
              />
              <AICutbackCoach
                householdName={state.householdName}
                projection={projection}
                appliances={state.appliances}
                onApplyAutoFit={handleAutoFit}
              />
            </div>

            <div className="flex flex-col gap-6 lg:col-span-6">
              <AIBillAuditor
                disco={state.disco}
                actualUnits={projection.unitsUsedSoFar}
                isProtectedEligible={state.isProtectedEligible}
                onApplyParsedBill={(bill) =>
                  setState((prev) => ({
                    ...prev,
                    disco: bill.disco,
                    householdName: `${bill.disco} Uploaded Bill`,
                    previousReading:
                      bill.previousReading !== undefined
                        ? bill.previousReading
                        : prev.previousReading,
                    currentReading:
                      bill.previousReading !== undefined
                        ? Math.max(
                            bill.currentReading ?? bill.previousReading,
                            bill.previousReading + bill.billedUnits
                          )
                        : prev.previousReading + bill.billedUnits,
                    daysElapsed: 30,
                    targetSlabUnits: bill.billedUnits <= 100 ? 100 : bill.billedUnits <= 200 ? 200 : 300,
                    isProtectedEligible: bill.billedUnits <= 200,
                  }))
                }
              />
              <VoiceAssistant
                onVoiceReading={(reading) =>
                  setState((prev) => ({
                    ...prev,
                    currentReading: Math.max(prev.previousReading, reading),
                  }))
                }
                onVoiceTargetCap={(cap) =>
                  setState((prev) => ({ ...prev, targetSlabUnits: cap }))
                }
                onVoiceAutoFit={handleAutoFit}
              />
            </div>
          </div>
        ) : null}

        {/* TAB 3: Solar ROI, UPS Loss, 24h Peak/TOU & Downloadable PNG Report Card */}
        {activeTab === 'solar' ? (
          <div className="mt-6 space-y-6" dir="ltr">
            <EnergyReportCard
              disco={state.disco}
              householdName={state.householdName}
              projection={projection}
              roommateCount={state.roommateCount}
            />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="lg:col-span-6">
                <SolarUpsSimulator projection={projection} />
              </div>
              <div className="lg:col-span-6">
                <TouScheduler disco={state.disco} />
              </div>
            </div>
          </div>
        ) : null}
      </main>

      <footer className="border-t border-white/[0.08] py-6">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:px-8">
          <span>
            WattGuard — All-Pakistan Electricity Slab &amp; AI Energy Planner (Theme 05: Sustainability &amp; Resilience)
          </span>
          <span>
            Built with React Three Fiber, Clerk, Supabase &amp; Cloudflare Workers AI
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
