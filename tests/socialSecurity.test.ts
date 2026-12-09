import { describe, it, expect } from 'vitest';
import { calculateSocialSecurity2027 } from '../src/lib/calculators/socialSecurity';

/**
 * Expected Contract in src/lib/calculators/socialSecurity.ts:
 *
 * calculateSocialSecurity2027(params: {
 *   grossMonthly2026: number;
 *   partBPremium2026?: number;               // defaults to 202.90
 *   deductPartBFromCheck?: boolean;          // defaults to true
 *   includePartDIrmaa?: boolean;             // defaults to false
 *   filingStatus: 'single' | 'mfj' | 'mfs' | 'hoh';
 *   livedWithSpouseIn2025?: boolean;         // used when filingStatus === 'mfs'
 *   magi2025: number;
 *   enrolledInPartBIn2026?: boolean;         // defaults to true
 *   statePaysPartB?: boolean;                // defaults to false (Medicaid / MSP)
 * }): {
 *   grossMonthly2027: number;                // truncated down to next lower $0.10
 *   colaDollarIncrease: number;
 *   partBBase2027: number;                   // 209.40
 *   partBIrmaaSurcharge: number;
 *   partDIrmaaSurcharge: number;
 *   effectivePartB2027: number;              // reflects Hold Harmless if eligible
 *   holdHarmlessApplied: boolean;
 *   netMonthly2026: number;                  // floored to next lower $1.00
 *   netMonthly2027: number;                  // floored to next lower $1.00
 *   trueNetMonthlyGain: number;
 * }
 */

describe('2027 Social Security 3.6% COLA & Medicare Part B / IRMAA Engine', () => {
  describe('Golden Test 7: Average Retired Worker Net Monthly Deposit ($2,095 -> $2,170.40)', () => {
    it('computes $1,892.00 net in 2026, $1,961.00 net in 2027, and +$69.00/mo true gain', () => {
      const result = calculateSocialSecurity2027({
        grossMonthly2026: 2095.0,
        partBPremium2026: 202.9,
        filingStatus: 'single',
        magi2025: 60000,
      });

      expect(result.grossMonthly2027).toBeCloseTo(2170.4, 2);
      expect(result.effectivePartB2027).toBeCloseTo(209.4, 2);
      expect(result.holdHarmlessApplied).toBe(false);
      expect(result.netMonthly2026).toBe(1892);
      expect(result.netMonthly2027).toBe(1961);
      expect(result.trueNetMonthlyGain).toBe(69);
    });
  });

  describe('SSA Rounding Rules (Dime Truncation on Gross, Dollar Floor on Net)', () => {
    it('truncates 2027 gross benefit DOWN to the next lower $0.10 (never rounds up)', () => {
      // $1,833.00 * 1.036 = $1,898.988 -> MUST truncate to $1,898.90 (NOT $1,899.00)
      const result = calculateSocialSecurity2027({
        grossMonthly2026: 1833.0,
        filingStatus: 'single',
        magi2025: 50000,
      });

      expect(result.grossMonthly2027).toBeCloseTo(1898.9, 2);
      // $1,898.90 - $209.40 = $1,689.50 -> floors to $1,689.00
      expect(result.netMonthly2027).toBe(1689);
    });
  });

  describe('2027 CMS Medicare Part B & Part D IRMAA Tiers (2025 MAGI Lookback)', () => {
    it('applies Tier 1 IRMAA (+$83.70 Part B, +$15.40 Part D) for Single 2025 MAGI $112,001â€“$141,000', () => {
      const result = calculateSocialSecurity2027({
        grossMonthly2026: 3000.0,
        filingStatus: 'single',
        magi2025: 125000,
        includePartDIrmaa: true,
      });

      expect(result.partBIrmaaSurcharge).toBeCloseTo(83.7, 2);
      expect(result.effectivePartB2027).toBeCloseTo(293.1, 2);
      expect(result.partDIrmaaSurcharge).toBeCloseTo(15.4, 2);
      // Gross 2027: $3,000 * 1.036 = $3,108.00
      // Net 2027: floor(3108.00 - 293.10 - 15.40) = floor(2799.50) = $2,799.00
      expect(result.netMonthly2027).toBe(2799);
    });

    it('enforces Married Filing Jointly $224,000 boundary cleanly', () => {
      const atBoundary = calculateSocialSecurity2027({
        grossMonthly2026: 2500.0,
        filingStatus: 'mfj',
        magi2025: 224000,
      });
      const oneDollarOver = calculateSocialSecurity2027({
        grossMonthly2026: 2500.0,
        filingStatus: 'mfj',
        magi2025: 224001,
      });

      expect(atBoundary.effectivePartB2027).toBeCloseTo(209.4, 2);
      expect(oneDollarOver.effectivePartB2027).toBeCloseTo(293.1, 2);
    });

    it('enforces the steep 3-tier MFS cliff when living with spouse in 2025 ($112,001 -> $670.00/mo)', () => {
      const mfsCliff = calculateSocialSecurity2027({
        grossMonthly2026: 2500.0,
        filingStatus: 'mfs',
        livedWithSpouseIn2025: true,
        magi2025: 112001,
        includePartDIrmaa: true,
      });

      expect(mfsCliff.partBIrmaaSurcharge).toBeCloseTo(460.6, 2);
      expect(mfsCliff.effectivePartB2027).toBeCloseTo(670.0, 2);
      expect(mfsCliff.partDIrmaaSurcharge).toBeCloseTo(88.3, 2);
    });
  });

  describe('Hold Harmless Provision Protection & Exclusions', () => {
    it('caps Part B increase to COLA dollar raise when beneficiary had a protected lower 2026 Part B', () => {
      // 2026 Gross = $600.00, protected 2026 Part B = $165.00 -> 2026 Net = $435.00
      // 2027 Gross = floor(600 * 1.036 * 10) / 10 = $621.60 (+$21.60 COLA)
      // Gap to $209.40 is $44.40, so Hold Harmless caps 2027 Part B at $165.00 + $21.60 = $186.60
      const result = calculateSocialSecurity2027({
        grossMonthly2026: 600.0,
        partBPremium2026: 165.0,
        filingStatus: 'single',
        magi2025: 20000,
      });

      expect(result.holdHarmlessApplied).toBe(true);
      expect(result.effectivePartB2027).toBeCloseTo(186.6, 2);
      expect(result.netMonthly2026).toBe(435);
      expect(result.netMonthly2027).toBe(435);
      expect(result.trueNetMonthlyGain).toBe(0);
    });

    it('disables Hold Harmless when subject to IRMAA', () => {
      const result = calculateSocialSecurity2027({
        grossMonthly2026: 600.0,
        partBPremium2026: 165.0,
        filingStatus: 'single',
        magi2025: 150000, // Tier 2 IRMAA
      });

      expect(result.holdHarmlessApplied).toBe(false);
      expect(result.effectivePartB2027).toBeCloseTo(418.8, 2);
    });
  });
});

