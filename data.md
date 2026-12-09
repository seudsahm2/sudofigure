Drop these three Zod-validated data files directly into `src/data/`. Every bracket, cap, rounding direction, and IRMAA tier matches `FINANCIAL_SPEC.md` and enforces build-time invariants (ascending bracket bounds, exact surcharge sums, and opposite Schedule 1-A rounding rules) so `npm run build` fails immediately if a constant is ever mistyped.

---

### 1. `src/data/federal-tax.ts`

```ts
import { z } from 'zod';

/**
 * Verified Federal Income Tax Brackets, Standard Deductions & FICA Limits
 *
 * Primary Sources:
 * - Tax Year 2026: IRS Rev. Proc. 2025-32 (used for returns filed Jan–Apr 2027)
 * - Tax Year 2027: IRS Rev. Proc. 2026-35 (used for 2027 paychecks & planning)
 *
 * Note: Qualifying Surviving Spouse (QSS) uses the Married Filing Jointly (mfj)
 * brackets and standard deduction.
 */

export const FilingStatusSchema = z.enum(['single', 'mfj', 'mfs', 'hoh']);
export type FilingStatus = z.infer<typeof FilingStatusSchema>;

export const TaxYearSchema = z.union([z.literal(2026), z.literal(2027)]);
export type TaxYear = z.infer<typeof TaxYearSchema>;

export const FederalTaxBracketSchema = z.object({
  /** Upper bound of taxable income for this bracket (inclusive); null = infinity */
  upTo: z.number().positive().nullable(),
  /** Marginal tax rate as decimal (e.g., 0.22 for 22%) */
  rate: z.number().min(0).max(1),
});
export type FederalTaxBracket = z.infer<typeof FederalTaxBracketSchema>;

const BracketScheduleSchema = z
  .array(FederalTaxBracketSchema)
  .min(1)
  .refine((brackets) => brackets[brackets.length - 1]?.upTo === null, {
    message: 'Final federal tax bracket must have upTo: null',
  })
  .refine(
    (brackets) => {
      for (let i = 1; i < brackets.length; i++) {
        const prev = brackets[i - 1].upTo;
        const curr = brackets[i].upTo;
        if (prev === null) return false;
        if (curr !== null && curr <= prev) return false;
      }
      return true;
    },
    { message: 'Federal tax bracket thresholds must strictly increase' }
  );

const FilingStatusNumberMapSchema = z.object({
  single: z.number().nonnegative(),
  mfj: z.number().nonnegative(),
  mfs: z.number().nonnegative(),
  hoh: z.number().nonnegative(),
});

export const FederalTaxYearConfigSchema = z.object({
  taxYear: TaxYearSchema,
  irsSourceCitation: z.string().min(5),
  usageLabel: z.string().min(5),
  standardDeduction: FilingStatusNumberMapSchema,
  brackets: z.object({
    single: BracketScheduleSchema,
    mfj: BracketScheduleSchema,
    mfs: BracketScheduleSchema,
    hoh: BracketScheduleSchema,
  }),
  fica: z.object({
    socialSecurityRate: z.literal(0.062),
    socialSecurityWageBase: z.number().positive(),
    medicareBaseRate: z.literal(0.0145),
    additionalMedicareRate: z.literal(0.009),
    additionalMedicareThreshold: FilingStatusNumberMapSchema,
  }),
});

export type FederalTaxYearConfig = z.infer<typeof FederalTaxYearConfigSchema>;

const RAW_FEDERAL_TAX_BY_YEAR: Record<TaxYear, FederalTaxYearConfig> = {
  2026: {
    taxYear: 2026,
    irsSourceCitation: 'IRS Rev. Proc. 2025-32',
    usageLabel: '2026 Tax Year (Filed Jan–Apr 2027)',
    standardDeduction: {
      single: 16100,
      mfj: 32200,
      mfs: 16100,
      hoh: 24150,
    },
    brackets: {
      single: [
        { upTo: 12400, rate: 0.1 },
        { upTo: 50400, rate: 0.12 },
        { upTo: 105700, rate: 0.22 },
        { upTo: 201775, rate: 0.24 },
        { upTo: 256225, rate: 0.32 },
        { upTo: 640600, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
      mfj: [
        { upTo: 24800, rate: 0.1 },
        { upTo: 100800, rate: 0.12 },
        { upTo: 211400, rate: 0.22 },
        { upTo: 403550, rate: 0.24 },
        { upTo: 512450, rate: 0.32 },
        { upTo: 768700, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
      hoh: [
        { upTo: 17700, rate: 0.1 },
        { upTo: 67450, rate: 0.12 },
        { upTo: 105700, rate: 0.22 },
        { upTo: 201750, rate: 0.24 },
        { upTo: 256200, rate: 0.32 },
        { upTo: 640600, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
      mfs: [
        { upTo: 12400, rate: 0.1 },
        { upTo: 50400, rate: 0.12 },
        { upTo: 105700, rate: 0.22 },
        { upTo: 201775, rate: 0.24 },
        { upTo: 256225, rate: 0.32 },
        { upTo: 384350, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
    },
    fica: {
      socialSecurityRate: 0.062,
      socialSecurityWageBase: 184500,
      medicareBaseRate: 0.0145,
      additionalMedicareRate: 0.009,
      additionalMedicareThreshold: {
        single: 200000,
        mfj: 250000,
        mfs: 125000,
        hoh: 200000,
      },
    },
  },
  2027: {
    taxYear: 2027,
    irsSourceCitation: 'IRS Rev. Proc. 2026-35',
    usageLabel: '2027 Tax Year (Paychecks & Planning)',
    standardDeduction: {
      single: 16600,
      mfj: 33200,
      mfs: 16600,
      hoh: 24925,
    },
    brackets: {
      single: [
        { upTo: 12800, rate: 0.1 },
        { upTo: 52025, rate: 0.12 },
        { upTo: 109125, rate: 0.22 },
        { upTo: 208325, rate: 0.24 },
        { upTo: 264550, rate: 0.32 },
        { upTo: 661375, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
      mfj: [
        { upTo: 25600, rate: 0.1 },
        { upTo: 104050, rate: 0.12 },
        { upTo: 218250, rate: 0.22 },
        { upTo: 416650, rate: 0.24 },
        { upTo: 529100, rate: 0.32 },
        { upTo: 793650, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
      hoh: [
        { upTo: 18250, rate: 0.1 },
        { upTo: 69650, rate: 0.12 },
        { upTo: 109100, rate: 0.22 },
        { upTo: 208300, rate: 0.24 },
        { upTo: 264550, rate: 0.32 },
        { upTo: 661350, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
      mfs: [
        { upTo: 12800, rate: 0.1 },
        { upTo: 52025, rate: 0.12 },
        { upTo: 109125, rate: 0.22 },
        { upTo: 208325, rate: 0.24 },
        { upTo: 264550, rate: 0.32 },
        { upTo: 396825, rate: 0.35 },
        { upTo: null, rate: 0.37 },
      ],
    },
    fica: {
      socialSecurityRate: 0.062,
      socialSecurityWageBase: 192300,
      medicareBaseRate: 0.0145,
      additionalMedicareRate: 0.009,
      additionalMedicareThreshold: {
        single: 200000,
        mfj: 250000,
        mfs: 125000,
        hoh: 200000,
      },
    },
  },
};

export const FEDERAL_TAX_DATA: Readonly<Record<TaxYear, FederalTaxYearConfig>> = Object.freeze({
  2026: FederalTaxYearConfigSchema.parse(RAW_FEDERAL_TAX_BY_YEAR[2026]),
  2027: FederalTaxYearConfigSchema.parse(RAW_FEDERAL_TAX_BY_YEAR[2027]),
});

export function getFederalTaxConfig(taxYear: TaxYear): FederalTaxYearConfig {
  return FEDERAL_TAX_DATA[taxYear];
}

```

