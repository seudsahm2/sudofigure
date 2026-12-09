import { useEffect, useMemo, useState } from 'react';
import type { FilingStatus, TaxYear } from '@/data/federal-tax';
import { calculateAutoLoanTaxSavings } from '@/lib/calculators/autoLoan';
import {
  buildShareableUrl,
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

const FILING_STATUS_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  mfj: 'Married Filing Jointly',
  hoh: 'Head of Household',
  mfs: 'Married Filing Separately (Eligible)',
};

export default function AutoLoanTaxCalculator() {
  const [loanAmount, setLoanAmount] = useState<number>(42000);
  const [aprPercent, setAprPercent] = useState<number>(6.49);
  const [termMonths, setTermMonths] = useState<number>(60);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  const [taxYear, setTaxYear] = useState<TaxYear>(2026);
  const [magi, setMagi] = useState<number>(85000);
  const [businessInterestClaimed, setBusinessInterestClaimed] = useState<number>(0);

  const [post2024FirstLien, setPost2024FirstLien] = useState<boolean>(true);
  const [newPersonalUnder14k, setNewPersonalUnder14k] = useState<boolean>(true);
  const [usAssemblyAndVin, setUsAssemblyAndVin] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    const qLoan = readQueryNumber('loan', 42000);
    if (qLoan >= 0) setLoanAmount(qLoan);
    const qApr = readQueryNumber('apr', 6.49);
    if (qApr >= 0) setAprPercent(qApr);
    const qTerm = readQueryNumber('term', 60);
    if (qTerm >= 12 && qTerm <= 96) setTermMonths(qTerm);
    const qStatus = readQueryString('status') as FilingStatus | null;
    if (qStatus && qStatus in FILING_STATUS_LABELS) setFilingStatus(qStatus);
    const qYear = readQueryNumber('year', 2026);
    if (qYear === 2026 || qYear === 2027) setTaxYear(qYear);
    const qMagi = readQueryNumber('magi', 85000);
    if (qMagi >= 0) setMagi(qMagi);
    const qBiz = readQueryNumber('biz', 0);
    if (qBiz >= 0) setBusinessInterestClaimed(qBiz);
    setPost2024FirstLien(readQueryBoolean('g1', true));
    setNewPersonalUnder14k(readQueryBoolean('g2', true));
    setUsAssemblyAndVin(readQueryBoolean('g3', true));
  }, []);

  const meetsAllGates = post2024FirstLien && newPersonalUnder14k && usAssemblyAndVin;

  const result = useMemo(
    () =>
      calculateAutoLoanTaxSavings({
        loanAmount,
        aprPercent,
        termMonths,
        filingStatus,
        taxYear,
        magi,
        businessInterestClaimed,
        meetsVehicleAndLoanGates: meetsAllGates,
      }),
    [
      loanAmount,
      aprPercent,
      termMonths,
      filingStatus,
      taxYear,
      magi,
      businessInterestClaimed,
      meetsAllGates,
    ]
  );

  const handleCopyLink = async () => {
    const url = buildShareableUrl({
      loan: loanAmount,
      apr: aprPercent,
      term: termMonths,
      status: filingStatus,
      year: taxYear,
      magi,
      biz: businessInterestClaimed,
      g1: post2024FirstLien ? 1 : 0,
      g2: newPersonalUnder14k ? 1 : 0,
      g3: usAssemblyAndVin ? 1 : 0,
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
        <span className="text-xs font-semibold text-slate-600">
          New US-Built Personal Vehicle Loan Interest Deduction
        </span>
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="al-amount" className="block text-xs font-semibold text-slate-700">
            Loan Amount ($)
          </label>
          <input
            id="al-amount"
            type="number"
            min={0}
            step={500}
            value={loanAmount}
            onChange={(e) => setLoanAmount(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label htmlFor="al-apr" className="block text-xs font-semibold text-slate-700">
            Interest Rate (APR %)
          </label>
          <input
            id="al-apr"
            type="number"
            min={0}
            max={35}
            step={0.1}
            value={aprPercent}
            onChange={(e) => setAprPercent(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label htmlFor="al-term" className="block text-xs font-semibold text-slate-700">
            Loan Length
          </label>
          <select
            id="al-term"
            value={termMonths}
            onChange={(e) => setTermMonths(Number(e.target.value))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          >
            {[36, 48, 60, 72, 84].map((m) => (
              <option key={m} value={m}>
                {m} months ({m / 12} years)
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="al-status" className="block text-xs font-semibold text-slate-700">
            Tax Filing Status
          </label>
          <select
            id="al-status"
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
          <label htmlFor="al-magi" className="block text-xs font-semibold text-slate-700">
            Estimated {taxYear} Income / MAGI ($)
          </label>
          <input
            id="al-magi"
            type="number"
            min={0}
            step={1000}
            value={magi}
            onChange={(e) => setMagi(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        <div>
          <label htmlFor="al-biz" className="block text-xs font-semibold text-slate-700">
            Business-Use Interest ($)
          </label>
          <input
            id="al-biz"
            type="number"
            min={0}
            step={100}
            value={businessInterestClaimed}
            onChange={(e) => setBusinessInterestClaimed(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>
      </div>

      <fieldset className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <legend className="px-1 text-xs font-bold text-slate-700">
          Vehicle &amp; Loan Requirements
        </legend>
        <div className="mt-2 space-y-2 text-xs text-slate-700">
          <label htmlFor="al-gate-1" className="flex cursor-pointer items-center gap-2">
            <input
              id="al-gate-1"
              type="checkbox"
              checked={post2024FirstLien}
              onChange={(e) => setPost2024FirstLien(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            Loan started after December 31, 2024 (first-lien auto loan)
          </label>
          <label htmlFor="al-gate-2" className="flex cursor-pointer items-center gap-2">
            <input
              id="al-gate-2"
              type="checkbox"
              checked={newPersonalUnder14k}
              onChange={(e) => setNewPersonalUnder14k(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            Brand-new personal vehicle under 14,000 lbs (no used cars or leases)
          </label>
          <label htmlFor="al-gate-3" className="flex cursor-pointer items-center gap-2">
            <input
              id="al-gate-3"
              type="checkbox"
              checked={usAssemblyAndVin}
              onChange={(e) => setUsAssemblyAndVin(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            Final assembly in the United States &amp; VIN listed on return
          </label>
        </div>
      </fieldset>

      {!meetsAllGates && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs font-medium text-amber-950">
          All three vehicle and loan requirements must be met to claim this deduction ($0 eligible).
        </div>
      )}

      {(result.inPhaseoutRange || result.isFullyPhasedOut) && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950">
          <strong>Income Phaseout Applied:</strong>{' '}
          {result.isFullyPhasedOut
            ? `Your income reaches the phaseout limit (${filingStatus === 'mfj' ? '$250,000' : '$150,000'}), reducing the deduction to $0.`
            : `Your deduction is reduced by $200 per $1,000 (or part of $1,000) above ${filingStatus === 'mfj' ? '$200,000' : '$100,000'}.`}
        </div>
      )}

      <LedgerStatement
        badge={`Est. Payment: ${formatUSD(result.monthlyPayment)}/mo`}
        primaryLabel="Year-1 Federal Tax Savings"
        primaryValue={formatUSD(result.federalTaxSavings)}
        primarySubtext={`From ${formatUSD(result.eligibleDeduction)} eligible deduction`}
        secondaryLabel="Total Year-1 Interest Paid"
        secondaryValue={formatUSD(result.year1InterestPaid)}
        secondarySubtext="Up to $10,000/yr per tax return"
      >
        <div className="overflow-x-auto border-t border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-2.5 font-semibold">Loan Year</th>
                <th className="px-5 py-2.5 font-semibold text-right">Interest Paid</th>
                <th className="px-5 py-2.5 font-semibold text-right">Principal Paid</th>
                <th className="px-5 py-2.5 font-semibold text-right">Ending Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white tabular-nums">
              {result.schedule.map((row) => (
                <tr key={row.year}>
                  <td className="px-5 py-2 font-medium text-slate-800">Year {row.year}</td>
                  <td className="px-5 py-2 text-right font-semibold text-emerald-700">{formatUSD(row.interestPaid)}</td>
                  <td className="px-5 py-2 text-right text-slate-700">{formatUSD(row.principalPaid)}</td>
                  <td className="px-5 py-2 text-right text-slate-500">{formatUSD(row.endingBalance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </LedgerStatement>

      <ShareResultBar
        leftText={<span>Married Filing Separately filers are eligible ($100,000 limit).</span>}
        copied={copied}
        onCopy={handleCopyLink}
      />
    </div>
  );
}
