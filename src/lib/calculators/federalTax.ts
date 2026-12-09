import {
  FEDERAL_TAX_DATA,
  type FilingStatus,
  type TaxYear,
} from '@/data/federal-tax';

export type { FilingStatus, TaxYear };

export interface FicaTaxResult {
  socialSecurityTax: number;
  medicareBaseTax: number;
  additionalMedicareTax: number;
  totalFicaTax: number;
}

export interface FederalTaxSavingsParams {
  agi: number;
  filingStatus: FilingStatus;
  taxYear: TaxYear;
  itemizedDeduction?: number;
  schedule1ADeduction: number;
}

export interface FederalTaxSavingsResult {
  taxWithoutDeduction: number;
  taxWithDeduction: number;
  federalTaxSavings: number;
  taxableIncomeBefore: number;
  taxableIncomeAfter: number;
}

/**
 * Computes progressive federal income tax for a given taxable income,
 * filing status, and tax year (2026 IRS Rev. Proc. 2025-32 or 2027 IRS Rev. Proc. 2026-35).
 */
export function calculateFederalTax(
  taxableIncome: number,
  filingStatus: FilingStatus,
  taxYear: TaxYear
): number {
  if (taxableIncome <= 0) return 0;

  const brackets = FEDERAL_TAX_DATA[taxYear].brackets[filingStatus];
  let tax = 0;
  let prevBound = 0;

  for (const bracket of brackets) {
    const upperBound = bracket.upTo ?? Infinity;
    if (taxableIncome <= prevBound) break;

    const taxableInBracket = Math.min(taxableIncome, upperBound) - prevBound;
    if (taxableInBracket > 0) {
      tax += taxableInBracket * bracket.rate;
    }
    prevBound = upperBound;
  }

  return tax;
}

/**
 * Computes employee FICA payroll taxes (6.2% Social Security up to annual wage base,
 * 1.45% base Medicare on all wages, plus 0.9% Additional Medicare above filing-status threshold).
 */
export function calculateFicaTax(
  grossWages: number,
  filingStatus: FilingStatus,
  taxYear: TaxYear
): FicaTaxResult {
  const wages = Math.max(0, grossWages);
  const { fica } = FEDERAL_TAX_DATA[taxYear];

  const ssTaxableWages = Math.min(wages, fica.socialSecurityWageBase);
  const socialSecurityTax = ssTaxableWages * fica.socialSecurityRate;

  const medicareBaseTax = wages * fica.medicareBaseRate;
  const additionalThreshold = fica.additionalMedicareThreshold[filingStatus];
  const additionalMedicareTax =
    Math.max(0, wages - additionalThreshold) * fica.additionalMedicareRate;

  return {
    socialSecurityTax,
    medicareBaseTax,
    additionalMedicareTax,
    totalFicaTax: socialSecurityTax + medicareBaseTax + additionalMedicareTax,
  };
}

/**
 * Computes exact progressive bracket-delta federal tax savings from Schedule 1-A deductions.
 * Schedule 1-A deductions sit below AGI alongside the Standard or Itemized Deduction.
 */
export function calculateFederalTaxSavings(
  params: FederalTaxSavingsParams
): FederalTaxSavingsResult {
  const {
    agi,
    filingStatus,
    taxYear,
    itemizedDeduction = 0,
    schedule1ADeduction,
  } = params;

  const stdDeduction = FEDERAL_TAX_DATA[taxYear].standardDeduction[filingStatus];
  const chosenDeduction = Math.max(stdDeduction, Math.max(0, itemizedDeduction));
  const safeAgi = Math.max(0, agi);
  const safeSchedule1A = Math.max(0, schedule1ADeduction);

  const taxableIncomeBefore = Math.max(0, safeAgi - chosenDeduction);
  const taxableIncomeAfter = Math.max(0, safeAgi - chosenDeduction - safeSchedule1A);

  const taxWithoutDeduction = calculateFederalTax(taxableIncomeBefore, filingStatus, taxYear);
  const taxWithDeduction = calculateFederalTax(taxableIncomeAfter, filingStatus, taxYear);

  return {
    taxWithoutDeduction,
    taxWithDeduction,
    federalTaxSavings: taxWithoutDeduction - taxWithDeduction,
    taxableIncomeBefore,
    taxableIncomeAfter,
  };
}

/**
 * Returns the marginal federal tax bracket rate (as a decimal, e.g. 0.22)
 * for a given taxable income, filing status, and tax year.
 */
export function getMarginalFederalTaxRate(
  taxableIncome: number,
  filingStatus: FilingStatus,
  taxYear: TaxYear
): number {
  const brackets = FEDERAL_TAX_DATA[taxYear].brackets[filingStatus];
  if (taxableIncome <= 0) return brackets[0]?.rate ?? 0.1;

  for (const bracket of brackets) {
    if (bracket.upTo === null || taxableIncome <= bracket.upTo) {
      return bracket.rate;
    }
  }
  return brackets[brackets.length - 1]?.rate ?? 0.37;
}
