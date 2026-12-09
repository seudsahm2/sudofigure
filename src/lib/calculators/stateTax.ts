import { FEDERAL_TAX_DATA, type FilingStatus, type TaxYear } from '@/data/federal-tax';
import { getStateTaxConfig, type TaxBracket } from '@/data/state-tax-2027';

export interface StatePaycheckTaxParams {
  stateCode: string;
  annualGrossWages: number;
  filingStatus: FilingStatus;
  taxYear: TaxYear;
  dependents?: number;
}

export interface StatePaycheckTaxResult {
  stateIncomeTax: number;
  employeePayrollLevies: number;
  levyBreakdown: Array<{ name: string; amount: number }>;
  totalStateDeductions: number;
  taxYearDataLabel: string;
}

function computeBracketTax(taxableIncome: number, brackets: TaxBracket[]): number {
  if (taxableIncome <= 0) return 0;
  let tax = 0;
  let prevBound = 0;

  for (const bracket of brackets) {
    const upperBound = bracket.upTo ?? Infinity;
    if (taxableIncome <= prevBound) break;

    const slice = Math.min(taxableIncome, upperBound) - prevBound;
    if (slice > 0) {
      tax += slice * bracket.rate;
    }
    prevBound = upperBound;
  }

  return tax;
}

function computeCtPersonalExemption(
  grossWages: number,
  filingStatus: FilingStatus,
  baseExemption: number
): number {
  const phaseoutStartMap: Record<FilingStatus, number> = {
    single: 30000,
    hoh: 38000,
    mfj: 48000,
    mfs: 24000,
  };
  const threshold = phaseoutStartMap[filingStatus];
  if (grossWages <= threshold) return baseExemption;

  const excess = grossWages - threshold;
  const reduction = Math.ceil(excess / 1000) * 1000;
  return Math.max(0, baseExemption - reduction);
}

function computeRiPhaseoutFactor(grossWages: number, taxYear: TaxYear): number {
  const start = taxYear === 2026 ? 261000 : 269550;
  const step = taxYear === 2026 ? 7450 : 7700;
  if (grossWages <= start) return 1;

  const stepsOver = Math.ceil((grossWages - start) / step);
  return Math.max(0, 1 - stepsOver * 0.2);
}

function computeMaineStdDeduction(
  grossWages: number,
  filingStatus: FilingStatus,
  taxYear: TaxYear,
  baseStdDed: number
): number {
  const ranges: Record<FilingStatus, [number, number]> =
    taxYear === 2026
      ? {
          single: [102250, 177250],
          mfs: [102250, 177250],
          hoh: [153400, 228400],
          mfj: [204550, 354550],
        }
      : {
          single: [105400, 180400],
          mfs: [105400, 180400],
          hoh: [158100, 233100],
          mfj: [210850, 360850],
        };

  const [start, end] = ranges[filingStatus];
  if (grossWages <= start) return baseStdDed;
  if (grossWages >= end) return 0;

  const remainingRatio = (end - grossWages) / (end - start);
  return baseStdDed * remainingRatio;
}

/**
 * Computes annual state income tax and mandatory employee payroll levies
 * across verified 2026/2027 state schedules.
 */
