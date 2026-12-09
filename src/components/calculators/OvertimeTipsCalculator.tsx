import { useEffect, useMemo, useState } from 'react';
import type { FilingStatus, TaxYear } from '@/data/federal-tax';
import {
  OVERTIME_ROLES,
  getOvertimeRoleBySlug,
  type OvertimeRole,
} from '@/data/overtime-roles';
import {
  calculateFederalTaxSavings,
  getMarginalFederalTaxRate,
} from '@/lib/calculators/federalTax';
import {
  calculateOvertimeDeduction,
  calculateTipsDeduction,
  extractQualifiedOvertimePremium,
} from '@/lib/calculators/obbbaDeductions';
import {
  buildShareableUrl,
  formatPercent,
  formatUSD,
  readQueryBoolean,
  readQueryNumber,
  readQueryString,
} from '@/lib/format';
import {
  LedgerStatement,
  SegmentedControl,
  ShareResultBar,
} from './ui/CalculatorPrimitives';

export interface OvertimeTipsCalculatorProps {
  defaultRoleSlug?: string;
}

type CalcMode = 'overtime' | 'tips' | 'combined';
type OtInputMethod = 'hourly_breakdown' | 'total_1_5x_pay' | 'total_2_0x_pay' | 'w2_box12_tt';

const FILING_STATUS_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  mfj: 'Married Filing Jointly',
  hoh: 'Head of Household',
  mfs: 'Married Filing Separately (Not Eligible)',
};

