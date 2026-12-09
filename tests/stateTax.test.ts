import { describe, it, expect } from 'vitest';
import { calculateStatePaycheckTaxes } from '../src/lib/calculators/stateTax';

/**
 * Expected Contract in src/lib/calculators/stateTax.ts:
 *
 * calculateStatePaycheckTaxes(params: {
 *   stateCode: string; // e.g. 'CA', 'OH', 'NJ', 'MT', 'RI', 'WA', 'CT', 'ME', 'SD'
 *   annualGrossWages: number;
 *   filingStatus: 'single' | 'mfj' | 'mfs' | 'hoh';
 *   taxYear: 2026 | 2027;
 *   dependents?: number; // defaults to 0
 * }): {
 *   stateIncomeTax: number;
 *   employeePayrollLevies: number; // SDI, PFML, TDI, FLI, UI/WF, WA Cares, VT CCC
 *   levyBreakdown: Array<{ name: string; amount: number }>;
 *   totalStateDeductions: number;
 * }
 */

describe('2026/2027 State Income Tax & Mandatory Employee Payroll Levies (STATE_TAX_SPEC.md)', () => {
  describe('State Test 1: California (2026 FTB Tables + 2027 1.40% Uncapped CA SDI)', () => {
    it('computes $395.98 CA income tax + $506.69 CA SDI ($902.67 total) on $36,192 Single full-time 2027 min wage', () => {
      // $17.40 * 2,080 = $36,192.00
      // Taxable: $36,192 - $5,900 (std ded) = $30,292
      // Bracket tax: ($11,456 * 1%) + ($15,701 * 2%) + ($3,135 * 4%) = $553.98
      // Less $158.00 exemption credit = $395.98
      // 2027 CA SDI: $36,192 * 1.40% = $506.688 ($506.69)
      const result = calculateStatePaycheckTaxes({
        stateCode: 'CA',
        annualGrossWages: 36192,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBeCloseTo(395.98, 2);
      expect(result.employeePayrollLevies).toBeCloseTo(506.69, 2);
      expect(result.totalStateDeductions).toBeCloseTo(902.67, 2);
    });
  });

  describe('State Test 2: Ohio ($26,050 Zero-Tax Threshold)', () => {
    it('returns $0.00 OH income tax on full-time 2027 min wage ($11.40 * 2,080 = $23,712)', () => {
      const minWage = calculateStatePaycheckTaxes({
        stateCode: 'OH',
        annualGrossWages: 23712,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(minWage.stateIncomeTax).toBe(0);
      expect(minWage.employeePayrollLevies).toBe(0);
      expect(minWage.totalStateDeductions).toBe(0);
    });

    it('taxes only excess over $26,050 at 2.75% above threshold', () => {
      // ($40,000 - $26,050) * 2.75% = $13,950 * 0.0275 = $383.625 ($383.63)
      const aboveThreshold = calculateStatePaycheckTaxes({
        stateCode: 'OH',
        annualGrossWages: 40000,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(aboveThreshold.stateIncomeTax).toBeCloseTo(383.63, 2);
    });
  });

  describe('State Test 3: New Jersey MFJ 8th Bracket (2.45%) & 2027 Employee Levies', () => {
    it('preserves the 2.45% bracket on $50,001â€“$70,000 MFJ ($1,050.00 income tax, NOT $1,155.00)', () => {
      // Gross $62,000 - $2,000 MFJ exemption ($0 std ded) = $60,000 taxable
      // $20k * 1.40% ($280) + $30k * 1.75% ($525) + $10k * 2.45% ($245) = $1,050.00
      // 2027 NJ Levies: UI/WF 0.425% on $46,400 ($197.20) + TDI 0.24% ($148.80) + FLI 0.24% ($148.80) = $494.80
      const result = calculateStatePaycheckTaxes({
        stateCode: 'NJ',
        annualGrossWages: 62000,
        filingStatus: 'mfj',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBeCloseTo(1050.0, 2);
      expect(result.employeePayrollLevies).toBeCloseTo(494.8, 2);
      expect(result.totalStateDeductions).toBeCloseTo(1544.8, 2);
    });
  });

  describe('State Test 4: Montana 2027 HB 337 (Federal Taxable Income Base & 5.40% Top Rate)', () => {
    it('computes $4,048.60 MT income tax on $100,000 Single gross in 2027', () => {
      // $100,000 - $16,600 (2027 fed std ded) = $83,400 taxable
      // ($65,000 * 4.70% = $3,055.00) + ($18,400 * 5.40% = $993.60) = $4,048.60
      const result = calculateStatePaycheckTaxes({
        stateCode: 'MT',
        annualGrossWages: 100000,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBeCloseTo(4048.6, 2);
      expect(result.employeePayrollLevies).toBe(0);
    });
  });

  describe('State Test 5: Rhode Island 2027 Indexed Deductions & 1.10% TDI', () => {
    it('computes $690.38 RI income tax + $388.96 RI TDI ($1,079.34 total) on $35,360 Single 2027 min wage', () => {
      // $17.00 * 2,080 = $35,360.00
      // Taxable: $35,360 - $11,550 (2027 std ded) - $5,400 (2027 exemption) = $18,410
      // RI Income Tax: $18,410 * 3.75% = $690.375 ($690.38)
      // RI TDI: $35,360 * 1.10% = $388.96
      const result = calculateStatePaycheckTaxes({
        stateCode: 'RI',
        annualGrossWages: 35360,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBeCloseTo(690.38, 2);
      expect(result.employeePayrollLevies).toBeCloseTo(388.96, 2);
      expect(result.totalStateDeductions).toBeCloseTo(1079.34, 2);
    });
  });

  describe('Additional Multi-State Traps (Washington, Connecticut, South Dakota & Surtaxes)', () => {
    it('charges $0.00 state income tax in Washington while deducting WA PFML + WA Cares', () => {
      // $50,000 gross:
      // WA PFML: $50,000 * (0.012 * 0.707) = $50,000 * 0.008484 = $424.20
      // WA Cares: $50,000 * 0.0058 = $290.00
      const result = calculateStatePaycheckTaxes({
        stateCode: 'WA',
        annualGrossWages: 50000,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBe(0);
      expect(result.employeePayrollLevies).toBeCloseTo(714.2, 2);
    });

    it('applies Connecticut Table A personal exemption phaseout ($0 std ded) + 0.50% CT PFML', () => {
      // Single $35,000 gross -> $5,000 excess over $30,000 -> $15,000 - $5,000 = $10,000 exemption
      // Taxable: $25,000 -> ($10,000 * 2.00% = $200) + ($15,000 * 4.50% = $675) = $875.00
      // CT PFML: $35,000 * 0.50% = $175.00
      const result = calculateStatePaycheckTaxes({
        stateCode: 'CT',
        annualGrossWages: 35000,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBeCloseTo(875.0, 2);
      expect(result.employeePayrollLevies).toBeCloseTo(175.0, 2);
    });

    it('returns $0.00 income tax and $0.00 payroll levies for South Dakota', () => {
      const result = calculateStatePaycheckTaxes({
        stateCode: 'SD',
        annualGrossWages: 45000,
        filingStatus: 'mfj',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBe(0);
      expect(result.employeePayrollLevies).toBe(0);
      expect(result.totalStateDeductions).toBe(0);
    });

    it('enforces Rhode Island 2027 +1.00% millionaire surtax above $1,000,000 taxable income', () => {
      // $1,200,000 gross Single -> above $300,350 phaseout so Std Ded = $0 & Exemption = $0 -> $1,200,000 taxable
      // $84,700 * 3.75% ($3,176.25) + $107,850 * 4.75% ($5,122.875) + $807,450 * 5.99% ($48,366.255) + $200,000 * 6.99% ($13,980.00)
      // = $70,645.38
      const result = calculateStatePaycheckTaxes({
        stateCode: 'RI',
        annualGrossWages: 1200000,
        filingStatus: 'single',
        taxYear: 2027,
      });

      expect(result.stateIncomeTax).toBeCloseTo(70645.38, 2);
    });
  });
});

