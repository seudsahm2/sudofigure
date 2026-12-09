import type { FilingStatus, TaxYear } from '@/data/federal-tax';
import { getMinWageStateByCode } from '@/data/min-wage-2027';
import {
  calculateFederalTaxSavings,
  calculateFicaTax,
} from '@/lib/calculators/federalTax';
import { calculateStatePaycheckTaxes } from '@/lib/calculators/stateTax';

export type PayFrequency = 'weekly' | 'biweekly' | 'semi-monthly' | 'monthly';

export const PAY_PERIODS_PER_YEAR: Record<PayFrequency, number> = {
  weekly: 52,
  biweekly: 26,
  'semi-monthly': 24,
  monthly: 12,
};

export interface PaycheckBreakdown {
  taxYear: TaxYear;
  hourlyRate: number;
  annualGross: number;
  federalIncomeTax: number;
  ficaTax: number;
  stateIncomeTax: number;
  statePayrollLevies: number;
  totalTaxes: number;
  annualNet: number;
  netPerPaycheck: number;
  grossPerPaycheck: number;
  taxYearDataLabel: string;
}

export interface MinWageComparisonParams {
  stateCode: string;
  customHourlyWage2027?: number;
  hoursPerWeek: number;
  weeksPerYear?: number;
  payFrequency: PayFrequency;
  filingStatus: FilingStatus;
  isTipped?: boolean;
}

export interface MinWageComparisonResult {
  stateCode: string;
  stateName: string;
  payFrequency: PayFrequency;
  periodsPerYear: number;
  year2026: PaycheckBreakdown;
  year2027: PaycheckBreakdown;
  hourlyRaise: number;
  annualGrossDelta: number;
  annualNetDelta: number;
  monthlyNetDelta: number;
  perPaycheckNetDelta: number;
}

function computeSingleYearPaycheck(params: {
  stateCode: string;
  hourlyRate: number;
  hoursPerWeek: number;
  weeksPerYear: number;
  periodsPerYear: number;
  filingStatus: FilingStatus;
  taxYear: TaxYear;
}): PaycheckBreakdown {
  const {
    stateCode,
    hourlyRate,
    hoursPerWeek,
    weeksPerYear,
    periodsPerYear,
    filingStatus,
    taxYear,
  } = params;

  const safeRate = Math.max(0, hourlyRate);
  const safeHours = Math.max(0, hoursPerWeek);
  const annualGross = safeRate * safeHours * weeksPerYear;

  const fed = calculateFederalTaxSavings({
    agi: annualGross,
    filingStatus,
    taxYear,
    schedule1ADeduction: 0,
  });
  const fica = calculateFicaTax(annualGross, filingStatus, taxYear);
  const state = calculateStatePaycheckTaxes({
    stateCode,
    annualGrossWages: annualGross,
    filingStatus,
    taxYear,
  });

  const federalIncomeTax = fed.taxWithoutDeduction;
  const ficaTax = fica.totalFicaTax;
  const stateIncomeTax = state.stateIncomeTax;
  const statePayrollLevies = state.employeePayrollLevies;
  const totalTaxes =
    federalIncomeTax + ficaTax + stateIncomeTax + statePayrollLevies;
  const annualNet = Math.max(0, annualGross - totalTaxes);

  return {
    taxYear,
    hourlyRate: safeRate,
    annualGross,
    federalIncomeTax,
    ficaTax,
    stateIncomeTax,
    statePayrollLevies,
    totalTaxes,
    annualNet,
    netPerPaycheck: annualNet / periodsPerYear,
    grossPerPaycheck: annualGross / periodsPerYear,
    taxYearDataLabel: state.taxYearDataLabel,
  };
}

/**
 * Computes 2026 vs. 2027 net paycheck comparison for any of the 16 states
 * raising their minimum wage on January 1, 2027.
 */
export function calculateMinWagePaycheckComparison(
  params: MinWageComparisonParams
): MinWageComparisonResult {
  const {
    stateCode,
    customHourlyWage2027,
    hoursPerWeek,
    weeksPerYear = 52,
    payFrequency,
    filingStatus,
    isTipped = false,
  } = params;

  const stateInfo = getMinWageStateByCode(stateCode);
  if (!stateInfo) {
    throw new Error(`Unknown minimum wage state code: ${stateCode}`);
  }

  const periodsPerYear = PAY_PERIODS_PER_YEAR[payFrequency];
  const default2026Rate = isTipped
    ? stateInfo.wage2026Tipped
    : stateInfo.wage2026Standard;
  const default2027Rate = isTipped
    ? stateInfo.wage2027Tipped
    : stateInfo.wage2027Standard;

  const rate2027 = customHourlyWage2027 ?? default2027Rate;
  // Preserve statutory 2026->2027 raise delta if user uses default; otherwise compare against 2026 statutory rate
  const rate2026 = default2026Rate;

  const year2026 = computeSingleYearPaycheck({
    stateCode: stateInfo.code,
    hourlyRate: rate2026,
    hoursPerWeek,
    weeksPerYear,
    periodsPerYear,
    filingStatus,
    taxYear: 2026,
  });

  const year2027 = computeSingleYearPaycheck({
    stateCode: stateInfo.code,
    hourlyRate: rate2027,
    hoursPerWeek,
    weeksPerYear,
    periodsPerYear,
    filingStatus,
    taxYear: 2027,
  });

  const annualNetDelta = year2027.annualNet - year2026.annualNet;

  return {
    stateCode: stateInfo.code,
    stateName: stateInfo.name,
    payFrequency,
    periodsPerYear,
    year2026,
    year2027,
    hourlyRaise: rate2027 - rate2026,
    annualGrossDelta: year2027.annualGross - year2026.annualGross,
    annualNetDelta,
    monthlyNetDelta: annualNetDelta / 12,
    perPaycheckNetDelta: year2027.netPerPaycheck - year2026.netPerPaycheck,
  };
}