export default function OvertimeTipsCalculator({
  defaultRoleSlug,
}: OvertimeTipsCalculatorProps) {
  const initialRole: OvertimeRole | undefined = defaultRoleSlug
    ? getOvertimeRoleBySlug(defaultRoleSlug)
    : undefined;

  const [selectedRoleSlug, setSelectedRoleSlug] = useState<string>(
    initialRole?.slug ?? ''
  );
  const [mode, setMode] = useState<CalcMode>(
    initialRole?.calculatorDefaults.defaultMode ?? 'overtime'
  );
  const [taxYear, setTaxYear] = useState<TaxYear>(2026);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  const [otInputMethod, setOtInputMethod] =
    useState<OtInputMethod>('hourly_breakdown');

  const [baseHourlyWage, setBaseHourlyWage] = useState<number>(
    initialRole?.calculatorDefaults.baseHourlyWage ?? 28
  );
  const [weeklyRegularHours, setWeeklyRegularHours] = useState<number>(
    initialRole?.calculatorDefaults.weeklyRegularHours ?? 40
  );
  const [weeklyOtHours, setWeeklyOtHours] = useState<number>(
    initialRole?.calculatorDefaults.weeklyFlsaOvertimeHours ?? 8
  );
  const [weeksPerYear, setWeeksPerYear] = useState<number>(
    initialRole?.calculatorDefaults.weeksPerYear ?? 50
  );
  const [total15xOtPay, setTotal15xOtPay] = useState<number>(16800);
  const [total20xOtPay, setTotal20xOtPay] = useState<number>(12000);
  const [w2Box12Tt, setW2Box12Tt] = useState<number>(5600);

  const [annualQualifiedTips, setAnnualQualifiedTips] = useState<number>(
    initialRole
      ? initialRole.calculatorDefaults.weeklyQualifiedTips *
          initialRole.calculatorDefaults.weeksPerYear
      : 12000
  );
  const [isSelfEmployed, setIsSelfEmployed] = useState<boolean>(false);
  const [netBusinessIncome, setNetBusinessIncome] = useState<number>(45000);
  const [isSstb, setIsSstb] = useState<boolean>(
    initialRole?.sstbDisqualified ?? false
  );
  const [magiOverride, setMagiOverride] = useState<string>('');
  const [copied, setCopied] = useState<boolean>(false);

  const activeRole = useMemo(
    () => (selectedRoleSlug ? getOvertimeRoleBySlug(selectedRoleSlug) : undefined),
    [selectedRoleSlug]
  );

  useEffect(() => {
    const qRole = readQueryString('role');
    if (qRole) {
      const matched = getOvertimeRoleBySlug(qRole);
      if (matched) applyRoleDefaults(matched);
    }
    const qMode = readQueryString('mode') as CalcMode | null;
    if (qMode === 'overtime' || qMode === 'tips' || qMode === 'combined') {
      setMode(qMode);
    }
    const qYear = readQueryNumber('year', 2026);
    if (qYear === 2026 || qYear === 2027) setTaxYear(qYear);

    const qStatus = readQueryString('status') as FilingStatus | null;
    if (qStatus && qStatus in FILING_STATUS_LABELS) setFilingStatus(qStatus);

    const qMethod = readQueryString('method') as OtInputMethod | null;
    if (
      qMethod === 'hourly_breakdown' ||
      qMethod === 'total_1_5x_pay' ||
      qMethod === 'total_2_0x_pay' ||
      qMethod === 'w2_box12_tt'
    ) {
      setOtInputMethod(qMethod);
    }

    const qWage = readQueryNumber('wage', -1);
    if (qWage >= 0) setBaseHourlyWage(qWage);
    const qOtHrs = readQueryNumber('othrs', -1);
    if (qOtHrs >= 0) setWeeklyOtHours(qOtHrs);
    const qTips = readQueryNumber('tips', -1);
    if (qTips >= 0) setAnnualQualifiedTips(qTips);
    const qMagi = readQueryString('magi');
    if (qMagi !== null) setMagiOverride(qMagi);
    setIsSelfEmployed(readQueryBoolean('se', false));
  }, []);

  function applyRoleDefaults(role: OvertimeRole) {
    setSelectedRoleSlug(role.slug);
    setMode(role.calculatorDefaults.defaultMode);
    setBaseHourlyWage(role.calculatorDefaults.baseHourlyWage);
    setWeeklyRegularHours(role.calculatorDefaults.weeklyRegularHours);
    setWeeklyOtHours(role.calculatorDefaults.weeklyFlsaOvertimeHours);
    setWeeksPerYear(role.calculatorDefaults.weeksPerYear);
    setAnnualQualifiedTips(
      role.calculatorDefaults.weeklyQualifiedTips *
        role.calculatorDefaults.weeksPerYear
    );
    setIsSstb(role.sstbDisqualified);
    setMagiOverride('');
  }

  const handleRoleChange = (slug: string) => {
    if (!slug) {
      setSelectedRoleSlug('');
      setIsSstb(false);
      return;
    }
    const role = getOvertimeRoleBySlug(slug);
    if (role) applyRoleDefaults(role);
  };

  const { qualifiedOtPremium, estimatedAnnualGross } = useMemo(() => {
    const annualRegular = baseHourlyWage * weeklyRegularHours * weeksPerYear;
    let otPremium = 0;
    let annualOtGross = 0;

    if (otInputMethod === 'hourly_breakdown') {
      otPremium = extractQualifiedOvertimePremium({
        source: 'hourly_breakdown',
        regularHourlyRate: baseHourlyWage,
        flsaOvertimeHours: weeklyOtHours * weeksPerYear,
      });
      annualOtGross = otPremium * 3;
    } else if (otInputMethod === 'total_1_5x_pay') {
      otPremium = extractQualifiedOvertimePremium({
        source: 'total_1_5x_pay',
        totalOvertimePay: total15xOtPay,
      });
      annualOtGross = total15xOtPay;
    } else if (otInputMethod === 'total_2_0x_pay') {
      otPremium = extractQualifiedOvertimePremium({
        source: 'total_2_0x_pay',
        totalDoubleTimePay: total20xOtPay,
      });
      annualOtGross = total20xOtPay;
    } else {
      otPremium = extractQualifiedOvertimePremium({
        source: 'w2_box12_tt',
        amount: w2Box12Tt,
      });
      annualOtGross = w2Box12Tt * 3;
    }

    const tipsGross = mode === 'tips' || mode === 'combined' ? annualQualifiedTips : 0;
    const otGross = mode === 'overtime' || mode === 'combined' ? annualOtGross : 0;

    return {
      qualifiedOtPremium: otPremium,
      estimatedAnnualGross: annualRegular + otGross + tipsGross,
    };
  }, [
    baseHourlyWage,
    weeklyRegularHours,
    weeklyOtHours,
    weeksPerYear,
    otInputMethod,
    total15xOtPay,
    total20xOtPay,
    w2Box12Tt,
    annualQualifiedTips,
    mode,
  ]);

  const effectiveMagi =
    magiOverride.trim() !== '' && Number.isFinite(Number(magiOverride))
      ? Math.max(0, Number(magiOverride))
      : estimatedAnnualGross;

  const isNonExemptW2 = activeRole
    ? activeRole.flsaOvertimeEligibility !== 'often_exempt'
    : true;

  const overtimeDeduction =
    mode === 'overtime' || mode === 'combined'
      ? calculateOvertimeDeduction({
          qualifiedOvertimePremium: qualifiedOtPremium,
          filingStatus,
          magi: effectiveMagi,
        })
      : 0;

  const tipsDeduction =
    mode === 'tips' || mode === 'combined'
      ? calculateTipsDeduction({
          qualifiedTips: annualQualifiedTips,
          filingStatus,
          magi: effectiveMagi,
          isSelfEmployed,
          netBusinessIncome,
          isSstb,
        })
      : 0;

  const totalSchedule1ADeduction = overtimeDeduction + tipsDeduction;

  const savingsResult = useMemo(
    () =>
      calculateFederalTaxSavings({
        agi: effectiveMagi,
        filingStatus,
        taxYear,
        schedule1ADeduction: totalSchedule1ADeduction,
      }),
    [effectiveMagi, filingStatus, taxYear, totalSchedule1ADeduction]
  );

  const marginalRateBefore = getMarginalFederalTaxRate(
    savingsResult.taxableIncomeBefore,
    filingStatus,
    taxYear
  );
  const marginalRateAfter = getMarginalFederalTaxRate(
    savingsResult.taxableIncomeAfter,
    filingStatus,
    taxYear
  );

  const phaseoutThreshold = filingStatus === 'mfj' ? 300000 : 150000;
  const inPhaseoutRange =
    filingStatus !== 'mfs' && effectiveMagi > phaseoutThreshold;

  const handleCopyLink = async () => {
    const url = buildShareableUrl({
      role: selectedRoleSlug,
      mode,
      year: taxYear,
      status: filingStatus,
      method: otInputMethod,
      wage: baseHourlyWage,
      othrs: weeklyOtHours,
      tips: annualQualifiedTips,
      magi: magiOverride,
      se: isSelfEmployed ? 1 : 0,
    });
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="What are you calculating?"
          options={[
            { value: 'overtime', label: 'Overtime Only' },
            { value: 'tips', label: 'Tips Only' },
            { value: 'combined', label: 'Both' },
          ]}
          value={mode}
          onChange={setMode}
        />

        <SegmentedControl
          label="Tax Year"
          accent="emerald"
          options={[
            { value: 2026, label: '2026 Taxes' },
            { value: 2027, label: '2027 Taxes' },
          ]}
          value={taxYear}
          onChange={setTaxYear}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ot-role" className="block text-xs font-semibold text-slate-700">
            Your Job (Optional — fills typical pay)
          </label>
          <select
            id="ot-role"
            value={selectedRoleSlug}
            onChange={(e) => handleRoleChange(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            <option value="">Enter my own numbers</option>
            {OVERTIME_ROLES.map((r) => (
              <option key={r.slug} value={r.slug}>
                {r.title}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ot-status" className="block text-xs font-semibold text-slate-700">
            Tax Filing Status
          </label>
          <select
            id="ot-status"
            value={filingStatus}
            onChange={(e) => setFilingStatus(e.target.value as FilingStatus)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {(Object.keys(FILING_STATUS_LABELS) as FilingStatus[]).map((key) => (
              <option key={key} value={key}>
                {FILING_STATUS_LABELS[key]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Overtime Section */}
      {(mode === 'overtime' || mode === 'combined') && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              Overtime Pay (W-2 Box 12 Code TT)
            </span>
            <select
              aria-label="How do you want to enter overtime?"
              value={otInputMethod}
              onChange={(e) => setOtInputMethod(e.target.value as OtInputMethod)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
            >
              <option value="hourly_breakdown">Use hourly rate &amp; OT hours</option>
              <option value="total_1_5x_pay">I know my total 1.5x overtime pay</option>
              <option value="total_2_0x_pay">I know my total 2.0x double-time pay</option>
              <option value="w2_box12_tt">I have my W-2 Box 12 Code TT amount</option>
            </select>
          </div>

          {otInputMethod === 'hourly_breakdown' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <label htmlFor="ot-base-wage" className="block text-xs font-medium text-slate-600">
                  Base Rate ($/hr)
                </label>
                <input
                  id="ot-base-wage"
                  type="number"
                  min={0}
                  step={0.5}
                  value={baseHourlyWage}
                  onChange={(e) => setBaseHourlyWage(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ot-reg-hrs" className="block text-xs font-medium text-slate-600">
                  Regular Hrs/Wk
                </label>
                <input
                  id="ot-reg-hrs"
                  type="number"
                  min={1}
                  max={60}
                  value={weeklyRegularHours}
                  onChange={(e) => setWeeklyRegularHours(Math.max(1, Number(e.target.value) || 1))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ot-hrs" className="block text-xs font-medium text-slate-600">
                  Overtime Hrs/Wk
                </label>
                <input
                  id="ot-hrs"
                  type="number"
                  min={0}
                  max={40}
                  value={weeklyOtHours}
                  onChange={(e) => setWeeklyOtHours(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="ot-weeks" className="block text-xs font-medium text-slate-600">
                  Weeks / Year
                </label>
                <input
                  id="ot-weeks"
                  type="number"
                  min={1}
                  max={52}
                  value={weeksPerYear}
                  onChange={(e) => setWeeksPerYear(Math.max(1, Math.min(52, Number(e.target.value) || 1)))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-sm font-semibold tabular-nums"
                />
              </div>
            </div>
          )}

          {otInputMethod === 'total_1_5x_pay' && (
            <div>
              <label htmlFor="ot-15x-total" className="block text-xs font-medium text-slate-600">
                Total Annual 1.5x Overtime Pay ($)
              </label>
              <input
                id="ot-15x-total"
                type="number"
                min={0}
                step={100}
                value={total15xOtPay}
                onChange={(e) => setTotal15xOtPay(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Only the extra 0.5x overtime bonus is tax-deductible (1/3 of your 1.5x overtime pay ={' '}
                <strong className="tabular-nums text-slate-800">{formatUSD(qualifiedOtPremium)}</strong>).
              </p>
            </div>
          )}

          {otInputMethod === 'total_2_0x_pay' && (
            <div>
              <label htmlFor="ot-20x-total" className="block text-xs font-medium text-slate-600">
                Total Annual 2.0x Double-Time Pay ($)
              </label>
              <input
                id="ot-20x-total"
                type="number"
                min={0}
                step={100}
                value={total20xOtPay}
                onChange={(e) => setTotal20xOtPay(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                Federal law only counts the 0.5x overtime portion (1/4 of 2.0x pay ={' '}
                <strong className="tabular-nums text-slate-800">{formatUSD(qualifiedOtPremium)}</strong>).
              </p>
            </div>
          )}

          {otInputMethod === 'w2_box12_tt' && (
            <div>
              <label htmlFor="ot-box12-tt" className="block text-xs font-medium text-slate-600">
                W-2 Box 12 Code TT Amount ($)
              </label>
              <input
                id="ot-box12-tt"
                type="number"
                min={0}
                step={100}
                value={w2Box12Tt}
                onChange={(e) => setW2Box12Tt(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums"
              />
            </div>
          )}
        </div>
      )}

      {/* Tips Section */}
      {(mode === 'tips' || mode === 'combined') && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">
              Voluntary Tips (W-2 Box 12 Code TP)
            </span>
            {activeRole?.ttocCode && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                Tip Code {activeRole.ttocCode}: {activeRole.ttocTitle}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="ot-tips-annual" className="block text-xs font-medium text-slate-600">
                Annual Tips Received ($)
              </label>
              <input
                id="ot-tips-annual"
                type="number"
                min={0}
                step={100}
                value={annualQualifiedTips}
                onChange={(e) => setAnnualQualifiedTips(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums"
              />
            </div>

            {isSelfEmployed && (
              <div>
                <label htmlFor="ot-se-net" className="block text-xs font-medium text-slate-600">
                  Net Business Profit ($)
                </label>
                <input
                  id="ot-se-net"
                  type="number"
                  min={0}
                  step={500}
                  value={netBusinessIncome}
                  onChange={(e) => setNetBusinessIncome(Math.max(0, Number(e.target.value) || 0))}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold tabular-nums"
                />
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4 text-xs text-slate-700">
            <label htmlFor="ot-se-toggle" className="flex cursor-pointer items-center gap-2">
              <input
                id="ot-se-toggle"
                type="checkbox"
                checked={isSelfEmployed}
                onChange={(e) => setIsSelfEmployed(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
              />
              I&apos;m self-employed / booth renter
            </label>
            <label htmlFor="ot-sstb-toggle" className="flex cursor-pointer items-center gap-2">
              <input
                id="ot-sstb-toggle"
                type="checkbox"
                checked={isSstb}
                onChange={(e) => setIsSstb(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-amber-600"
              />
              Healthcare / legal / consulting job (tips not eligible)
            </label>
          </div>
        </div>
      )}

      {/* Optional Income Override */}
      <div>
        <label htmlFor="ot-magi" className="block text-xs font-semibold text-slate-700">
          Total {taxYear} Household Income / MAGI (Leave blank to estimate {formatUSD(estimatedAnnualGross)})
        </label>
        <input
          id="ot-magi"
          type="number"
          min={0}
          step={1000}
          placeholder={String(Math.round(estimatedAnnualGross))}
          value={magiOverride}
          onChange={(e) => setMagiOverride(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
        />
      </div>

      {/* Compliance & Eligibility Warnings */}
      {activeRole?.flsaWarningBanner && (
        <div
          role="note"
          className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950"
        >
          <strong className="font-bold">Important Eligibility Note ({activeRole.title}):</strong>{' '}
          {activeRole.flsaWarningBanner}
        </div>
      )}

      {!isNonExemptW2 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
          Note: Salaried/exempt or interstate heavy-truck drivers under the Motor Carrier Act generally do not qualify unless an exception applies (such as vehicles ≤ 10,000 lbs).
        </div>
      )}

      {filingStatus === 'mfs' && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950">
          Married Filing Separately returns are not eligible ($0) for the Overtime or Tips tax deductions.
        </div>
      )}

      {inPhaseoutRange && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
          <strong>Income Phaseout Applied:</strong> Because your income exceeds {formatUSD(phaseoutThreshold)}, your deduction is reduced by $100 for each full $1,000 over the limit.
        </div>
      )}

      {/* Clean Results */}
      <LedgerStatement
        badge={`Tax bracket: ${formatPercent(marginalRateBefore, 0)} → ${formatPercent(marginalRateAfter, 0)}`}
        primaryLabel={`Estimated ${taxYear} Federal Tax Savings`}
        primaryValue={formatUSD(savingsResult.federalTaxSavings)}
        primarySubtext="Extra federal tax refund or lower tax bill"
        secondaryLabel="Tax-Deductible Amount"
        secondaryValue={formatUSD(totalSchedule1ADeduction)}
        secondarySubtext={`Taxable income drops from ${formatUSD(savingsResult.taxableIncomeBefore)} to ${formatUSD(savingsResult.taxableIncomeAfter)}`}
        rows={[
          {
            label: 'Federal Tax Before Deduction',
            value: formatUSD(savingsResult.taxWithoutDeduction),
            tone: 'neutral',
          },
          {
            label: 'Federal Tax After Deduction',
            value: formatUSD(savingsResult.taxWithDeduction),
            tone: 'gain',
          },
          ...(mode === 'overtime' || mode === 'combined'
            ? [
                {
                  label: 'Overtime Deduction Allowed',
                  value: formatUSD(overtimeDeduction),
                  tone: 'neutral' as const,
                },
              ]
            : []),
          ...(mode === 'tips' || mode === 'combined'
            ? [
                {
                  label: 'Tips Deduction Allowed',
                  value: formatUSD(tipsDeduction),
                  tone: 'neutral' as const,
                },
              ]
            : []),
        ]}
        footerNote="Applies to federal income tax only. You still pay 7.65% Social Security & Medicare and any applicable state/local taxes."
      />

      <ShareResultBar
        leftText={
          <span>
            OT Deduction: <strong className="tabular-nums text-slate-800">{formatUSD(overtimeDeduction)}</strong> · Tips: <strong className="tabular-nums text-slate-800">{formatUSD(tipsDeduction)}</strong>
          </span>
        }
        copied={copied}
        onCopy={handleCopyLink}
      />
    </div>
  );
}
