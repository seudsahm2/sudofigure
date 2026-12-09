import { describe, it, expect } from 'vitest';
import {
  extractQualifiedOvertimePremium,
  calculateOvertimeDeduction,
  calculateTipsDeduction,
  calculateCarLoanInterestDeduction,
} from '../src/lib/calculators/obbbaDeductions';

/**
 * Expected Contract in src/lib/calculators/obbbaDeductions.ts:
 *
 * extractQualifiedOvertimePremium(input:
 *   | { source: 'w2_box12_tt'; amount: number }
 *   | { source: 'total_1_5x_pay'; totalOvertimePay: number }
 *   | { source: 'total_2_0x_pay'; totalDoubleTimePay: number }
 *   | { source: 'hourly_breakdown'; regularHourlyRate: number; flsaOvertimeHours: number }
 * ): number
 *
 * calculateOvertimeDeduction(params: {
 *   qualifiedOvertimePremium: number;
 *   filingStatus: 'single' | 'mfj' | 'mfs' | 'hoh';
 *   magi: number;
 *   hasValidSsn?: boolean;       // defaults to true
 *   isNonExemptW2?: boolean;     // defaults to true
 * }): number
 *
 * calculateTipsDeduction(params: {
 *   qualifiedTips: number;
 *   filingStatus: 'single' | 'mfj' | 'mfs' | 'hoh';
 *   magi: number;
 *   isSelfEmployed?: boolean;    // defaults to false
 *   netBusinessIncome?: number;  // required when isSelfEmployed is true
 *   hasValidSsn?: boolean;       // defaults to true
 *   isSstb?: boolean;            // defaults to false
 * }): number
 *
 * calculateCarLoanInterestDeduction(params: {
 *   totalQualifiedInterestPaid: number;
 *   businessInterestClaimed?: number; // defaults to 0
 *   filingStatus: 'single' | 'mfj' | 'mfs' | 'hoh';
 *   magi: number;
 *   meetsVehicleAndLoanGates?: boolean; // defaults to true
 * }): number
 */

