import { describe, it, expect } from 'vitest';
import {
  calculateFederalTax,
  calculateFicaTax,
  calculateFederalTaxSavings,
  type FilingStatus,
  type TaxYear,
} from '../src/lib/calculators/federalTax';

/**
 * Expected Contract in src/lib/calculators/federalTax.ts:
 *
 * export type FilingStatus = 'single' | 'mfj' | 'mfs' | 'hoh';
 * export type TaxYear = 2026 | 2027;
 *
 * calculateFederalTax(taxableIncome: number, filingStatus: FilingStatus, taxYear: TaxYear): number
 * calculateFicaTax(grossWages: number, filingStatus: FilingStatus, taxYear: TaxYear): {
 *   socialSecurityTax: number;
 *   medicareBaseTax: number;
 *   additionalMedicareTax: number;
 *   totalFicaTax: number;
 * }
 * calculateFederalTaxSavings(params: {
 *   agi: number;
 *   filingStatus: FilingStatus;
 *   taxYear: TaxYear;
 *   itemizedDeduction?: number; // If omitted or <= standard deduction, uses standard deduction
 *   schedule1ADeduction: number;
 * }): {
 *   taxWithoutDeduction: number;
 *   taxWithDeduction: number;
 *   federalTaxSavings: number;
 *   taxableIncomeBefore: number;
 *   taxableIncomeAfter: number;
 * }
 */

describe('Federal Income Tax & FICA Engine (IRS Rev. Proc. 2025-32 & 2026-35)', () => {
  describe('Golden Test 1: Bracket-Crossing Tax Savings (Tax Year 2026 â€” Single)', () => {
    it('computes exact progressive bracket delta ($1,550.00, NOT $2,200.00)', () => {
      // AGI = $70,000, 2026 Single Std Ded = $16,100, Qualified OT Deduction = $10,000
      // Without OT: Taxable = $53,900 -> ($12,400 * 10%) + ($38,000 * 12%) + ($3,500 * 22%) = $6,570.00
      // With OT:    Taxable = $43,900 -> ($12,400 * 10%) + ($31,500 * 12%)                 = $5,020.00
      const result = calculateFederalTaxSavings({
        agi: 70000,
        filingStatus: 'single',
        taxYear: 2026,
        schedule1ADeduction: 10000,
      });

      expect(result.taxableIncomeBefore).toBe(53900);
      expect(result.taxableIncomeAfter).toBe(43900);
      expect(result.taxWithoutDeduction).toBeCloseTo(6570.0, 2);
      expect(result.taxWithDeduction).toBeCloseTo(5020.0, 2);
      expect(result.federalTaxSavings).toBeCloseTo(1550.0, 2);
    });
  });

  describe('2026 & 2027 Progressive Bracket Verification', () => {
    it('returns $0.00 for zero or negative taxable income', () => {
      expect(calculateFederalTax(0, 'single', 2026)).toBe(0);
      expect(calculateFederalTax(-5000, 'mfj', 2027)).toBe(0);
    });

    it('computes 2027 Single progressive brackets accurately (IRS Rev. Proc. 2026-35)', () => {
      // $60,000 taxable:
      // 10% on $12,800 = $1,280.00
      // 12% on ($52,025 - $12,800 = $39,225) = $4,707.00
      // 22% on ($60,000 - $52,025 = $7,975)  = $1,754.50
      // Total = $7,741.50
      expect(calculateFederalTax(60000, 'single', 2027)).toBeCloseTo(7741.5, 2);
    });

    it('computes 2027 Married Filing Jointly progressive brackets accurately', () => {
      // $120,000 taxable:
      // 10% on $25,600 = $2,560.00
      // 12% on ($104,050 - $25,600 = $78,450) = $9,414.00
      // 22% on ($120,000 - $104,050 = $15,950) = $3,509.00
      // Total = $15,483.00
      expect(calculateFederalTax(120000, 'mfj', 2027)).toBeCloseTo(15483.0, 2);
    });

    it('applies 2027 Standard Deductions ($16,600 Single / $33,200 MFJ / $24,925 HoH)', () => {
      const single = calculateFederalTaxSavings({
        agi: 16600,
        filingStatus: 'single',
        taxYear: 2027,
        schedule1ADeduction: 0,
      });
      const mfj = calculateFederalTaxSavings({
        agi: 33200,
        filingStatus: 'mfj',
        taxYear: 2027,
        schedule1ADeduction: 0,
      });
      const hoh = calculateFederalTaxSavings({
        agi: 24925,
        filingStatus: 'hoh',
        taxYear: 2027,
        schedule1ADeduction: 0,
      });

      expect(single.taxableIncomeBefore).toBe(0);
      expect(mfj.taxableIncomeBefore).toBe(0);
      expect(hoh.taxableIncomeBefore).toBe(0);
    });

    it('floors taxable income at $0 when Schedule 1-A deductions exceed remaining taxable income', () => {
      const result = calculateFederalTaxSavings({
        agi: 25000,
        filingStatus: 'single',
        taxYear: 2027,
        schedule1ADeduction: 15000, // $25,000 - $16,600 = $8,400 before; $0 after
      });

      expect(result.taxableIncomeBefore).toBe(8400);
      expect(result.taxableIncomeAfter).toBe(0);
      expect(result.taxWithDeduction).toBe(0);
      expect(result.federalTaxSavings).toBeCloseTo(840.0, 2);
    });
  });

  describe('FICA Payroll Taxes (2026 vs. 2027 OASDI Caps & Additional Medicare)', () => {
    it('enforces $184,500 Social Security cap in 2026 and $192,300 cap in 2027', () => {
      const fica2026 = calculateFicaTax(210000, 'single', 2026);
      // 2026 SS: $184,500 * 6.2% = $11,439.00
      // Medicare: ($210,000 * 1.45% = $3,045.00) + ($10,000 * 0.9% = $90.00) = $3,135.00
      expect(fica2026.socialSecurityTax).toBeCloseTo(11439.0, 2);
      expect(fica2026.medicareBaseTax).toBeCloseTo(3045.0, 2);
      expect(fica2026.additionalMedicareTax).toBeCloseTo(90.0, 2);
      expect(fica2026.totalFicaTax).toBeCloseTo(14574.0, 2);

      const fica2027 = calculateFicaTax(210000, 'single', 2027);
      // 2027 SS: $192,300 * 6.2% = $11,922.60
      expect(fica2027.socialSecurityTax).toBeCloseTo(11922.6, 2);
      expect(fica2027.totalFicaTax).toBeCloseTo(15057.6, 2);
    });

    it('enforces $125,000 Additional Medicare threshold for Married Filing Separately (MFS)', () => {
      const mfsFica = calculateFicaTax(150000, 'mfs', 2027);
      // SS: $150,000 * 6.2% = $9,300.00
      // Base Medicare: $150,000 * 1.45% = $2,175.00
      // Additional Medicare: ($150,000 - $125,000) * 0.9% = $225.00
      expect(mfsFica.socialSecurityTax).toBeCloseTo(9300.0, 2);
      expect(mfsFica.medicareBaseTax).toBeCloseTo(2175.0, 2);
      expect(mfsFica.additionalMedicareTax).toBeCloseTo(225.0, 2);
      expect(mfsFica.totalFicaTax).toBeCloseTo(11700.0, 2);
    });
  });
});

