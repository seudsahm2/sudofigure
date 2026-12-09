import type { FilingStatus, TaxYear } from '@/data/federal-tax';
import {
  calculateFederalTaxSavings,
  calculateFicaTax,
} from '@/lib/calculators/federalTax';

export type HourlySalaryMode = 'hourly_to_salary' | 'salary_to_hourly';

export interface HourlyToSalaryParams {
  mode: HourlySalaryMode;
  hourlyRate: number;
  annualSalaryInput: number;
  hoursPerWeek: number;
  unpaidWeeksOff: number;
  overtimeHoursPerWeek: number;
  filingStatus: FilingStatus;
  taxYear: TaxYear;
}

export interface HourlyToSalaryResult {
  effectiveHourlyRate: number;
  paidWeeksPerYear: number;
  regularAnnualPay: number;
  overtimeAnnualPay: number;
  annualGross: number;
  monthlyGross: number;
  biweeklyGross: number;
  weeklyGross: number;
  federalIncomeTax: number;
  ficaTax: number;
  annualNet: number;
  monthlyNet: number;
  biweeklyNet: number;
  weeklyNet: number;
  effectiveFederalAndFicaRate: number;
}

/**
 * Pure Hourly <-> Annual Salary conversion + Federal & FICA take-home estimator.
 */
export function calculateHourlyToSalary(
  params: HourlyToSalaryParams
): HourlyToSalaryResult {
  const {
    mode,
    hourlyRate,
    annualSalaryInput,
    hoursPerWeek,
    unpaidWeeksOff,
    overtimeHoursPerWeek,
    filingStatus,
    taxYear,
  } = params;

  const safeHours = Math.max(1, hoursPerWeek);
  const paidWeeksPerYear = Math.max(1, Math.min(52, 52 - Math.max(0, unpaidWeeksOff)));
  const safeOtHours = Math.max(0, overtimeHoursPerWeek);

  let effectiveHourlyRate = Math.max(0, hourlyRate);
  if (mode === 'salary_to_hourly') {
    const safeSalary = Math.max(0, annualSalaryInput);
    const totalHoursEquivalent =
      paidWeeksPerYear * (safeHours + safeOtHours * 1.5);
    effectiveHourlyRate =
      totalHoursEquivalent > 0 ? safeSalary / totalHoursEquivalent : 0;
  }

  const regularAnnualPay = effectiveHourlyRate * safeHours * paidWeeksPerYear;
  const overtimeAnnualPay =
    effectiveHourlyRate * 1.5 * safeOtHours * paidWeeksPerYear;
  const annualGross = regularAnnualPay + overtimeAnnualPay;

  const fed = calculateFederalTaxSavings({
    agi: annualGross,
    filingStatus,
    taxYear,
    schedule1ADeduction: 0,
  });
  const fica = calculateFicaTax(annualGross, filingStatus, taxYear);

  const federalIncomeTax = fed.taxWithoutDeduction;
  const ficaTax = fica.totalFicaTax;
  const annualNet = Math.max(0, annualGross - federalIncomeTax - ficaTax);

  return {
    effectiveHourlyRate,
    paidWeeksPerYear,
    regularAnnualPay,
    overtimeAnnualPay,
    annualGross,
    monthlyGross: annualGross / 12,
    biweeklyGross: annualGross / 26,
    weeklyGross: annualGross / 52,
    federalIncomeTax,
    ficaTax,
    annualNet,
    monthlyNet: annualNet / 12,
    biweeklyNet: annualNet / 26,
    weeklyNet: annualNet / 52,
    effectiveFederalAndFicaRate:
      annualGross > 0 ? (federalIncomeTax + ficaTax) / annualGross : 0,
  };
}