---

### 2. `src/data/obbba-rules.ts`

```ts
import { z } from 'zod';
import { FilingStatusSchema, type FilingStatus } from './federal-tax';

/**
 * Verified OBBBA / Schedule 1-A Deduction Rules (Tax Years 2025–2028)
 *
 * Primary Sources:
 * - IRC § 224 (P.L. 119-21 § 70201) — No Tax on Tips (Schedule 1-A Part II)
 * - IRC § 225 (P.L. 119-21 § 70202) — No Tax on Overtime (Schedule 1-A Part III)
 * - IRC § 163(h)(4) (P.L. 119-21 § 70203) — No Tax on Car Loan Interest (Schedule 1-A Part IV)
 * - 2026 IRS Form 1040 Schedule 1-A Instructions
 *
 * CRITICAL INVARIANTS ENFORCED BY SCHEMA:
 * 1. Overtime & Tips phase out with Math.floor (per FULL $1,000 over MAGI threshold).
 * 2. Car Loan Interest phases out with Math.ceil (per $1,000 OR FRACTION THEREOF).
 * 3. MFS is disqualified ($0) for Overtime & Tips, but ELIGIBLE for Car Loan Interest.
 * 4. Apply annualCap BEFORE subtracting MAGI phaseout reduction, then floor at $0.
 */

const StatusNumberMapSchema = z.object({
  single: z.number().nonnegative(),
  mfj: z.number().nonnegative(),
  mfs: z.number().nonnegative(),
  hoh: z.number().nonnegative(),
});

const PhaseoutRuleSchema = z.object({
  magiThreshold: StatusNumberMapSchema,
  incrementSize: z.literal(1000),
  reductionPerIncrement: z.number().positive(),
  /** 'floor' = full $1,000 increments (Parts II & III); 'ceil' = $1,000 or fraction thereof (Part IV) */
  roundingMode: z.enum(['floor', 'ceil']),
  applyCapBeforePhaseout: z.literal(true),
});

export const ObbbaRulesSchema = z.object({
  effectiveTaxYears: z.object({
    start: z.literal(2025),
    end: z.literal(2028),
  }),
  formReference: z.string(),
  positionInTaxFormula: z.literal('below_agi_alongside_standard_or_itemized'),
  reducesAgiOrMagi: z.literal(false),
  exemptFromFica: z.literal(false),

  overtime: z.object({
    ircSection: z.literal('IRC § 225'),
    schedule1APart: z.literal('Part III'),
    w2ReportingCode: z.literal('Box 12, Code TT'),
    eligibleFilingStatuses: z.array(FilingStatusSchema),
    mfsEligible: z.literal(false),
    annualCap: StatusNumberMapSchema,
    phaseout: PhaseoutRuleSchema.refine((p) => p.roundingMode === 'floor', {
      message: 'Schedule 1-A Part III (Overtime) MUST use floor rounding',
    }),
    flsaExtraction: z.object({
      halfTimeMultiplier: z.literal(0.5),
      divisorFor1_5xPay: z.literal(3),
      divisorFor2_0xPay: z.literal(4),
    }),
    requiresValidSsn: z.literal(true),
    requiresNonExemptW2: z.literal(true),
    selfEmployedEligible: z.literal(false),
  }),

  tips: z.object({
    ircSection: z.literal('IRC § 224'),
    schedule1APart: z.literal('Part II'),
    w2ReportingCode: z.literal('Box 12, Code TP'),
    ttocW2Box: z.literal('Box 14b'),
    unreportedTipsForm: z.literal('Form 4137'),
    eligibleFilingStatuses: z.array(FilingStatusSchema),
    mfsEligible: z.literal(false),
    /** $25,000 per return across all eligible statuses (does NOT double to $50,000 for MFJ) */
    annualCap: StatusNumberMapSchema.refine((c) => c.mfj === 25000 && c.single === 25000, {
      message: 'Tips annual cap must remain $25,000 per return for both Single and MFJ',
    }),
    phaseout: PhaseoutRuleSchema.refine((p) => p.roundingMode === 'floor', {
      message: 'Schedule 1-A Part II (Tips) MUST use floor rounding',
    }),
    requiresValidSsn: z.literal(true),
    selfEmployedEligible: z.literal(true),
    selfEmployedCappedAtNetBusinessIncome: z.literal(true),
    sstbDisqualified: z.literal(true),
  }),

  carLoanInterest: z.object({
    ircSection: z.literal('IRC § 163(h)(4)'),
    schedule1APart: z.literal('Part IV'),
    eligibleFilingStatuses: z.array(FilingStatusSchema),
    mfsEligible: z.literal(true),
    /** $10,000 per tax return (NOT per vehicle or per person) */
    annualCap: StatusNumberMapSchema,
    phaseout: PhaseoutRuleSchema.refine((p) => p.roundingMode === 'ceil', {
      message: 'Schedule 1-A Part IV (Car Loan Interest) MUST use ceil rounding',
    }),
    fullPhaseoutMagi: StatusNumberMapSchema,
    vehicleAndLoanGates: z.object({
      loanOriginatedAfterDate: z.literal('2024-12-31'),
      requiresFirstLien: z.literal(true),
      requiresNewVehicleOriginalUse: z.literal(true),
      requiresUsFinalAssembly: z.literal(true),
      requiresVinOnReturn: z.literal(true),
      maxGvwrLbsExclusive: z.literal(14000),
      requiresPersonalUse: z.literal(true),
      reduceByBusinessInterestDollarForDollar: z.literal(true),
    }),
  }),
});

export type ObbbaRules = z.infer<typeof ObbbaRulesSchema>;

const RAW_OBBBA_RULES: ObbbaRules = {
  effectiveTaxYears: {
    start: 2025,
    end: 2028,
  },
  formReference: 'Form 1040 Line 13a / Schedule 1-A',
  positionInTaxFormula: 'below_agi_alongside_standard_or_itemized',
  reducesAgiOrMagi: false,
  exemptFromFica: false,

  overtime: {
    ircSection: 'IRC § 225',
    schedule1APart: 'Part III',
    w2ReportingCode: 'Box 12, Code TT',
    eligibleFilingStatuses: ['single', 'mfj', 'hoh'],
    mfsEligible: false,
    annualCap: {
      single: 12500,
      mfj: 25000,
      hoh: 12500,
      mfs: 0,
    },
    phaseout: {
      magiThreshold: {
        single: 150000,
        mfj: 300000,
        hoh: 150000,
        mfs: 0,
      },
      incrementSize: 1000,
      reductionPerIncrement: 100,
      roundingMode: 'floor',
      applyCapBeforePhaseout: true,
    },
    flsaExtraction: {
      halfTimeMultiplier: 0.5,
      divisorFor1_5xPay: 3,
      divisorFor2_0xPay: 4,
    },
    requiresValidSsn: true,
    requiresNonExemptW2: true,
    selfEmployedEligible: false,
  },

  tips: {
    ircSection: 'IRC § 224',
    schedule1APart: 'Part II',
    w2ReportingCode: 'Box 12, Code TP',
    ttocW2Box: 'Box 14b',
    unreportedTipsForm: 'Form 4137',
    eligibleFilingStatuses: ['single', 'mfj', 'hoh'],
    mfsEligible: false,
    annualCap: {
      single: 25000,
      mfj: 25000,
      hoh: 25000,
      mfs: 0,
    },
    phaseout: {
      magiThreshold: {
        single: 150000,
        mfj: 300000,
        hoh: 150000,
        mfs: 0,
      },
      incrementSize: 1000,
      reductionPerIncrement: 100,
      roundingMode: 'floor',
      applyCapBeforePhaseout: true,
    },
    requiresValidSsn: true,
    selfEmployedEligible: true,
    selfEmployedCappedAtNetBusinessIncome: true,
    sstbDisqualified: true,
  },

  carLoanInterest: {
    ircSection: 'IRC § 163(h)(4)',
    schedule1APart: 'Part IV',
    eligibleFilingStatuses: ['single', 'mfj', 'mfs', 'hoh'],
    mfsEligible: true,
    annualCap: {
      single: 10000,
      mfj: 10000,
      mfs: 10000,
      hoh: 10000,
    },
    phaseout: {
      magiThreshold: {
        single: 100000,
        mfj: 200000,
        mfs: 100000,
        hoh: 100000,
      },
      incrementSize: 1000,
      reductionPerIncrement: 200,
      roundingMode: 'ceil',
      applyCapBeforePhaseout: true,
    },
    fullPhaseoutMagi: {
      single: 150000,
      mfj: 250000,
      mfs: 150000,
      hoh: 150000,
    },
    vehicleAndLoanGates: {
      loanOriginatedAfterDate: '2024-12-31',
      requiresFirstLien: true,
      requiresNewVehicleOriginalUse: true,
      requiresUsFinalAssembly: true,
      requiresVinOnReturn: true,
      maxGvwrLbsExclusive: 14000,
      requiresPersonalUse: true,
      reduceByBusinessInterestDollarForDollar: true,
    },
  },
};

export const OBBBA_RULES: Readonly<ObbbaRules> = Object.freeze(
  ObbbaRulesSchema.parse(RAW_OBBBA_RULES)
);

export function isStatusEligibleForObbbaDeduction(
  deduction: 'overtime' | 'tips' | 'carLoanInterest',
  filingStatus: FilingStatus
): boolean {
  return OBBBA_RULES[deduction].eligibleFilingStatuses.includes(filingStatus);
}

```

