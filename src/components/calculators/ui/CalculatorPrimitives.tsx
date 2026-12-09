import type { ReactNode } from 'react';

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

export function SegmentedControl<T extends string | number>({
  label,
  options,
  value,
  onChange,
  accent = 'navy',
}: {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  accent?: 'navy' | 'emerald';
}) {
  const activeClass =
    accent === 'emerald'
      ? 'bg-emerald-600 text-white'
      : 'bg-slate-900 text-white';

  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1"
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(opt.value)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
              isActive
                ? activeClass
                : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export interface LedgerRow {
  label: string;
  value: string;
  tone?: 'neutral' | 'deduction' | 'gain';
}

export function LedgerStatement({
  badge,
  primaryLabel,
  primaryValue,
  primarySubtext,
  secondaryLabel,
  secondaryValue,
  secondarySubtext,
  rows,
  footerNote,
  children,
}: {
  eyebrow?: string;
  badge?: string;
  primaryLabel: string;
  primaryValue: string;
  primarySubtext: string;
  secondaryLabel: string;
  secondaryValue: string;
  secondarySubtext: string;
  rows?: LedgerRow[];
  footerNote?: string;
  children?: ReactNode;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      {/* Clean Two-Column Answer Summary */}
      <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="bg-emerald-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-emerald-900">
              {primaryLabel}
            </span>
            {badge && (
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 tabular-nums">
                {badge}
              </span>
            )}
          </div>
          <div className="mt-1.5 text-3xl font-bold tracking-tight tabular-nums text-emerald-700 sm:text-4xl">
            {primaryValue}
          </div>
          <div className="mt-1 text-xs text-slate-600">{primarySubtext}</div>
        </div>

        <div className="bg-slate-50/50 p-5">
          <div className="text-xs font-semibold text-slate-600">
            {secondaryLabel}
          </div>
          <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums text-slate-900 sm:text-3xl">
            {secondaryValue}
          </div>
          <div className="mt-1 text-xs text-slate-600">{secondarySubtext}</div>
        </div>
      </div>

      {/* Plain-English Breakdown Rows */}
      {rows && rows.length > 0 && (
        <dl className="divide-y divide-slate-100 border-t border-slate-200 px-5 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-slate-600">{row.label}</dt>
              <dd
                className={`font-semibold tabular-nums ${
                  row.tone === 'gain'
                    ? 'text-emerald-700'
                    : row.tone === 'deduction'
                      ? 'text-slate-700'
                      : 'text-slate-900'
                }`}
              >
                {row.value}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {children}

      {footerNote && (
        <div className="border-t border-slate-100 bg-slate-50 px-5 py-2.5 text-xs text-slate-500">
          {footerNote}
        </div>
      )}
    </div>
  );
}

export function ShareResultBar({
  leftText,
  copied,
  onCopy,
}: {
  leftText: ReactNode;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
      <div className="text-slate-500">{leftText}</div>
      <button
        type="button"
        onClick={onCopy}
        className={`rounded-lg border px-3.5 py-1.5 font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-600 ${
          copied
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        {copied ? 'Link Copied!' : 'Share This Result'}
      </button>
    </div>
  );
}
