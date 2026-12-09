import { describe, it, expect } from 'vitest';
import { calculateStatePaycheckTaxes } from '../src/lib/calculators/stateTax';

describe('Arizona, Colorado (2026 Flat vs. 2027 Amendment 87) & Michigan State Tax Engine', () => {
  it('computes Arizona 2.50% flat tax with federal standard deduction on 2027 min wage ($32,552)', () => {
    // ($32,552 - $16,600) * 2.50% = $15,952 * 0.025 = $398.80
    const result = calculateStatePaycheckTaxes({
      stateCode: 'AZ',
      annualGrossWages: 32552,
      filingStatus: 'single',
      taxYear: 2027,
    });

    expect(result.stateIncomeTax).toBeCloseTo(398.8, 2);
    expect(result.employeePayrollLevies).toBe(0);
  });

  it('computes Colorado 2026 flat 4.40% + 0.44% FAMLI vs. 2027 Amendment 87 brackets + 0.43% FAMLI', () => {
    const co2026 = calculateStatePaycheckTaxes({
      stateCode: 'CO',
      annualGrossWages: 80000,
      filingStatus: 'single',
      taxYear: 2026,
    });
    // ($80,000 - $16,100) * 4.40% = $2,811.60; FAMLI: $80,000 * 0.44% = $352.00
    expect(co2026.stateIncomeTax).toBeCloseTo(2811.6, 2);
    expect(co2026.employeePayrollLevies).toBeCloseTo(352.0, 2);

    const co2027 = calculateStatePaycheckTaxes({
      stateCode: 'CO',
      annualGrossWages: 80000,
      filingStatus: 'single',
      taxYear: 2027,
    });
    // Taxable: $80,000 - $16,600 = $63,400 -> $25k*3.7% ($925) + $38.4k*4.2% ($1,612.80) = $2,537.80
    // FAMLI 2027: $80,000 * 0.43% = $344.00
    expect(co2027.stateIncomeTax).toBeCloseTo(2537.8, 2);
    expect(co2027.employeePayrollLevies).toBeCloseTo(344.0, 2);
  });

  it('enforces Colorado >$300,000 AGI standard-deduction addback and $192,300 FAMLI cap in 2027', () => {
    const coHigh = calculateStatePaycheckTaxes({
      stateCode: 'CO',
      annualGrossWages: 350000,
      filingStatus: 'single',
      taxYear: 2027,
    });
    // Taxable = $350,000 - $1,000 = $349,000 -> $25k*3.7% + $75k*4.2% + $249k*4.4% = $15,031.00
    // FAMLI: $192,300 * 0.43% = $826.89
    expect(coHigh.stateIncomeTax).toBeCloseTo(15031.0, 2);
    expect(coHigh.employeePayrollLevies).toBeCloseTo(826.89, 2);
  });

  it('computes Michigan 4.25% flat tax with $5,900 personal exemption on 2027 min wage ($31,200)', () => {
    // ($31,200 - $5,900) * 4.25% = $25,300 * 0.0425 = $1,075.25
    const result = calculateStatePaycheckTaxes({
      stateCode: 'MI',
      annualGrossWages: 31200,
      filingStatus: 'single',
      taxYear: 2027,
    });

    expect(result.stateIncomeTax).toBeCloseTo(1075.25, 2);
    expect(result.employeePayrollLevies).toBe(0);
  });
});
