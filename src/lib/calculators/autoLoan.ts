import type { FilingStatus, TaxYear } from '@/data/federal-tax';
import { calculateFederalTaxSavings } from '@/lib/calculators/federalTax';
import { calculateCarLoanInterestDeduction } from '@/lib/calculators/obbbaDeductions';

export interface AutoLoanYearRow {
  year: number;
  interestPaid: number;
  principalPaid: number;
  endingBalance: number;
}

export interface AutoLoanTaxParams {
  loanAmount: number;
  aprPercent: number;
  termMonths: number;
  filingStatus: FilingStatus;
  taxYear: TaxYear;
  magi: number;
  businessInterestClaimed?: number;
  meetsVehicleAndLoanGates?: boolean;
}

export interface AutoLoanTaxResult {
  monthlyPayment: number;
  year1InterestPaid: number;
  eligibleDeduction: number;
  federalTaxSavings: number;
  inPhaseoutRange: boolean;
  isFullyPhasedOut: boolean;
  schedule: AutoLoanYearRow[];
}

/**
 * Computes monthly amortization, 5-year interest schedule, and IRC § 163(h)(4)
 * Schedule 1-A Part IV federal tax savings for qualifying new US-assembled vehicles.
 */
export function calculateAutoLoanTaxSavings(
  params: AutoLoanTaxParams
): AutoLoanTaxResult {
  const {
    loanAmount,
    aprPercent,
    termMonths,
    filingStatus,
    taxYear,
    magi,
    businessInterestClaimed = 0,
    meetsVehicleAndLoanGates = true,
  } = params;

  const principal = Math.max(0, loanAmount);
  const months = Math.max(1, Math.min(120, Math.round(termMonths)));
  const monthlyRate = Math.max(0, aprPercent) / 100 / 12;

  let monthlyPayment = 0;
  if (principal > 0) {
    if (monthlyRate === 0) {
      monthlyPayment = principal / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyPayment = (principal * (monthlyRate * factor)) / (factor - 1);
    }
  }

  let balance = principal;
  const schedule: AutoLoanYearRow[] = [];
  const totalYears = Math.min(5, Math.ceil(months / 12));

  for (let yr = 1; yr <= totalYears; yr++) {
    let yearInterest = 0;
    let yearPrincipal = 0;
    const monthsInYear = Math.min(12, months - (yr - 1) * 12);

    for (let m = 0; m < monthsInYear; m++) {
      if (balance <= 0) break;
      const interest = balance * monthlyRate;
      const prin = Math.min(balance, Math.max(0, monthlyPayment - interest));
      yearInterest += interest;
      yearPrincipal += prin;
      balance = Math.max(0, balance - prin);
    }

    schedule.push({
      year: yr,
      interestPaid: yearInterest,
      principalPaid: yearPrincipal,
      endingBalance: balance,
    });
  }

  const year1InterestPaid = schedule[0]?.interestPaid ?? 0;

  const eligibleDeduction = calculateCarLoanInterestDeduction({
    totalQualifiedInterestPaid: year1InterestPaid,
    businessInterestClaimed,
    filingStatus,
    magi,
    meetsVehicleAndLoanGates,
  });

  const savings = calculateFederalTaxSavings({
    agi: magi,
    filingStatus,
    taxYear,
    schedule1ADeduction: eligibleDeduction,
  });

  const phaseoutStart = filingStatus === 'mfj' ? 200000 : 100000;
  const phaseoutEnd = filingStatus === 'mfj' ? 250000 : 150000;

  return {
    monthlyPayment,
    year1InterestPaid,
    eligibleDeduction,
    federalTaxSavings: savings.federalTaxSavings,
    inPhaseoutRange: magi > phaseoutStart && magi < phaseoutEnd,
    isFullyPhasedOut: magi >= phaseoutEnd,
    schedule,
  };
}
