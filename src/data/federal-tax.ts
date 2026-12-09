import { z } from 'zod';

/**
 * Verified Federal Income Tax Brackets, Standard Deductions & FICA Limits
 *
 * Primary Sources:
 * - Tax Year 2026: IRS Rev. Proc. 2025-32 (used for returns filed Janâ€“Apr 2027)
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
    usageLabel: '2026 Tax Year (Filed Janâ€“Apr 2027)',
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

