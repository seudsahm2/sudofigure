import { useEffect, useMemo, useState } from 'react';
import type { FilingStatus, TaxYear } from '@/data/federal-tax';
import {
  calculateHourlyToSalary,
  type HourlySalaryMode,
} from '@/lib/calculators/hourlyToSalary';
import {
  buildShareableUrl,
  formatPercent,
  formatUSD,
  readQueryNumber,
  readQueryString,
} from '@/lib/format';
import {
  LedgerStatement,
  SegmentedControl,
  ShareResultBar,
} from './ui/CalculatorPrimitives';

const FILING_STATUS_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  mfj: 'Married Filing Jointly',
  hoh: 'Head of Household',
  mfs: 'Married Filing Separately',
};

export default function HourlyToSalaryCalculator() {
  const [mode, setMode] = useState<HourlySalaryMode>('hourly_to_salary');
  const [hourlyRate, setHourlyRate] = useState<number>(28);
  const [annualSalaryInput, setAnnualSalaryInput] = useState<number>(60000);
  const [hoursPerWeek, setHoursPerWeek] = useState<number>(40);
  const [unpaidWeeksOff, setUnpaidWeeksOff] = useState<number>(0);
  const [includeOvertime, setIncludeOvertime] = useState<boolean>(false);
  const [overtimeHoursPerWeek, setOvertimeHoursPerWeek] = useState<number>(5);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  const [taxYear, setTaxYear] = useState<TaxYear>(2027);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    const qMode = readQueryString('mode') as HourlySalaryMode | null;
    if (qMode === 'hourly_to_salary' || qMode === 'salary_to_hourly') {
      setMode(qMode);
    }
    const qRate = readQueryNumber('rate', 28);
    if (qRate >= 0) setHourlyRate(qRate);
    const qSalary = readQueryNumber('salary', 60000);
    if (qSalary >= 0) setAnnualSalaryInput(qSalary);
    const qHours = readQueryNumber('hours', 40);
    if (qHours >= 1 && qHours <= 84) setHoursPerWeek(qHours);
    const qUnpaid = readQueryNumber('unpaid', 0);
    if (qUnpaid >= 0 && qUnpaid <= 50) setUnpaidWeeksOff(qUnpaid);
    const qOt = readQueryNumber('ot', 0);
    if (qOt > 0) {
      setIncludeOvertime(true);
      setOvertimeHoursPerWeek(qOt);
    }
    const qStatus = readQueryString('status') as FilingStatus | null;
    if (qStatus && qStatus in FILING_STATUS_LABELS) setFilingStatus(qStatus);
    const qYear = readQueryNumber('year', 2027);
    if (qYear === 2026 || qYear === 2027) setTaxYear(qYear);
  }, []);

  const result = useMemo(
    () =>
      calculateHourlyToSalary({
        mode,
        hourlyRate,
        annualSalaryInput,
        hoursPerWeek,
        unpaidWeeksOff,
        overtimeHoursPerWeek: includeOvertime ? overtimeHoursPerWeek : 0,
        filingStatus,
        taxYear,
      }),
    [
      mode,
      hourlyRate,
      annualSalaryInput,
      hoursPerWeek,
      unpaidWeeksOff,
      includeOvertime,
      overtimeHoursPerWeek,
      filingStatus,
      taxYear,
    ]
  );

  const handleCopyLink = async () => {
    const url = buildShareableUrl({
      mode,
      rate: hourlyRate,
      salary: annualSalaryInput,
      hours: hoursPerWeek,
      unpaid: unpaidWeeksOff,
      ot: includeOvertime ? overtimeHoursPerWeek : 0,
      status: filingStatus,
      year: taxYear,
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
          label="Conversion direction"
          options={[
            { value: 'hourly_to_salary', label: 'Hourly to Salary' },
            { value: 'salary_to_hourly', label: 'Salary to Hourly' },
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
        {mode === 'hourly_to_salary' ? (
          <div>
            <label htmlFor="hs-rate" className="block text-xs font-semibold text-slate-700">
              Hourly Wage ($/hr)
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
                $
              </span>
              <input
                id="hs-rate"
                type="number"
                min={0}
                step={0.5}
                value={hourlyRate}
                onChange={(e) => setHourlyRate(Math.max(0, Number(e.target.value) || 0))}
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>
        ) : (
          <div>
            <label htmlFor="hs-salary" className="block text-xs font-semibold text-slate-700">
              Annual Salary Before Taxes ($/yr)
            </label>
            <div className="relative mt-1.5">
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
                $
              </span>
              <input
                id="hs-salary"
                type="number"
                min={0}
                step={500}
                value={annualSalaryInput}
                onChange={(e) =>
                  setAnnualSalaryInput(Math.max(0, Number(e.target.value) || 0))
                }
                className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>
        )}

        <div>
          <label htmlFor="hs-hours" className="block text-xs font-semibold text-slate-700">
            Regular Hours Per Week
          </label>
          <input
            id="hs-hours"
            type="number"
            min={1}
            max={84}
            value={hoursPerWeek}
            onChange={(e) =>
              setHoursPerWeek(Math.max(1, Math.min(84, Number(e.target.value) || 1)))
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label htmlFor="hs-unpaid" className="block text-xs font-semibold text-slate-700">
            Unpaid Weeks Off Per Year
          </label>
          <input
            id="hs-unpaid"
            type="number"
            min={0}
            max={50}
            value={unpaidWeeksOff}
            onChange={(e) =>
              setUnpaidWeeksOff(Math.max(0, Math.min(50, Number(e.target.value) || 0)))
            }
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label htmlFor="hs-status" className="block text-xs font-semibold text-slate-700">
            Tax Filing Status
          </label>
          <select
            id="hs-status"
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

      <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
        <label
          htmlFor="hs-ot-toggle"
          className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-800"
        >
          <input
            id="hs-ot-toggle"
            type="checkbox"
            checked={includeOvertime}
            onChange={(e) => setIncludeOvertime(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
          />
          Add weekly overtime hours (paid at 1.5x)
        </label>

        {includeOvertime && (
          <div className="flex items-center gap-2">
            <label htmlFor="hs-ot-hours" className="text-xs font-medium text-slate-600">
              OT hrs/wk:
            </label>
            <input
              id="hs-ot-hours"
              type="number"
              min={0}
              max={40}
              value={overtimeHoursPerWeek}
              onChange={(e) =>
                setOvertimeHoursPerWeek(Math.max(0, Math.min(40, Number(e.target.value) || 0)))
              }
              className="w-20 rounded border border-slate-300 bg-white px-2.5 py-1 text-sm tabular-nums text-slate-900"
            />
          </div>
        )}
      </div>

      <LedgerStatement
        badge={`${formatPercent(result.effectiveFederalAndFicaRate)} Fed + FICA`}
        primaryLabel={
          mode === 'hourly_to_salary' ? 'Annual Pay Before Taxes' : 'Equivalent Hourly Wage'
        }
        primaryValue={
          mode === 'hourly_to_salary'
            ? formatUSD(result.annualGross)
            : `${formatUSD(result.effectiveHourlyRate)}/hr`
        }
        primarySubtext={`${result.paidWeeksPerYear} paid weeks (${formatUSD(result.effectiveHourlyRate)}/hr)`}
        secondaryLabel={`Estimated ${taxYear} Take-Home Pay`}
        secondaryValue={formatUSD(result.annualNet)}
        secondarySubtext={`${formatUSD(result.biweeklyNet)} every 2 weeks · ${formatUSD(result.monthlyNet)}/mo`}
        rows={[
          {
            label: 'Regular Annual Pay',
            value: formatUSD(result.regularAnnualPay),
            tone: 'neutral',
          },
          ...(result.overtimeAnnualPay > 0
            ? [
                {
                  label: 'Overtime Pay (1.5x)',
                  value: `+${formatUSD(result.overtimeAnnualPay)}`,
                  tone: 'gain' as const,
                },
              ]
            : []),
          {
            label: `Federal Income Tax (${taxYear})`,
            value: `-${formatUSD(result.federalIncomeTax)}`,
            tone: 'deduction',
          },
          {
            label: 'Social Security & Medicare (7.65%)',
            value: `-${formatUSD(result.ficaTax)}`,
            tone: 'deduction',
          },
        ]}
      >
        <div className="overflow-x-auto border-t border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Pay Period</th>
                <th className="px-5 py-2.5 font-semibold text-right">Before Taxes</th>
                <th className="px-5 py-2.5 font-semibold text-right">Take-Home (After Fed &amp; FICA)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white tabular-nums">
              <tr>
                <td className="px-5 py-2.5 font-medium text-slate-700">Monthly (12/yr)</td>
                <td className="px-5 py-2.5 text-right text-slate-600">{formatUSD(result.monthlyGross)}</td>
                <td className="px-5 py-2.5 text-right font-semibold text-emerald-700">{formatUSD(result.monthlyNet)}</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-medium text-slate-700">Every 2 Weeks (26/yr)</td>
                <td className="px-5 py-2.5 text-right text-slate-600">{formatUSD(result.biweeklyGross)}</td>
                <td className="px-5 py-2.5 text-right font-semibold text-emerald-700">{formatUSD(result.biweeklyNet)}</td>
              </tr>
              <tr>
                <td className="px-5 py-2.5 font-medium text-slate-700">Weekly (52/yr)</td>
                <td className="px-5 py-2.5 text-right text-slate-600">{formatUSD(result.weeklyGross)}</td>
                <td className="px-5 py-2.5 text-right font-semibold text-emerald-700">{formatUSD(result.weeklyNet)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </LedgerStatement>

      <ShareResultBar
        leftText={
          <span>
            Federal Tax: <strong className="tabular-nums text-slate-800">{formatUSD(result.federalIncomeTax)}</strong> · Social Security &amp; Medicare: <strong className="tabular-nums text-slate-800">{formatUSD(result.ficaTax)}</strong>
          </span>
        }
        copied={copied}
        onCopy={handleCopyLink}
      />
    </div>
  );
}