describe('OBBBA / Schedule 1-A Deductions Engine (IRC Â§Â§ 224, 225, 163(h)(4))', () => {
  describe('Golden Test 2: Schedule 1-A Rounding Split â€” Overtime Rounds DOWN (Math.floor)', () => {
    it('applies $0 reduction when MAGI excess is $999 ($150,999 Single)', () => {
      const deduction = calculateOvertimeDeduction({
        qualifiedOvertimePremium: 10000,
        filingStatus: 'single',
        magi: 150999,
      });
      expect(deduction).toBeCloseTo(10000.0, 2);
    });

    it('reduces by $1,800 (18 full thousands) at $168,700 Single MAGI', () => {
      const deduction = calculateOvertimeDeduction({
        qualifiedOvertimePremium: 10000,
        filingStatus: 'single',
        magi: 168700,
      });
      expect(deduction).toBeCloseTo(8200.0, 2);
    });
  });

  describe('Golden Test 3: Schedule 1-A Rounding Split â€” Car Loan Rounds UP (Math.ceil)', () => {
    it('reduces immediately by $200 when MAGI is just $1 over $100,000 ($100,001 Single)', () => {
      const deduction = calculateCarLoanInterestDeduction({
        totalQualifiedInterestPaid: 5000,
        filingStatus: 'single',
        magi: 100001,
      });
      expect(deduction).toBeCloseTo(4800.0, 2);
    });

    it('reduces by $4,200 (21 ceiling chunks) at $120,600 Single MAGI', () => {
      const deduction = calculateCarLoanInterestDeduction({
        totalQualifiedInterestPaid: 10000,
        filingStatus: 'single',
        magi: 120600,
      });
      expect(deduction).toBeCloseTo(5800.0, 2);
    });
  });

  describe('Golden Test 4: Cap Applied BEFORE Phaseout', () => {
    it('caps Single overtime at $12,500 BEFORE subtracting $2,500 phaseout at $175,000 MAGI', () => {
      // Wrong order ($20,000 - $2,500 = $17,500 -> capped $12,500) would overestimate by $2,500
      const deduction = calculateOvertimeDeduction({
        qualifiedOvertimePremium: 20000,
        filingStatus: 'single',
        magi: 175000,
      });
      expect(deduction).toBeCloseTo(10000.0, 2);
    });
  });

  describe('Golden Test 5: Married Filing Separately (MFS) Rule Split', () => {
    it('disqualifies MFS for Tips ($0) and Overtime ($0) while allowing Car Loan Interest', () => {
      const tips = calculateTipsDeduction({
        qualifiedTips: 5000,
        filingStatus: 'mfs',
        magi: 80000,
      });
      const overtime = calculateOvertimeDeduction({
        qualifiedOvertimePremium: 5000,
        filingStatus: 'mfs',
        magi: 80000,
      });
      const carInterest = calculateCarLoanInterestDeduction({
        totalQualifiedInterestPaid: 4000,
        filingStatus: 'mfs',
        magi: 80000,
      });

      expect(tips).toBe(0);
      expect(overtime).toBe(0);
      expect(carInterest).toBeCloseTo(4000.0, 2);
    });
  });

  describe('Golden Test 6: FLSA Half-Time Premium Extraction (1.5x vs. 2.0x Double-Time)', () => {
    it('extracts 1/4 ($1,000) from $4,000 of 2.0x double-time pay (NOT 1/2 = $2,000)', () => {
      const premium = extractQualifiedOvertimePremium({
        source: 'total_2_0x_pay',
        totalDoubleTimePay: 4000,
      });
      expect(premium).toBeCloseTo(1000.0, 2);
    });

    it('extracts 1/3 ($1,000) from $3,000 of standard 1.5x FLSA overtime pay', () => {
      const premium = extractQualifiedOvertimePremium({
        source: 'total_1_5x_pay',
        totalOvertimePay: 3000,
      });
      expect(premium).toBeCloseTo(1000.0, 2);
    });

    it('computes 0.5x * regularRate * flsaHours from hourly breakdown', () => {
      const premium = extractQualifiedOvertimePremium({
        source: 'hourly_breakdown',
        regularHourlyRate: 20,
        flsaOvertimeHours: 100,
      });
      expect(premium).toBeCloseTo(1000.0, 2);
    });
  });

  describe('Additional Statutory Edge Cases & Disqualifications', () => {
    it('enforces $25,000 per-return Tips cap for MFJ (does NOT double to $50,000)', () => {
      const mfjTips = calculateTipsDeduction({
        qualifiedTips: 40000,
        filingStatus: 'mfj',
        magi: 120000,
      });
      const mfjOvertime = calculateOvertimeDeduction({
        qualifiedOvertimePremium: 40000,
        filingStatus: 'mfj',
        magi: 120000,
      });

      expect(mfjTips).toBeCloseTo(25000.0, 2);
      expect(mfjOvertime).toBeCloseTo(25000.0, 2);
    });

    it('caps self-employed tips at net Schedule C business income (e.g., TTOC 603 booth renter)', () => {
      const deduction = calculateTipsDeduction({
        qualifiedTips: 18000,
        filingStatus: 'single',
        magi: 45000,
        isSelfEmployed: true,
        netBusinessIncome: 11200,
      });
      expect(deduction).toBeCloseTo(11200.0, 2);
    });

    it('returns $0 for SSTB tips, 1099 overtime, missing SSN, or failed vehicle eligibility gates', () => {
      expect(
        calculateTipsDeduction({
          qualifiedTips: 10000,
          filingStatus: 'single',
          magi: 60000,
          isSstb: true,
        })
      ).toBe(0);

      expect(
        calculateOvertimeDeduction({
          qualifiedOvertimePremium: 8000,
          filingStatus: 'single',
          magi: 60000,
          isNonExemptW2: false,
        })
      ).toBe(0);

      expect(
        calculateOvertimeDeduction({
          qualifiedOvertimePremium: 8000,
          filingStatus: 'single',
          magi: 60000,
          hasValidSsn: false,
        })
      ).toBe(0);

      expect(
        calculateCarLoanInterestDeduction({
          totalQualifiedInterestPaid: 6000,
          filingStatus: 'single',
          magi: 75000,
          meetsVehicleAndLoanGates: false,
        })
      ).toBe(0);
    });

    it('subtracts business-use car loan interest before applying the $10,000 personal cap', () => {
      const deduction = calculateCarLoanInterestDeduction({
        totalQualifiedInterestPaid: 11500,
        businessInterestClaimed: 3500, // $8,000 personal interest remaining
        filingStatus: 'mfj',
        magi: 150000,
      });
      expect(deduction).toBeCloseTo(8000.0, 2);
    });
  });
});

