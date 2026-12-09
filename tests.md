Save these four files into `tests/` before instructing Antigravity to write the Phase 2 calculator modules. Each file defines the exact TypeScript function signatures and return contracts at the top so Antigravity can implement `src/lib/calculators/*.ts` against failing tests ("Red First -> Green Second") without guessing a single interface or formula.

---

### 1. `tests/federalTax.test.ts`

```ts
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
  describe('Golden Test 1: Bracket-Crossing Tax Savings (Tax Year 2026 — Single)', () => {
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

```

---

### 2. `tests/obbbaDeductions.test.ts`

```ts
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

describe('OBBBA / Schedule 1-A Deductions Engine (IRC §§ 224, 225, 163(h)(4))', () => {
  describe('Golden Test 2: Schedule 1-A Rounding Split — Overtime Rounds DOWN (Math.floor)', () => {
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

  describe('Golden Test 3: Schedule 1-A Rounding Split — Car Loan Rounds UP (Math.ceil)', () => {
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

```

---

### 3. `tests/socialSecurity.test.ts`

```ts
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
    it('applies Tier 1 IRMAA (+$83.70 Part B, +$15.40 Part D) for Single 2025 MAGI $112,001–$141,000', () => {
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

```

---

### 4. `tests/stateTax.test.ts`

```ts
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
    it('preserves the 2.45% bracket on $50,001–$70,000 MFJ ($1,050.00 income tax, NOT $1,155.00)', () => {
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

```

---

### How to Run This in Antigravity (Phase 2 TDD Kickoff)

1. Save all 4 files under `tests/` (`tests/federalTax.test.ts`, `tests/obbbaDeductions.test.ts`, `tests/socialSecurity.test.ts`, `tests/stateTax.test.ts`).
2. Prompt Antigravity:
> *"Begin Phase 2 following `.antigravity/rules.md`. Run `npx vitest run` first to confirm the 4 test suites fail in Red state, then implement the Zod-validated datasets in `src/data/` and pure calculator engines in `src/lib/calculators/` until all tests pass with zero warnings."*