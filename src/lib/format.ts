const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const usdWholeFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatUSD(amount: number, wholeDollars = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return wholeDollars ? usdWholeFormatter.format(safe) : usdFormatter.format(safe);
}

export function formatSignedUSD(amount: number, wholeDollars = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = formatUSD(Math.abs(safe), wholeDollars);
  if (safe > 0.005) return `+${formatted}`;
  if (safe < -0.005) return `-${formatted}`;
  return formatted;
}

export function formatPercent(decimalRate: number, decimals = 1): string {
  const safe = Number.isFinite(decimalRate) ? decimalRate : 0;
  return `${(safe * 100).toFixed(decimals)}%`;
}

export function readQueryString(key: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(key);
}

export function readQueryNumber(key: string, fallback: number): number {
  const raw = readQueryString(key);
  if (raw === null || raw.trim() === '') return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function readQueryBoolean(key: string, fallback: boolean): boolean {
  const raw = readQueryString(key);
  if (raw === null) return fallback;
  if (raw === '1' || raw === 'true') return true;
  if (raw === '0' || raw === 'false') return false;
  return fallback;
}

export function buildShareableUrl(params: Record<string, string | number | boolean>): string {
  if (typeof window === 'undefined') return '';
  const url = new URL(window.location.href);
  url.search = '';
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  return url.toString();
}
