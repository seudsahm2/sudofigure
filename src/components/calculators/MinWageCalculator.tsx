import { useEffect, useMemo, useState } from 'react';
import type { FilingStatus } from '@/data/federal-tax';
import {
  MIN_WAGE_STATES,
  getMinWageStateByCode,
  getMinWageStateBySlug,
} from '@/data/min-wage-2027';
import {
  calculateMinWagePaycheckComparison,
  type PayFrequency,
} from '@/lib/calculators/minWagePaycheck';
import {
  buildShareableUrl,
  formatPercent,
  formatSignedUSD,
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

export interface MinWageCalculatorProps {
  defaultStateSlug?: string;
}

const PAY_FREQUENCY_OPTIONS: { value: PayFrequency; label: string }[] = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 Weeks' },
  { value: 'semi-monthly', label: 'Twice a Month' },
  { value: 'monthly', label: 'Monthly' },
];

const FILING_STATUS_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  mfj: 'Married Filing Jointly',
  hoh: 'Head of Household',
  mfs: 'Married Filing Separately',
};

export default function MinWageCalculator({
  defaultStateSlug = 'california',
}: MinWageCalculatorProps) {
  const initialState =
    getMinWageStateBySlug(defaultStateSlug) ?? MIN_WAGE_STATES[0];

  const [stateCode, setStateCode] = useState<string>(initialState.code);
  const [isTipped, setIsTipped] = useState<boolean>(false);
  const [hourlyWage, setHourlyWage] = useState<number>(
    initialState.wage2027Standard
  );
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(40);
  const [payFrequency, setPayFrequency] = useState<PayFrequency>('biweekly');
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    const qState = readQueryString('state');
    const qTipped = readQueryBoolean('tipped', false);
    const matched = qState
      ? getMinWageStateByCode(qState) ?? getMinWageStateBySlug(qState)
      : undefined;

    const activeState = matched ?? initialState;
    if (matched) setStateCode(matched.code);
    setIsTipped(qTipped);

    const defaultRate = qTipped
      ? activeState.wage2027Tipped
      : activeState.wage2027Standard;
    const qWage = readQueryNumber('wage', defaultRate);
    if (qWage > 0) setHourlyWage(qWage);

    const qHours = readQueryNumber('hours', 40);
    if (qHours >= 0 && qHours <= 100) setHoursPerWeek(qHours);

    const qFreq = readQueryString('freq') as PayFrequency | null;
    if (qFreq && PAY_FREQUENCY_OPTIONS.some((o) => o.value === qFreq)) {
      setPayFrequency(qFreq);
    }

    const qStatus = readQueryString('status') as FilingStatus | null;
    if (qStatus && qStatus in FILING_STATUS_LABELS) setFilingStatus(qStatus);
  }, [initialState]);

  const activeState = useMemo(
    () => getMinWageStateByCode(stateCode) ?? initialState,
    [stateCode, initialState]
  );

  const handleStateChange = (newCode: string) => {
    setStateCode(newCode);
    const next = getMinWageStateByCode(newCode);
    if (next) {
      setHourlyWage(isTipped ? next.wage2027Tipped : next.wage2027Standard);
    }
  };

  const handleTippedToggle = (nextTipped: boolean) => {
    setIsTipped(nextTipped);
    setHourlyWage(
      nextTipped ? activeState.wage2027Tipped : activeState.wage2027Standard
    );
  };

  const result = useMemo(
    () =>
      calculateMinWagePaycheckComparison({
        stateCode: activeState.code,
        customHourlyWage2027: hourlyWage,
        hoursPerWeek,
        payFrequency,
        filingStatus,
        isTipped,
      }),
    [activeState.code, hourlyWage, hoursPerWeek, payFrequency, filingStatus, isTipped]
  );

  const gross2027 = result.year2027.annualGross;
  const pct = (amount: number) =>
    gross2027 > 0 ? Math.max(0, Math.min(100, (amount / gross2027) * 100)) : 0;

  const netPct = pct(result.year2027.annualNet);
  const fedPct = pct(result.year2027.federalIncomeTax);
  const ficaPct = pct(result.year2027.ficaTax);
  const statePct = pct(
    result.year2027.stateIncomeTax + result.year2027.statePayrollLevies
  );

  const handleCopyLink = async () => {
    const url = buildShareableUrl({
      state: activeState.code.toLowerCase(),
      wage: hourlyWage,
      hours: hoursPerWeek,
      freq: payFrequency,
      status: filingStatus,
      tipped: isTipped ? 1 : 0,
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
      {/* Pay Frequency & Tipped Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="How often you get paid"
          options={PAY_FREQUENCY_OPTIONS}
          value={payFrequency}
          onChange={setPayFrequency}
        />

        <label
          htmlFor="mw-tipped"
          className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <input
            id="mw-tipped"
            type="checkbox"
            checked={isTipped}
            onChange={(e) => handleTippedToggle(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
          />
          <span>I earn tips</span>
        </label>
      </div>

      {/* Simple Inputs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="mw-state" className="block text-xs font-semibold text-slate-700">
            Your State
          </label>
          <select
            id="mw-state"
            value={activeState.code}
            onChange={(e) => handleStateChange(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {MIN_WAGE_STATES.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({formatUSD(s.wage2027Standard)}/hr in 2027)
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mw-status" className="block text-xs font-semibold text-slate-700">
            Tax Filing Status
          </label>
          <select
            id="mw-status"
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

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="mw-wage" className="text-xs font-semibold text-slate-700">
              Hourly Pay ($/hr)
            </label>
            <button
              type="button"
              onClick={() =>
                setHourlyWage(
                  isTipped ? activeState.wage2027Tipped : activeState.wage2027Standard
                )
              }
              className="text-xs font-semibold text-emerald-700 hover:underline"
            >
              Use 2027 min ({formatUSD(isTipped ? activeState.wage2027Tipped : activeState.wage2027Standard)})
            </button>
          </div>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
              $
            </span>
            <input
              id="mw-wage"
              type="number"
              min={0}
              max={250}
              step={0.05}
              value={hourlyWage}
              onChange={(e) => setHourlyWage(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="mw-hours" className="text-xs font-semibold text-slate-700">
              Hours Worked Per Week
            </label>
            <div className="flex gap-1">
              {[20, 30, 40].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHoursPerWeek(h)}
                  className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                    hoursPerWeek === h
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {h}h
                </button>
              ))}
            </div>
          </div>
          <input
            id="mw-hours"
            type="number"
            min={0}
            max={84}
            step={1}
            value={hoursPerWeek}
            onChange={(e) =>
              setHoursPerWeek(Math.max(0, Math.min(84, Number(e.target.value) || 0)))
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      {isTipped && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          <strong>{activeState.name} Tipped Rule:</strong> {activeState.tippedRuleNote}
        </div>
      )}

      {/* Clean Plain-English Results */}
      <LedgerStatement
        badge={`${formatSignedUSD(result.monthlyNetDelta)}/mo vs 2026`}
        primaryLabel="Your Estimated 2027 Take-Home Pay"
        primaryValue={formatUSD(result.year2027.netPerPaycheck)}
        primarySubtext={`Every ${payFrequency === 'biweekly' ? '2 weeks' : payFrequency} (up from ${formatUSD(result.year2026.netPerPaycheck)} in 2026)`}
        secondaryLabel="Total Take-Home Per Year"
        secondaryValue={formatUSD(result.year2027.annualNet)}
        secondarySubtext={`${formatUSD(result.year2027.annualGross)} before taxes`}
        rows={[
          {
            label: 'Total Pay Before Taxes',
            value: formatUSD(result.year2027.annualGross),
            tone: 'neutral',
          },
          {
            label: 'Federal Income Tax',
            value: `-${formatUSD(result.year2027.federalIncomeTax)}`,
            tone: 'deduction',
          },
          {
            label: 'Social Security & Medicare (7.65%)',
            value: `-${formatUSD(result.year2027.ficaTax)}`,
            tone: 'deduction',
          },
          {
            label: `${activeState.name} State Income Tax`,
            value: `-${formatUSD(result.year2027.stateIncomeTax)}`,
            tone: 'deduction',
          },
          ...(result.year2027.statePayrollLevies > 0
            ? [
                {
                  label: `${activeState.name} State Payroll Deductions (PFML/SDI/TDI)`,
                  value: `-${formatUSD(result.year2027.statePayrollLevies)}`,
                  tone: 'deduction' as const,
                },
              ]
            : []),
        ]}
        footerNote={
          activeState.localCityTaxDisclaimer
            ? `${result.year2027.taxYearDataLabel}. Excludes optional city/local taxes.`
            : result.year2027.taxYearDataLabel
        }
      >
        <div className="border-t border-slate-100 bg-slate-50/60 px-5 py-3">
          <div className="flex items-center justify-between text-xs text-slate-600">
            <span>Where your paycheck goes</span>
            <span className="font-semibold tabular-nums">{formatPercent(netPct / 100)} yours to keep</span>
          </div>
          <div
            className="mt-1.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
            role="img"
            aria-label={`Take-home ${formatPercent(netPct / 100)}, Federal ${formatPercent(fedPct / 100)}, FICA ${formatPercent(ficaPct / 100)}, State ${formatPercent(statePct / 100)}`}
          >
            <div style={{ width: `${netPct}%` }} className="bg-emerald-600" />
            <div style={{ width: `${fedPct}%` }} className="bg-slate-800" />
            <div style={{ width: `${ficaPct}%` }} className="bg-sky-600" />
            <div style={{ width: `${statePct}%` }} className="bg-amber-500" />
          </div>
        </div>
      </LedgerStatement>

      <ShareResultBar
        leftText={
          <span>
            2026 to 2027 hourly raise:{' '}
            <strong className="tabular-nums text-slate-800">{formatSignedUSD(result.hourlyRaise)}/hr</strong>
          </span>
        }
        copied={copied}
        onCopy={handleCopyLink}
      />
    </div>
  );
}