---

### 3. `src/data/social-security-2027.ts`

```ts
import { z } from 'zod';
import type { FilingStatus } from './federal-tax';

/**
 * Verified 2027 Social Security COLA & Medicare Part B / Part D IRMAA Dataset
 *
 * Primary Sources:
 * - SSA 2027 COLA Fact Sheet (October 2026): 3.6% COLA effective Dec 2026 benefits paid Jan 2027.
 * - CMS 2027 Medicare Parts A & B Fact Sheet (November 17, 2026): $209.40 standard Part B premium,
 *   $292 annual Part B deductible, and 2027 IRMAA tiers based on 2025 MAGI.
 */

export const IrmaaTierSchema = z.object({
  tierNumber: z.number().int().min(0).max(5),
  /** Inclusive upper bound of 2025 MAGI; null = top uncapped bracket */
  magi2025UpTo: z.number().positive().nullable(),
  partBIrmaaSurcharge: z.number().nonnegative(),
  totalMonthlyPartB: z.number().positive(),
  partDIrmaaSurcharge: z.number().nonnegative(),
  label: z.string(),
});

export type IrmaaTier = z.infer<typeof IrmaaTierSchema>;

const STANDARD_PART_B_2027 = 209.4;

const IrmaaScheduleSchema = z
  .array(IrmaaTierSchema)
  .min(3)
  .refine((tiers) => tiers[tiers.length - 1]?.magi2025UpTo === null, {
    message: 'Final IRMAA tier must have magi2025UpTo: null',
  })
  .refine(
    (tiers) =>
      tiers.every(
        (t) =>
          Math.abs(
            Math.round((STANDARD_PART_B_2027 + t.partBIrmaaSurcharge) * 100) / 100 -
              t.totalMonthlyPartB
          ) < 0.001
      ),
    {
      message: 'Every IRMAA tier totalMonthlyPartB must equal $209.40 + partBIrmaaSurcharge',
    }
  );

export const SocialSecurity2027ConfigSchema = z.object({
  benefitYear: z.literal(2027),
  irmaaLookbackTaxYear: z.literal(2025),
  sources: z.object({
    ssa: z.string(),
    cms: z.string(),
  }),
  colaRate: z.literal(0.036),
  averageRetiredWorkerMonthly: z.object({
    gross2026: z.literal(2095),
    gross2027PublishedEstimate: z.literal(2170),
  }),
  medicarePartB: z.object({
    standardPremium2026: z.literal(202.9),
    standardPremium2027: z.literal(209.4),
    standardPremiumIncrease: z.literal(6.5),
    annualDeductible2026: z.literal(283),
    annualDeductible2027: z.literal(292),
  }),
  ssaRounding: z.object({
    /** Multiply 2026 gross * 1.036 and truncate DOWN to next lower $0.10 */
    grossColaStep: z.literal(0.1),
    grossColaDirection: z.literal('floor'),
    /** Subtract deductions and truncate DOWN to next lower $1.00 */
    netDepositStep: z.literal(1),
    netDepositDirection: z.literal('floor'),
  }),
  irmaaTiers: z.object({
    /** Single, Head of Household, QSS, and MFS who lived APART from spouse all of 2025 */
    individual: IrmaaScheduleSchema,
    /** Married Filing Jointly */
    mfj: IrmaaScheduleSchema,
    /** Married Filing Separately who LIVED WITH spouse at any time in 2025 (3-tier cliff) */
    mfsLivedWithSpouse: IrmaaScheduleSchema,
  }),
});

export type SocialSecurity2027Config = z.infer<typeof SocialSecurity2027ConfigSchema>;

const RAW_SOCIAL_SECURITY_2027: SocialSecurity2027Config = {
  benefitYear: 2027,
  irmaaLookbackTaxYear: 2025,
  sources: {
    ssa: 'Social Security Administration 2027 COLA Fact Sheet (October 2026)',
    cms: 'CMS 2027 Medicare Parts A & B Fact Sheet (November 17, 2026)',
  },
  colaRate: 0.036,
  averageRetiredWorkerMonthly: {
    gross2026: 2095,
    gross2027PublishedEstimate: 2170,
  },
  medicarePartB: {
    standardPremium2026: 202.9,
    standardPremium2027: 209.4,
    standardPremiumIncrease: 6.5,
    annualDeductible2026: 283,
    annualDeductible2027: 292,
  },
  ssaRounding: {
    grossColaStep: 0.1,
    grossColaDirection: 'floor',
    netDepositStep: 1,
    netDepositDirection: 'floor',
  },
  irmaaTiers: {
    individual: [
      {
        tierNumber: 0,
        magi2025UpTo: 112000,
        partBIrmaaSurcharge: 0,
        totalMonthlyPartB: 209.4,
        partDIrmaaSurcharge: 0,
        label: 'Standard ($112,000 or less)',
      },
      {
        tierNumber: 1,
        magi2025UpTo: 141000,
        partBIrmaaSurcharge: 83.7,
        totalMonthlyPartB: 293.1,
        partDIrmaaSurcharge: 15.4,
        label: 'Tier 1 ($112,001 – $141,000)',
      },
      {
        tierNumber: 2,
        magi2025UpTo: 177000,
        partBIrmaaSurcharge: 209.4,
        totalMonthlyPartB: 418.8,
        partDIrmaaSurcharge: 39.7,
        label: 'Tier 2 ($141,001 – $177,000)',
      },
      {
        tierNumber: 3,
        magi2025UpTo: 212000,
        partBIrmaaSurcharge: 335.0,
        totalMonthlyPartB: 544.4,
        partDIrmaaSurcharge: 64.0,
        label: 'Tier 3 ($177,001 – $212,000)',
      },
      {
        tierNumber: 4,
        magi2025UpTo: 499999,
        partBIrmaaSurcharge: 460.6,
        totalMonthlyPartB: 670.0,
        partDIrmaaSurcharge: 88.3,
        label: 'Tier 4 ($212,001 – $499,999)',
      },
      {
        tierNumber: 5,
        magi2025UpTo: null,
        partBIrmaaSurcharge: 502.4,
        totalMonthlyPartB: 711.8,
        partDIrmaaSurcharge: 96.4,
        label: 'Tier 5 ($500,000 or more)',
      },
    ],
    mfj: [
      {
        tierNumber: 0,
        magi2025UpTo: 224000,
        partBIrmaaSurcharge: 0,
        totalMonthlyPartB: 209.4,
        partDIrmaaSurcharge: 0,
        label: 'Standard ($224,000 or less)',
      },
      {
        tierNumber: 1,
        magi2025UpTo: 282000,
        partBIrmaaSurcharge: 83.7,
        totalMonthlyPartB: 293.1,
        partDIrmaaSurcharge: 15.4,
        label: 'Tier 1 ($224,001 – $282,000)',
      },
      {
        tierNumber: 2,
        magi2025UpTo: 354000,
        partBIrmaaSurcharge: 209.4,
        totalMonthlyPartB: 418.8,
        partDIrmaaSurcharge: 39.7,
        label: 'Tier 2 ($282,001 – $354,000)',
      },
      {
        tierNumber: 3,
        magi2025UpTo: 424000,
        partBIrmaaSurcharge: 335.0,
        totalMonthlyPartB: 544.4,
        partDIrmaaSurcharge: 64.0,
        label: 'Tier 3 ($354,001 – $424,000)',
      },
      {
        tierNumber: 4,
        magi2025UpTo: 749999,
        partBIrmaaSurcharge: 460.6,
        totalMonthlyPartB: 670.0,
        partDIrmaaSurcharge: 88.3,
        label: 'Tier 4 ($424,001 – $749,999)',
      },
      {
        tierNumber: 5,
        magi2025UpTo: null,
        partBIrmaaSurcharge: 502.4,
        totalMonthlyPartB: 711.8,
        partDIrmaaSurcharge: 96.4,
        label: 'Tier 5 ($750,000 or more)',
      },
    ],
    mfsLivedWithSpouse: [
      {
        tierNumber: 0,
        magi2025UpTo: 112000,
        partBIrmaaSurcharge: 0,
        totalMonthlyPartB: 209.4,
        partDIrmaaSurcharge: 0,
        label: 'Standard ($112,000 or less)',
      },
      {
        tierNumber: 4,
        magi2025UpTo: 387999,
        partBIrmaaSurcharge: 460.6,
        totalMonthlyPartB: 670.0,
        partDIrmaaSurcharge: 88.3,
        label: 'MFS Cliff Tier ($112,001 – $387,999)',
      },
      {
        tierNumber: 5,
        magi2025UpTo: null,
        partBIrmaaSurcharge: 502.4,
        totalMonthlyPartB: 711.8,
        partDIrmaaSurcharge: 96.4,
        label: 'MFS Top Tier ($388,000 or more)',
      },
    ],
  },
};

export const SOCIAL_SECURITY_2027: Readonly<SocialSecurity2027Config> = Object.freeze(
  SocialSecurity2027ConfigSchema.parse(RAW_SOCIAL_SECURITY_2027)
);

/** Resolves the exact 2027 CMS IRMAA tier from 2025 MAGI and filing status */
export function resolveIrmaaTier2027(
  magi2025: number,
  filingStatus: FilingStatus,
  livedWithSpouseIn2025 = true
): IrmaaTier {
  const safeMagi = Math.max(0, magi2025);
  const schedule =
    filingStatus === 'mfj'
      ? SOCIAL_SECURITY_2027.irmaaTiers.mfj
      : filingStatus === 'mfs' && livedWithSpouseIn2025
        ? SOCIAL_SECURITY_2027.irmaaTiers.mfsLivedWithSpouse
        : SOCIAL_SECURITY_2027.irmaaTiers.individual;

  return (
    schedule.find((tier) => tier.magi2025UpTo === null || safeMagi <= tier.magi2025UpTo) ??
    schedule[schedule.length - 1]
  );
}

```