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
        label: 'Tier 1 ($112,001 â€“ $141,000)',
      },
      {
        tierNumber: 2,
        magi2025UpTo: 177000,
        partBIrmaaSurcharge: 209.4,
        totalMonthlyPartB: 418.8,
        partDIrmaaSurcharge: 39.7,
        label: 'Tier 2 ($141,001 â€“ $177,000)',
      },
      {
        tierNumber: 3,
        magi2025UpTo: 212000,
        partBIrmaaSurcharge: 335.0,
        totalMonthlyPartB: 544.4,
        partDIrmaaSurcharge: 64.0,
        label: 'Tier 3 ($177,001 â€“ $212,000)',
      },
      {
        tierNumber: 4,
        magi2025UpTo: 499999,
        partBIrmaaSurcharge: 460.6,
        totalMonthlyPartB: 670.0,
        partDIrmaaSurcharge: 88.3,
        label: 'Tier 4 ($212,001 â€“ $499,999)',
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
        label: 'Tier 1 ($224,001 â€“ $282,000)',
      },
      {
        tierNumber: 2,
        magi2025UpTo: 354000,
        partBIrmaaSurcharge: 209.4,
        totalMonthlyPartB: 418.8,
        partDIrmaaSurcharge: 39.7,
        label: 'Tier 2 ($282,001 â€“ $354,000)',
      },
      {
        tierNumber: 3,
        magi2025UpTo: 424000,
        partBIrmaaSurcharge: 335.0,
        totalMonthlyPartB: 544.4,
        partDIrmaaSurcharge: 64.0,
        label: 'Tier 3 ($354,001 â€“ $424,000)',
      },
      {
        tierNumber: 4,
        magi2025UpTo: 749999,
        partBIrmaaSurcharge: 460.6,
        totalMonthlyPartB: 670.0,
        partDIrmaaSurcharge: 88.3,
        label: 'Tier 4 ($424,001 â€“ $749,999)',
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
        label: 'MFS Cliff Tier ($112,001 â€“ $387,999)',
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