export function calculateStatePaycheckTaxes(
  params: StatePaycheckTaxParams
): StatePaycheckTaxResult {
  const {
    stateCode,
    annualGrossWages,
    filingStatus,
    taxYear,
    dependents = 0,
  } = params;

  const code = stateCode.toUpperCase();
  const safeWages = Math.max(0, annualGrossWages);
  const { config, schedule } = getStateTaxConfig(code, taxYear);

  let stateIncomeTax = 0;

  if (config.taxModel === 'none') {
    stateIncomeTax = 0;
  } else if (config.taxModel === 'flat_threshold') {
    const threshold = config.zeroTaxThreshold ?? 0;
    const rate = schedule.brackets[filingStatus][0]?.rate ?? 0;
    stateIncomeTax =
      safeWages <= threshold ? 0 : (safeWages - threshold) * rate;
  } else {
    // Progressive state models
    let stdDed = schedule.standardDeduction[filingStatus];
    let exemptionDed = 0;
    let exemptionCredit = 0;
    let taxableIncome = safeWages;

    if (config.exemptionType === 'federal_taxable_income') {
      // Montana & Colorado start from Federal Taxable Income
      const fedStdDed = FEDERAL_TAX_DATA[taxYear].standardDeduction[filingStatus];
      taxableIncome = Math.max(0, safeWages - fedStdDed);

      // Colorado: If Federal AGI > $300,000, add back federal std/itemized deduction above $1,000 ($2,000 MFJ)
      if (code === 'CO' && safeWages > 300000) {
        const maxAllowedDed = filingStatus === 'mfj' ? 2000 : 1000;
        const addback = Math.max(0, fedStdDed - maxAllowedDed);
        taxableIncome += addback;
      }
    } else if (config.exemptionType === 'ct_phaseout') {
      exemptionDed = computeCtPersonalExemption(
        safeWages,
        filingStatus,
        schedule.personalExemptionAmount[filingStatus]
      );
      taxableIncome = Math.max(0, safeWages - exemptionDed);
    } else if (config.exemptionType === 'credit') {
      exemptionCredit =
        schedule.personalExemptionAmount[filingStatus] +
        dependents * schedule.dependentExemptionAmount;
      taxableIncome = Math.max(0, safeWages - stdDed);
    } else if (config.exemptionType === 'deduction') {
      if (code === 'NJ') {
        const njFilingThreshold =
          filingStatus === 'single' || filingStatus === 'mfs' ? 10000 : 20000;
        if (safeWages <= njFilingThreshold) {
          taxableIncome = 0;
        } else {
          exemptionDed =
            schedule.personalExemptionAmount[filingStatus] +
            dependents * schedule.dependentExemptionAmount;
          taxableIncome = Math.max(0, safeWages - exemptionDed);
        }
      } else if (code === 'RI') {
        const factor = computeRiPhaseoutFactor(safeWages, taxYear);
        stdDed = stdDed * factor;
        exemptionDed =
          (schedule.personalExemptionAmount[filingStatus] +
            dependents * schedule.dependentExemptionAmount) *
          factor;
        taxableIncome = Math.max(0, safeWages - stdDed - exemptionDed);
      } else if (code === 'ME') {
        stdDed = computeMaineStdDeduction(safeWages, filingStatus, taxYear, stdDed);
        exemptionDed =
          schedule.personalExemptionAmount[filingStatus] +
          dependents * schedule.dependentExemptionAmount;
        taxableIncome = Math.max(0, safeWages - stdDed - exemptionDed);
      } else {
        exemptionDed =
          schedule.personalExemptionAmount[filingStatus] +
          dependents * schedule.dependentExemptionAmount;
        taxableIncome = Math.max(0, safeWages - stdDed - exemptionDed);
      }
    }

    const bracketTax = computeBracketTax(
      taxableIncome,
      schedule.brackets[filingStatus]
    );

    let surtaxAmount = 0;
    if (schedule.surtax) {
      const surtaxThreshold = schedule.surtax.threshold[filingStatus];
      if (taxableIncome > surtaxThreshold) {
        surtaxAmount = (taxableIncome - surtaxThreshold) * schedule.surtax.rate;
      }
    }

    stateIncomeTax = Math.max(0, bracketTax + surtaxAmount - exemptionCredit);

    // Vermont 3% minimum tax for Federal AGI > $150,000
    if (code === 'VT' && safeWages > 150000) {
      stateIncomeTax = Math.max(stateIncomeTax, safeWages * 0.03);
    }
  }

  // Mandatory employee payroll levies (SDI, PFML, TDI, FLI, UI/WF, WA Cares, VT CCC)
  const levyBreakdown = schedule.payrollLevies.map((levy) => {
    const taxableForLevy =
      levy.wageCap === null ? safeWages : Math.min(safeWages, levy.wageCap);
    return {
      name: levy.name,
      amount: taxableForLevy * levy.rate,
    };
  });

  const employeePayrollLevies = levyBreakdown.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  return {
    stateIncomeTax,
    employeePayrollLevies,
    levyBreakdown,
    totalStateDeductions: stateIncomeTax + employeePayrollLevies,
    taxYearDataLabel: schedule.taxYearDataLabel,
  };
}
