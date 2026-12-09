import { useEffect, useMemo, useState } from 'react';
import type { FilingStatus } from '@/data/federal-tax';
import { SOCIAL_SECURITY_2027 } from '@/data/social-security-2027';
import { calculateSocialSecurity2027 } from '@/lib/calculators/socialSecurity';
import {
  buildShareableUrl,
  formatSignedUSD,
  formatUSD,
  readQueryBoolean,
  readQueryNumber,
  readQueryString,
} from '@/lib/format';
import { LedgerStatement, ShareResultBar } from './ui/CalculatorPrimitives';

const FILING_STATUS_LABELS: Record<FilingStatus, string> = {
  single: 'Single',
  mfj: 'Married Filing Jointly',
  hoh: 'Head of Household',
  mfs: 'Married Filing Separately',
};

export default function SocialSecurityCalculator() {
  const [gross2026, setGross2026] = useState<number>(
    SOCIAL_SECURITY_2027.averageRetiredWorkerMonthly.gross2026
  );
  const [partB2026, setPartB2026] = useState<number>(
    SOCIAL_SECURITY_2027.medicarePartB.standardPremium2026
  );
  const [deductPartB, setDeductPartB] = useState<boolean>(true);
  const [filingStatus, setFilingStatus] = useState<FilingStatus>('single');
  const [livedWithSpouseIn2025, setLivedWithSpouseIn2025] = useState<boolean>(true);
  const [magi2025, setMagi2025] = useState<number>(60000);
  const [includePartDIrmaa, setIncludePartDIrmaa] = useState<boolean>(false);
  const [enrolledInPartB2026, setEnrolledInPartB2026] = useState<boolean>(true);
  const [statePaysPartB, setStatePaysPartB] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    const qGross = readQueryNumber('gross', 2095);
    if (qGross >= 0) setGross2026(qGross);

    const qPartB = readQueryNumber('partb26', 202.9);
    if (qPartB >= 0) setPartB2026(qPartB);

    setDeductPartB(readQueryBoolean('deduct', true));
    setIncludePartDIrmaa(readQueryBoolean('partd', false));
    setEnrolledInPartB2026(readQueryBoolean('enrolled26', true));
    setStatePaysPartB(readQueryBoolean('msp', false));
    setLivedWithSpouseIn2025(readQueryBoolean('lived', true));

    const qMagi = readQueryNumber('magi25', 60000);
    if (qMagi >= 0) setMagi2025(qMagi);

    const qStatus = readQueryString('status') as FilingStatus | null;
    if (qStatus && qStatus in FILING_STATUS_LABELS) setFilingStatus(qStatus);
  }, []);

  const result = useMemo(
    () =>
      calculateSocialSecurity2027({
        grossMonthly2026: gross2026,
        partBPremium2026: partB2026,
        deductPartBFromCheck: deductPartB,
        includePartDIrmaa,
        filingStatus,
        livedWithSpouseIn2025,
        magi2025,
        enrolledInPartBIn2026: enrolledInPartB2026,
        statePaysPartB,
      }),
    [
      gross2026,
      partB2026,
      deductPartB,
      includePartDIrmaa,
      filingStatus,
      livedWithSpouseIn2025,
      magi2025,
      enrolledInPartB2026,
      statePaysPartB,
    ]
  );

  const partBIncreaseAbsorbed =
    deductPartB && !statePaysPartB
      ? Math.max(0, result.effectivePartB2027 - partB2026)
      : 0;

  const handleCopyLink = async () => {
    const url = buildShareableUrl({
      gross: gross2026,
      partb26: partB2026,
      deduct: deductPartB ? 1 : 0,
      status: filingStatus,
      magi25: magi2025,
      partd: includePartDIrmaa ? 1 : 0,
      enrolled26: enrolledInPartB2026 ? 1 : 0,
      msp: statePaysPartB ? 1 : 0,
      lived: livedWithSpouseIn2025 ? 1 : 0,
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
      {/* Benefit Amount Slider */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <label htmlFor="ss-gross-2026" className="block text-xs font-semibold text-slate-700">
              Your 2026 Monthly Social Security Check (Before Medicare)
            </label>
            <div className="mt-1.5 flex gap-1.5">
              {[
                { label: '$1,500', val: 1500 },
                { label: '$2,095 Average', val: 2095 },
                { label: '$3,500', val: 3500 },
              ].map((p) => (
                <button
                  key={p.val}
                  type="button"
                  onClick={() => setGross2026(p.val)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    gross2026 === p.val
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-36">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
              $
            </span>
            <input
              id="ss-gross-2026"
              type="number"
              min={0}
              max={6000}
              step={5}
              value={gross2026}
              onChange={(e) => setGross2026(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-7 pr-2.5 text-sm font-bold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        <input
          type="range"
          aria-label="2026 Monthly Social Security Benefit Slider"
          min={400}
          max={5200}
          step={5}
          value={Math.min(5200, Math.max(400, gross2026))}
          onChange={(e) => setGross2026(Number(e.target.value))}
          className="mt-3 w-full accent-emerald-600"
        />
      </div>

      {/* Filing Status & 2025 Income */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="ss-status" className="block text-xs font-semibold text-slate-700">
            Tax Filing Status
          </label>
          <select
            id="ss-status"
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
          <label htmlFor="ss-magi-2025" className="block text-xs font-semibold text-slate-700">
            2025 MAGI (2-Year Medicare IRMAA Lookback)
          </label>
          <div className="relative mt-1.5">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-slate-400">
              $
            </span>
            <input
              id="ss-magi-2025"
              type="number"
              min={0}
              step={1000}
              value={magi2025}
              onChange={(e) => setMagi2025(Math.max(0, Number(e.target.value) || 0))}
              className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-7 pr-3 text-sm font-semibold tabular-nums text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>
      </div>

      {/* Medicare Checkboxes */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label
          htmlFor="ss-deduct-partb"
          className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <span>Deduct Medicare Part B from my check</span>
          <input
            id="ss-deduct-partb"
            type="checkbox"
            checked={deductPartB}
            onChange={(e) => setDeductPartB(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
          />
        </label>

        <label
          htmlFor="ss-partd-irmaa"
          className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
        >
          <span>Include Part D high-income surcharge</span>
          <input
            id="ss-partd-irmaa"
            type="checkbox"
            checked={includePartDIrmaa}
            onChange={(e) => setIncludePartDIrmaa(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-600"
          />
        </label>

        {filingStatus === 'mfs' && (
          <label
            htmlFor="ss-lived-spouse"
            className="flex cursor-pointer items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950 sm:col-span-2"
          >
            <span>Did you live with your spouse at any time in 2025?</span>
            <input
              id="ss-lived-spouse"
              type="checkbox"
              checked={livedWithSpouseIn2025}
              onChange={(e) => setLivedWithSpouseIn2025(e.target.checked)}
              className="h-4 w-4 rounded border-amber-400 text-amber-600 focus:ring-amber-600"
            />
          </label>
        )}
      </div>

      {/* Advanced Hold Harmless */}
      <details className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs">
        <summary className="cursor-pointer font-semibold text-slate-700">
          More Medicare Options (Hold Harmless &amp; 2026 Part B)
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="ss-partb-2026" className="block font-medium text-slate-600">
              2026 Part B Paid ($/mo)
            </label>
            <input
              id="ss-partb-2026"
              type="number"
              min={0}
              step={0.1}
              value={partB2026}
              onChange={(e) => setPartB2026(Math.max(0, Number(e.target.value) || 0))}
              className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 tabular-nums text-slate-900"
            />
          </div>
          <label htmlFor="ss-enrolled-26" className="flex items-center gap-2 pt-4 text-slate-700">
            <input
              id="ss-enrolled-26"
              type="checkbox"
              checked={enrolledInPartB2026}
              onChange={(e) => setEnrolledInPartB2026(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            Enrolled in Part B in 2026
          </label>
          <label htmlFor="ss-msp" className="flex items-center gap-2 pt-4 text-slate-700">
            <input
              id="ss-msp"
              type="checkbox"
              checked={statePaysPartB}
              onChange={(e) => setStatePaysPartB(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-emerald-600"
            />
            State Medicaid pays Part B
          </label>
        </div>
      </details>

      {result.holdHarmlessApplied && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
          <strong>Hold Harmless Protection Applied:</strong> Your 2027 Part B increase is capped at your COLA raise ({formatUSD(result.colaDollarIncrease)}) so your deposit won&apos;t go down.
        </div>
      )}

      {/* Clean Results */}
      <LedgerStatement
        badge={`${formatSignedUSD(result.trueNetMonthlyGain, true)}/mo real gain`}
        primaryLabel="Your 2027 Net Monthly Deposit"
        primaryValue={formatUSD(result.netMonthly2027, true)}
        primarySubtext={`Up from ${formatUSD(result.netMonthly2026, true)} in 2026 (rounded down to $1)`}
        secondaryLabel="2027 Gross Check (+3.6% COLA)"
        secondaryValue={formatUSD(result.grossMonthly2027)}
        secondarySubtext={`+${formatUSD(result.colaDollarIncrease)}/mo before Medicare`}
        rows={[
          {
            label: '2026 Monthly Benefit (Before Medicare)',
            value: formatUSD(gross2026),
            tone: 'neutral',
          },
          {
            label: '2027 COLA Raise (+3.6%)',
            value: `+${formatUSD(result.colaDollarIncrease)}`,
            tone: 'gain',
          },
          {
            label: `2027 Medicare Part B (${result.irmaaTierLabel})`,
            value:
              deductPartB && !statePaysPartB
                ? `-${formatUSD(result.effectivePartB2027)}`
                : '$0.00 (Not deducted)',
            tone: 'deduction',
          },
          ...(result.partDIrmaaSurcharge > 0
            ? [
                {
                  label: '2027 Medicare Part D Surcharge',
                  value: `-${formatUSD(result.partDIrmaaSurcharge)}`,
                  tone: 'deduction' as const,
                },
              ]
            : []),
        ]}
        footerNote={`Medicare Part B increase used ${formatUSD(partBIncreaseAbsorbed)}/mo of your ${formatUSD(result.colaDollarIncrease)}/mo COLA raise.`}
      />

      <ShareResultBar
        leftText={<span>2027 standard Part B premium: $209.40/mo</span>}
        copied={copied}
        onCopy={handleCopyLink}
      />
    </div>
  );
}
