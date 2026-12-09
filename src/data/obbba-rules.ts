import { z } from 'zod';
import { FilingStatusSchema, type FilingStatus } from './federal-tax';

/**
 * Verified OBBBA / Schedule 1-A Deduction Rules (Tax Years 2025â€“2028)
 *
 * Primary Sources:
 * - IRC Â§ 224 (P.L. 119-21 Â§ 70201) â€” No Tax on Tips (Schedule 1-A Part II)
 * - IRC Â§ 225 (P.L. 119-21 Â§ 70202) â€” No Tax on Overtime (Schedule 1-A Part III)
 * - IRC Â§ 163(h)(4) (P.L. 119-21 Â§ 70203) â€” No Tax on Car Loan Interest (Schedule 1-A Part IV)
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
    ircSection: z.literal('IRC Â§ 225'),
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
    ircSection: z.literal('IRC Â§ 224'),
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
    ircSection: z.literal('IRC Â§ 163(h)(4)'),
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
    ircSection: 'IRC Â§ 225',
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
    ircSection: 'IRC Â§ 224',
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
    ircSection: 'IRC Â§ 163(h)(4)',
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

