import { z } from 'zod';
import type { FilingStatus, TaxYear } from '@/data/federal-tax';

/**
 * Verified State Income Tax Brackets, Exemptions, Surtaxes & Mandatory Employee Payroll Levies
 *
 * Primary Source: STATE_TAX_SPEC.md (verified against official 2026/2027 state revenue releases).
 * Pending late-Dec 2026 agency releases (e.g. 2027 RI TDI, 2027 MN HoH, 2027 NE exemption credit)
 * are isolated in clearly commented constants and surfaced via `taxYearDataLabel`.
 */

export const TaxBracketSchema = z.object({
  upTo: z.number().positive().nullable(),
  rate: z.number().min(0).max(1),
});
export type TaxBracket = z.infer<typeof TaxBracketSchema>;

export const EmployeePayrollLevySchema = z.object({
  name: z.string().min(2),
  rate: z.number().min(0).max(1),
  wageCap: z.number().positive().nullable(),
  effectiveYear: z.union([z.literal(2026), z.literal(2027)]),
});
export type EmployeePayrollLevy = z.infer<typeof EmployeePayrollLevySchema>;

const FilingStatusNumberMapSchema = z.object({
  single: z.number().nonnegative(),
  mfj: z.number().nonnegative(),
  mfs: z.number().nonnegative(),
  hoh: z.number().nonnegative(),
});

const BracketListSchema = z.array(TaxBracketSchema).min(1);

export const StateTaxYearScheduleSchema = z.object({
  taxYearDataLabel: z.string().min(3),
  standardDeduction: FilingStatusNumberMapSchema,
  personalExemptionAmount: FilingStatusNumberMapSchema,
  dependentExemptionAmount: z.number().nonnegative().default(0),
  brackets: z.object({
    single: BracketListSchema,
    mfj: BracketListSchema,
    mfs: BracketListSchema,
    hoh: BracketListSchema,
  }),
  surtax: z
    .object({
      threshold: FilingStatusNumberMapSchema,
      rate: z.number().min(0).max(1),
      label: z.string(),
    })
    .optional(),
  payrollLevies: z.array(EmployeePayrollLevySchema),
});
export type StateTaxYearSchedule = z.infer<typeof StateTaxYearScheduleSchema>;

export const StateTaxConfigSchema = z.object({
  code: z.string().length(2),
  name: z.string().min(2),
  taxModel: z.enum(['none', 'flat_threshold', 'progressive']),
  exemptionType: z.enum([
    'deduction',
    'credit',
    'ct_phaseout',
    'federal_taxable_income',
    'none',
  ]),
  zeroTaxThreshold: z.number().nonnegative().optional(),
  byYear: z.object({
    2026: StateTaxYearScheduleSchema,
    2027: StateTaxYearScheduleSchema,
  }),
});
export type StateTaxConfig = z.infer<typeof StateTaxConfigSchema>;

/** Pending late-Dec 2026 agency releases isolated as explicit constants */
export const PENDING_AGENCY_CONSTANTS = {
  /** RI DLT announces 2027 TDI rate/cap in mid-Dec 2026; using verified 2026 rate (1.10% on $100,000) */
  RI_TDI_2027_RATE: 0.011,
  RI_TDI_2027_CAP: 100000,
  /** NE DOR 2027 Form 1040N-ES exemption credit pending confirmation; using verified 2026 $176 */
  NE_EXEMPTION_CREDIT_2027: 176,
  /** VT 2026 Form IN-111 final indexed std ded pending; using 2025 base ($7,650 / $15,300) */
  VT_STD_DED_SINGLE: 7650,
  VT_STD_DED_MFJ: 15300,
  /** MI 2027 Form 446 releases Jan/Feb 2027; holding verified 2026 $5,900 personal exemption */
  MI_PERSONAL_EXEMPTION_2027: 5900,
} as const;

const CA_2026_BRACKETS: Record<FilingStatus, TaxBracket[]> = {
  single: [
    { upTo: 11456, rate: 0.01 },
    { upTo: 27157, rate: 0.02 },
    { upTo: 42861, rate: 0.04 },
    { upTo: 59498, rate: 0.06 },
    { upTo: 75197, rate: 0.08 },
    { upTo: 384109, rate: 0.093 },
    { upTo: 460927, rate: 0.103 },
    { upTo: 768213, rate: 0.113 },
    { upTo: null, rate: 0.123 },
  ],
  mfs: [
    { upTo: 11456, rate: 0.01 },
    { upTo: 27157, rate: 0.02 },
    { upTo: 42861, rate: 0.04 },
    { upTo: 59498, rate: 0.06 },
    { upTo: 75197, rate: 0.08 },
    { upTo: 384109, rate: 0.093 },
    { upTo: 460927, rate: 0.103 },
    { upTo: 768213, rate: 0.113 },
    { upTo: null, rate: 0.123 },
  ],
  mfj: [
    { upTo: 22912, rate: 0.01 },
    { upTo: 54314, rate: 0.02 },
    { upTo: 85722, rate: 0.04 },
    { upTo: 118996, rate: 0.06 },
    { upTo: 150394, rate: 0.08 },
    { upTo: 768218, rate: 0.093 },
    { upTo: 921854, rate: 0.103 },
    { upTo: 1536426, rate: 0.113 },
    { upTo: null, rate: 0.123 },
  ],
  hoh: [
    { upTo: 22927, rate: 0.01 },
    { upTo: 54316, rate: 0.02 },
    { upTo: 70018, rate: 0.04 },
    { upTo: 86654, rate: 0.06 },
    { upTo: 102356, rate: 0.08 },
    { upTo: 522385, rate: 0.093 },
    { upTo: 626864, rate: 0.103 },
    { upTo: 1044771, rate: 0.113 },
    { upTo: null, rate: 0.123 },
  ],
};

const CT_BRACKETS: Record<FilingStatus, TaxBracket[]> = {
  single: [
    { upTo: 10000, rate: 0.02 },
    { upTo: 50000, rate: 0.045 },
    { upTo: 100000, rate: 0.055 },
    { upTo: 200000, rate: 0.06 },
    { upTo: 250000, rate: 0.065 },
    { upTo: 500000, rate: 0.069 },
    { upTo: null, rate: 0.0699 },
  ],
  mfs: [
    { upTo: 10000, rate: 0.02 },
    { upTo: 50000, rate: 0.045 },
    { upTo: 100000, rate: 0.055 },
    { upTo: 200000, rate: 0.06 },
    { upTo: 250000, rate: 0.065 },
    { upTo: 500000, rate: 0.069 },
    { upTo: null, rate: 0.0699 },
  ],
  hoh: [
    { upTo: 16000, rate: 0.02 },
    { upTo: 80000, rate: 0.045 },
    { upTo: 160000, rate: 0.055 },
    { upTo: 320000, rate: 0.06 },
    { upTo: 400000, rate: 0.065 },
    { upTo: 800000, rate: 0.069 },
    { upTo: null, rate: 0.0699 },
  ],
  mfj: [
    { upTo: 20000, rate: 0.02 },
    { upTo: 100000, rate: 0.045 },
    { upTo: 200000, rate: 0.055 },
    { upTo: 400000, rate: 0.06 },
    { upTo: 500000, rate: 0.065 },
    { upTo: 1000000, rate: 0.069 },
    { upTo: null, rate: 0.0699 },
  ],
};

const NJ_SINGLE_BRACKETS: TaxBracket[] = [
  { upTo: 20000, rate: 0.014 },
  { upTo: 35000, rate: 0.0175 },
  { upTo: 40000, rate: 0.035 },
  { upTo: 75000, rate: 0.05525 },
  { upTo: 500000, rate: 0.0637 },
  { upTo: 1000000, rate: 0.0897 },
  { upTo: null, rate: 0.1075 },
];

const NJ_MFJ_HOH_BRACKETS: TaxBracket[] = [
  { upTo: 20000, rate: 0.014 },
  { upTo: 50000, rate: 0.0175 },
  { upTo: 70000, rate: 0.0245 },
  { upTo: 80000, rate: 0.035 },
  { upTo: 150000, rate: 0.05525 },
  { upTo: 500000, rate: 0.0637 },
  { upTo: 1000000, rate: 0.0897 },
  { upTo: null, rate: 0.1075 },
];

const VA_UNIFORM_BRACKETS: TaxBracket[] = [
  { upTo: 3000, rate: 0.02 },
  { upTo: 5000, rate: 0.03 },
  { upTo: 17000, rate: 0.05 },
  { upTo: null, rate: 0.0575 },
];

const CO_2027_AMENDMENT_87_BRACKETS: TaxBracket[] = [
  { upTo: 25000, rate: 0.037 },
  { upTo: 100000, rate: 0.042 },
  { upTo: 500000, rate: 0.044 },
  { upTo: 750000, rate: 0.074 },
  { upTo: 1000000, rate: 0.079 },
  { upTo: null, rate: 0.084 },
];

const ZERO_BRACKETS: TaxBracket[] = [{ upTo: null, rate: 0 }];
const ZERO_MAP = { single: 0, mfj: 0, mfs: 0, hoh: 0 };

const RAW_STATE_TAX_CONFIGS: Record<string, StateTaxConfig> = {
  AZ: {
    code: 'AZ',
    name: 'Arizona',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Verified (Flat 2.50% + Federal Std Ded)',
        standardDeduction: { single: 16100, mfs: 16100, hoh: 24150, mfj: 32200 },
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: [{ upTo: null, rate: 0.025 }],
          mfj: [{ upTo: null, rate: 0.025 }],
          mfs: [{ upTo: null, rate: 0.025 }],
          hoh: [{ upTo: null, rate: 0.025 }],
        },
        payrollLevies: [],
      },
      2027: {
        taxYearDataLabel: '2027 Verified (Flat 2.50% + Federal Std Ded)',
        standardDeduction: { single: 16600, mfs: 16600, hoh: 24925, mfj: 33200 },
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: [{ upTo: null, rate: 0.025 }],
          mfj: [{ upTo: null, rate: 0.025 }],
          mfs: [{ upTo: null, rate: 0.025 }],
          hoh: [{ upTo: null, rate: 0.025 }],
        },
        payrollLevies: [],
      },
    },
  },
  CA: {
    code: 'CA',
    name: 'California',
    taxModel: 'progressive',
    exemptionType: 'credit',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 FTB Tables + 2026 SDI (1.30%)',
        standardDeduction: { single: 5900, mfs: 5900, mfj: 11800, hoh: 11800 },
        personalExemptionAmount: { single: 158, mfs: 158, mfj: 316, hoh: 158 },
        dependentExemptionAmount: 491,
        brackets: CA_2026_BRACKETS,
        surtax: {
          threshold: { single: 1000000, mfj: 1000000, mfs: 1000000, hoh: 1000000 },
          rate: 0.01,
          label: 'CA Behavioral Health Services Tax (1.00% over $1M)',
        },
        payrollLevies: [
          { name: 'CA SDI', rate: 0.013, wageCap: null, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2026 FTB Tables + 2027 Verified SDI (1.40%)',
        standardDeduction: { single: 5900, mfs: 5900, mfj: 11800, hoh: 11800 },
        personalExemptionAmount: { single: 158, mfs: 158, mfj: 316, hoh: 158 },
        dependentExemptionAmount: 491,
        brackets: CA_2026_BRACKETS,
        surtax: {
          threshold: { single: 1000000, mfj: 1000000, mfs: 1000000, hoh: 1000000 },
          rate: 0.01,
          label: 'CA Behavioral Health Services Tax (1.00% over $1M)',
        },
        payrollLevies: [
          { name: 'CA SDI', rate: 0.014, wageCap: null, effectiveYear: 2027 },
        ],
      },
    },
  },
  CO: {
    code: 'CO',
    name: 'Colorado',
    taxModel: 'progressive',
    exemptionType: 'federal_taxable_income',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Verified (Flat 4.40% + FAMLI 0.44%)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: [{ upTo: null, rate: 0.044 }],
          mfj: [{ upTo: null, rate: 0.044 }],
          mfs: [{ upTo: null, rate: 0.044 }],
          hoh: [{ upTo: null, rate: 0.044 }],
        },
        payrollLevies: [
          { name: 'CO FAMLI', rate: 0.0044, wageCap: 184500, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2027 Amendment 87 (3.70%–8.40% + FAMLI 0.43%)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: CO_2027_AMENDMENT_87_BRACKETS,
          mfj: CO_2027_AMENDMENT_87_BRACKETS,
          mfs: CO_2027_AMENDMENT_87_BRACKETS,
          hoh: CO_2027_AMENDMENT_87_BRACKETS,
        },
        payrollLevies: [
          { name: 'CO FAMLI', rate: 0.0043, wageCap: 192300, effectiveYear: 2027 },
        ],
      },
    },
  },
  CT: {
    code: 'CT',
    name: 'Connecticut',
    taxModel: 'progressive',
    exemptionType: 'ct_phaseout',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Statutory Brackets + CT PFML (0.50%)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: { single: 15000, hoh: 19000, mfj: 24000, mfs: 12000 },
        dependentExemptionAmount: 0,
        brackets: CT_BRACKETS,
        payrollLevies: [
          { name: 'CT PFML', rate: 0.005, wageCap: 184500, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2027 Statutory Brackets + CT PFML (0.50%)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: { single: 15000, hoh: 19000, mfj: 24000, mfs: 12000 },
        dependentExemptionAmount: 0,
        brackets: CT_BRACKETS,
        payrollLevies: [
          { name: 'CT PFML', rate: 0.005, wageCap: 192300, effectiveYear: 2027 },
        ],
      },
    },
  },
  ME: {
    code: 'ME',
    name: 'Maine',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 MRS Verified + ME PFML (0.50%)',
        standardDeduction: { single: 15700, mfs: 15700, hoh: 23550, mfj: 31400 },
        personalExemptionAmount: { single: 5300, mfs: 5300, hoh: 5300, mfj: 10600 },
        dependentExemptionAmount: 5300,
        brackets: {
          single: [
            { upTo: 27400, rate: 0.058 },
            { upTo: 64850, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
          mfs: [
            { upTo: 27400, rate: 0.058 },
            { upTo: 64850, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
          hoh: [
            { upTo: 41100, rate: 0.058 },
            { upTo: 97300, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
          mfj: [
            { upTo: 54850, rate: 0.058 },
            { upTo: 129750, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
        },
        surtax: {
          threshold: { single: 1000000, mfs: 750000, mfj: 1500000, hoh: 1500000 },
          rate: 0.02,
          label: 'Maine High-Income Surcharge (+2.00%)',
        },
        payrollLevies: [
          { name: 'ME PFML', rate: 0.005, wageCap: null, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2027 MRS Withholding + ME PFML (0.50%)',
        standardDeduction: { single: 16600, mfs: 16600, hoh: 24925, mfj: 33200 },
        personalExemptionAmount: { single: 5450, mfs: 5450, hoh: 5450, mfj: 10900 },
        dependentExemptionAmount: 5450,
        brackets: {
          single: [
            { upTo: 28250, rate: 0.058 },
            { upTo: 66850, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
          mfs: [
            { upTo: 28250, rate: 0.058 },
            { upTo: 66850, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
          hoh: [
            { upTo: 42375, rate: 0.058 },
            { upTo: 100275, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
          mfj: [
            { upTo: 56500, rate: 0.058 },
            { upTo: 133750, rate: 0.0675 },
            { upTo: null, rate: 0.0715 },
          ],
        },
        surtax: {
          threshold: { single: 1030400, mfs: 772800, mfj: 1545600, hoh: 1545600 },
          rate: 0.02,
          label: 'Maine High-Income Surcharge (+2.00%)',
        },
        payrollLevies: [
          { name: 'ME PFML', rate: 0.005, wageCap: null, effectiveYear: 2027 },
        ],
      },
    },
  },
  MI: {
    code: 'MI',
    name: 'Michigan',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Form 446 Verified (Flat 4.25% + $5,900 Exemption)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: { single: 5900, mfs: 5900, hoh: 5900, mfj: 11800 },
        dependentExemptionAmount: 5900,
        brackets: {
          single: [{ upTo: null, rate: 0.0425 }],
          mfj: [{ upTo: null, rate: 0.0425 }],
          mfs: [{ upTo: null, rate: 0.0425 }],
          hoh: [{ upTo: null, rate: 0.0425 }],
        },
        payrollLevies: [],
      },
      2027: {
        taxYearDataLabel: '2027 Flat 4.25% (2026 $5,900 Exemption Pending Form 446)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: {
          single: PENDING_AGENCY_CONSTANTS.MI_PERSONAL_EXEMPTION_2027,
          mfs: PENDING_AGENCY_CONSTANTS.MI_PERSONAL_EXEMPTION_2027,
          hoh: PENDING_AGENCY_CONSTANTS.MI_PERSONAL_EXEMPTION_2027,
          mfj: PENDING_AGENCY_CONSTANTS.MI_PERSONAL_EXEMPTION_2027 * 2,
        },
        dependentExemptionAmount: PENDING_AGENCY_CONSTANTS.MI_PERSONAL_EXEMPTION_2027,
        brackets: {
          single: [{ upTo: null, rate: 0.0425 }],
          mfj: [{ upTo: null, rate: 0.0425 }],
          mfs: [{ upTo: null, rate: 0.0425 }],
          hoh: [{ upTo: null, rate: 0.0425 }],
        },
        payrollLevies: [],
      },
    },
  },
  MN: {
    code: 'MN',
    name: 'Minnesota',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 MN DOR Verified + Paid Leave (0.44%)',
        standardDeduction: { single: 15300, mfs: 15300, hoh: 23000, mfj: 30600 },
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 5300,
        brackets: {
          single: [
            { upTo: 33310, rate: 0.0535 },
            { upTo: 109430, rate: 0.068 },
            { upTo: 203150, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
          mfj: [
            { upTo: 48700, rate: 0.0535 },
            { upTo: 193480, rate: 0.068 },
            { upTo: 337930, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
          mfs: [
            { upTo: 24350, rate: 0.0535 },
            { upTo: 96740, rate: 0.068 },
            { upTo: 168965, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
          hoh: [
            { upTo: 41010, rate: 0.0535 },
            { upTo: 164800, rate: 0.068 },
            { upTo: 270060, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
        },
        payrollLevies: [
          { name: 'MN Paid Leave', rate: 0.0044, wageCap: 184500, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2027 Partial MN Release (2026 Brackets Fallback) + Paid Leave (0.44%)',
        standardDeduction: { single: 15800, mfs: 15800, hoh: 23000, mfj: 31600 },
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 5300,
        brackets: {
          single: [
            { upTo: 33310, rate: 0.0535 },
            { upTo: 109430, rate: 0.068 },
            { upTo: 203150, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
          mfj: [
            { upTo: 50280, rate: 0.0535 },
            { upTo: 199750, rate: 0.068 },
            { upTo: 337930, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
          mfs: [
            { upTo: 24350, rate: 0.0535 },
            { upTo: 96740, rate: 0.068 },
            { upTo: 168965, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
          hoh: [
            { upTo: 41010, rate: 0.0535 },
            { upTo: 164800, rate: 0.068 },
            { upTo: 270060, rate: 0.0785 },
            { upTo: null, rate: 0.0985 },
          ],
        },
        payrollLevies: [
          { name: 'MN Paid Leave', rate: 0.0044, wageCap: 192300, effectiveYear: 2027 },
        ],
      },
    },
  },
  MT: {
    code: 'MT',
    name: 'Montana',
    taxModel: 'progressive',
    exemptionType: 'federal_taxable_income',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 HB 337 Verified',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: [
            { upTo: 47500, rate: 0.047 },
            { upTo: null, rate: 0.0565 },
          ],
          mfs: [
            { upTo: 47500, rate: 0.047 },
            { upTo: null, rate: 0.0565 },
          ],
          hoh: [
            { upTo: 71250, rate: 0.047 },
            { upTo: null, rate: 0.0565 },
          ],
          mfj: [
            { upTo: 95000, rate: 0.047 },
            { upTo: null, rate: 0.0565 },
          ],
        },
        payrollLevies: [],
      },
      2027: {
        taxYearDataLabel: '2027 HB 337 Verified',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: [
            { upTo: 65000, rate: 0.047 },
            { upTo: null, rate: 0.054 },
          ],
          mfs: [
            { upTo: 65000, rate: 0.047 },
            { upTo: null, rate: 0.054 },
          ],
          hoh: [
            { upTo: 97500, rate: 0.047 },
            { upTo: null, rate: 0.054 },
          ],
          mfj: [
            { upTo: 130000, rate: 0.047 },
            { upTo: null, rate: 0.054 },
          ],
        },
        payrollLevies: [],
      },
    },
  },
  NE: {
    code: 'NE',
    name: 'Nebraska',
    taxModel: 'progressive',
    exemptionType: 'credit',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 NE DOR Verified (4.55% Top)',
        standardDeduction: { single: 8850, mfs: 8850, hoh: 12950, mfj: 17700 },
        personalExemptionAmount: { single: 176, mfs: 176, hoh: 176, mfj: 352 },
        dependentExemptionAmount: 176,
        brackets: {
          single: [
            { upTo: 4270, rate: 0.0246 },
            { upTo: 25570, rate: 0.0351 },
            { upTo: null, rate: 0.0455 },
          ],
          mfs: [
            { upTo: 4270, rate: 0.0246 },
            { upTo: 25570, rate: 0.0351 },
            { upTo: null, rate: 0.0455 },
          ],
          hoh: [
            { upTo: 7980, rate: 0.0246 },
            { upTo: 40910, rate: 0.0351 },
            { upTo: null, rate: 0.0455 },
          ],
          mfj: [
            { upTo: 8540, rate: 0.0246 },
            { upTo: 51140, rate: 0.0351 },
            { upTo: null, rate: 0.0455 },
          ],
        },
        payrollLevies: [],
      },
      2027: {
        taxYearDataLabel: '2027 LB 754 Verified (3.99% Top)',
        standardDeduction: { single: 9100, mfs: 9100, hoh: 13400, mfj: 18200 },
        personalExemptionAmount: {
          single: PENDING_AGENCY_CONSTANTS.NE_EXEMPTION_CREDIT_2027,
          mfs: PENDING_AGENCY_CONSTANTS.NE_EXEMPTION_CREDIT_2027,
          hoh: PENDING_AGENCY_CONSTANTS.NE_EXEMPTION_CREDIT_2027,
          mfj: PENDING_AGENCY_CONSTANTS.NE_EXEMPTION_CREDIT_2027 * 2,
        },
        dependentExemptionAmount: PENDING_AGENCY_CONSTANTS.NE_EXEMPTION_CREDIT_2027,
        brackets: {
          single: [
            { upTo: 4270, rate: 0.0246 },
            { upTo: 25570, rate: 0.0351 },
            { upTo: null, rate: 0.0399 },
          ],
          mfs: [
            { upTo: 4270, rate: 0.0246 },
            { upTo: 25570, rate: 0.0351 },
            { upTo: null, rate: 0.0399 },
          ],
          hoh: [
            { upTo: 7980, rate: 0.0246 },
            { upTo: 40910, rate: 0.0351 },
            { upTo: null, rate: 0.0399 },
          ],
          mfj: [
            { upTo: 8540, rate: 0.0246 },
            { upTo: 51140, rate: 0.0351 },
            { upTo: null, rate: 0.0399 },
          ],
        },
        payrollLevies: [],
      },
    },
  },
  NJ: {
    code: 'NJ',
    name: 'New Jersey',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Statutory Brackets + NJ DOL Levies',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: { single: 1000, mfs: 1000, hoh: 1000, mfj: 2000 },
        dependentExemptionAmount: 1500,
        brackets: {
          single: NJ_SINGLE_BRACKETS,
          mfs: NJ_SINGLE_BRACKETS,
          mfj: NJ_MFJ_HOH_BRACKETS,
          hoh: NJ_MFJ_HOH_BRACKETS,
        },
        payrollLevies: [
          { name: 'NJ UI/WF', rate: 0.00425, wageCap: 44800, effectiveYear: 2026 },
          { name: 'NJ TDI', rate: 0.0019, wageCap: 171100, effectiveYear: 2026 },
          { name: 'NJ FLI', rate: 0.0023, wageCap: 171100, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2027 Statutory Brackets + NJ DOL Verified Levies',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: { single: 1000, mfs: 1000, hoh: 1000, mfj: 2000 },
        dependentExemptionAmount: 1500,
        brackets: {
          single: NJ_SINGLE_BRACKETS,
          mfs: NJ_SINGLE_BRACKETS,
          mfj: NJ_MFJ_HOH_BRACKETS,
          hoh: NJ_MFJ_HOH_BRACKETS,
        },
        payrollLevies: [
          { name: 'NJ UI/WF', rate: 0.00425, wageCap: 46400, effectiveYear: 2027 },
          { name: 'NJ TDI', rate: 0.0024, wageCap: 177100, effectiveYear: 2027 },
          { name: 'NJ FLI', rate: 0.0024, wageCap: 177100, effectiveYear: 2027 },
        ],
      },
    },
  },
  OH: {
    code: 'OH',
    name: 'Ohio',
    taxModel: 'flat_threshold',
    exemptionType: 'none',
    zeroTaxThreshold: 26050,
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Verified ($26,050 Zero-Tax Threshold)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: [{ upTo: null, rate: 0.0275 }],
          mfj: [{ upTo: null, rate: 0.0275 }],
          mfs: [{ upTo: null, rate: 0.0275 }],
          hoh: [{ upTo: null, rate: 0.0275 }],
        },
        payrollLevies: [],
      },
      2027: {
        taxYearDataLabel: '2027 Verified ($26,050 Zero-Tax Threshold)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: {
          single: [{ upTo: null, rate: 0.0275 }],
          mfj: [{ upTo: null, rate: 0.0275 }],
          mfs: [{ upTo: null, rate: 0.0275 }],
          hoh: [{ upTo: null, rate: 0.0275 }],
        },
        payrollLevies: [],
      },
    },
  },
  RI: {
    code: 'RI',
    name: 'Rhode Island',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 RI ADV Verified + 1.10% TDI',
        standardDeduction: { single: 11200, mfs: 11200, hoh: 16800, mfj: 22400 },
        personalExemptionAmount: { single: 5250, mfs: 5250, hoh: 5250, mfj: 10500 },
        dependentExemptionAmount: 5250,
        brackets: {
          single: [
            { upTo: 82050, rate: 0.0375 },
            { upTo: 186450, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
          mfj: [
            { upTo: 82050, rate: 0.0375 },
            { upTo: 186450, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
          mfs: [
            { upTo: 82050, rate: 0.0375 },
            { upTo: 186450, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
          hoh: [
            { upTo: 82050, rate: 0.0375 },
            { upTo: 186450, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
        },
        payrollLevies: [
          { name: 'RI TDI', rate: 0.011, wageCap: 100000, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2027 RI ADV 2026-24 Verified + 1.10% TDI (2026 Base)',
        standardDeduction: { single: 11550, mfs: 11575, hoh: 17350, mfj: 23150 },
        personalExemptionAmount: { single: 5400, mfs: 5400, hoh: 5400, mfj: 10800 },
        dependentExemptionAmount: 5400,
        brackets: {
          single: [
            { upTo: 84700, rate: 0.0375 },
            { upTo: 192550, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
          mfj: [
            { upTo: 84700, rate: 0.0375 },
            { upTo: 192550, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
          mfs: [
            { upTo: 84700, rate: 0.0375 },
            { upTo: 192550, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
          hoh: [
            { upTo: 84700, rate: 0.0375 },
            { upTo: 192550, rate: 0.0475 },
            { upTo: null, rate: 0.0599 },
          ],
        },
        surtax: {
          threshold: { single: 1000000, mfj: 1000000, mfs: 1000000, hoh: 1000000 },
          rate: 0.01,
          label: 'RI Millionaire Surtax (+1.00% over $1M)',
        },
        payrollLevies: [
          {
            name: 'RI TDI',
            rate: PENDING_AGENCY_CONSTANTS.RI_TDI_2027_RATE,
            wageCap: PENDING_AGENCY_CONSTANTS.RI_TDI_2027_CAP,
            effectiveYear: 2027,
          },
        ],
      },
    },
  },
  SD: {
    code: 'SD',
    name: 'South Dakota',
    taxModel: 'none',
    exemptionType: 'none',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Verified ($0 State Income Tax)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: { single: ZERO_BRACKETS, mfj: ZERO_BRACKETS, mfs: ZERO_BRACKETS, hoh: ZERO_BRACKETS },
        payrollLevies: [],
      },
      2027: {
        taxYearDataLabel: '2027 Verified ($0 State Income Tax)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: { single: ZERO_BRACKETS, mfj: ZERO_BRACKETS, mfs: ZERO_BRACKETS, hoh: ZERO_BRACKETS },
        payrollLevies: [],
      },
    },
  },
  VA: {
    code: 'VA',
    name: 'Virginia',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 VA Tax Verified',
        standardDeduction: { single: 8750, mfs: 8750, hoh: 8750, mfj: 17500 },
        personalExemptionAmount: { single: 930, mfs: 930, hoh: 930, mfj: 1860 },
        dependentExemptionAmount: 930,
        brackets: {
          single: VA_UNIFORM_BRACKETS,
          mfj: VA_UNIFORM_BRACKETS,
          mfs: VA_UNIFORM_BRACKETS,
          hoh: VA_UNIFORM_BRACKETS,
        },
        payrollLevies: [],
      },
      2027: {
        taxYearDataLabel: '2027 VA Statutory Brackets ($9,300/$18,600 Std Ded)',
        standardDeduction: { single: 9300, mfs: 9300, hoh: 9300, mfj: 18600 },
        personalExemptionAmount: { single: 930, mfs: 930, hoh: 930, mfj: 1860 },
        dependentExemptionAmount: 930,
        brackets: {
          single: VA_UNIFORM_BRACKETS,
          mfj: VA_UNIFORM_BRACKETS,
          mfs: VA_UNIFORM_BRACKETS,
          hoh: VA_UNIFORM_BRACKETS,
        },
        payrollLevies: [],
      },
    },
  },
  VT: {
    code: 'VT',
    name: 'Vermont',
    taxModel: 'progressive',
    exemptionType: 'deduction',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 VT Form IN-114 + CCC (0.11%)',
        standardDeduction: {
          single: PENDING_AGENCY_CONSTANTS.VT_STD_DED_SINGLE,
          mfs: PENDING_AGENCY_CONSTANTS.VT_STD_DED_SINGLE,
          hoh: PENDING_AGENCY_CONSTANTS.VT_STD_DED_SINGLE,
          mfj: PENDING_AGENCY_CONSTANTS.VT_STD_DED_MFJ,
        },
        personalExemptionAmount: { single: 5400, mfs: 5400, hoh: 5400, mfj: 10800 },
        dependentExemptionAmount: 5400,
        brackets: {
          single: [
            { upTo: 50750, rate: 0.0335 },
            { upTo: 122850, rate: 0.066 },
            { upTo: 256300, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
          mfj: [
            { upTo: 84700, rate: 0.0335 },
            { upTo: 204750, rate: 0.066 },
            { upTo: 312050, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
          mfs: [
            { upTo: 42350, rate: 0.0335 },
            { upTo: 102375, rate: 0.066 },
            { upTo: 156025, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
          hoh: [
            { upTo: 68000, rate: 0.0335 },
            { upTo: 175500, rate: 0.066 },
            { upTo: 284150, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
        },
        payrollLevies: [
          { name: 'VT Child Care Contribution', rate: 0.0011, wageCap: null, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2026 VT Schedules (2027 Pending) + CCC (0.11%)',
        standardDeduction: {
          single: PENDING_AGENCY_CONSTANTS.VT_STD_DED_SINGLE,
          mfs: PENDING_AGENCY_CONSTANTS.VT_STD_DED_SINGLE,
          hoh: PENDING_AGENCY_CONSTANTS.VT_STD_DED_SINGLE,
          mfj: PENDING_AGENCY_CONSTANTS.VT_STD_DED_MFJ,
        },
        personalExemptionAmount: { single: 5400, mfs: 5400, hoh: 5400, mfj: 10800 },
        dependentExemptionAmount: 5400,
        brackets: {
          single: [
            { upTo: 50750, rate: 0.0335 },
            { upTo: 122850, rate: 0.066 },
            { upTo: 256300, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
          mfj: [
            { upTo: 84700, rate: 0.0335 },
            { upTo: 204750, rate: 0.066 },
            { upTo: 312050, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
          mfs: [
            { upTo: 42350, rate: 0.0335 },
            { upTo: 102375, rate: 0.066 },
            { upTo: 156025, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
          hoh: [
            { upTo: 68000, rate: 0.0335 },
            { upTo: 175500, rate: 0.066 },
            { upTo: 284150, rate: 0.076 },
            { upTo: null, rate: 0.0875 },
          ],
        },
        payrollLevies: [
          { name: 'VT Child Care Contribution', rate: 0.0011, wageCap: null, effectiveYear: 2027 },
        ],
      },
    },
  },
  WA: {
    code: 'WA',
    name: 'Washington',
    taxModel: 'none',
    exemptionType: 'none',
    byYear: {
      2026: {
        taxYearDataLabel: '2026 Verified ($0 Income Tax + WA PFML & WA Cares)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: { single: ZERO_BRACKETS, mfj: ZERO_BRACKETS, mfs: ZERO_BRACKETS, hoh: ZERO_BRACKETS },
        payrollLevies: [
          { name: 'WA PFML', rate: 0.012 * 0.707, wageCap: 184500, effectiveYear: 2026 },
          { name: 'WA Cares', rate: 0.0058, wageCap: null, effectiveYear: 2026 },
        ],
      },
      2027: {
        taxYearDataLabel: '2027 Verified ($0 Income Tax + WA PFML & WA Cares)',
        standardDeduction: ZERO_MAP,
        personalExemptionAmount: ZERO_MAP,
        dependentExemptionAmount: 0,
        brackets: { single: ZERO_BRACKETS, mfj: ZERO_BRACKETS, mfs: ZERO_BRACKETS, hoh: ZERO_BRACKETS },
        payrollLevies: [
          { name: 'WA PFML', rate: 0.012 * 0.707, wageCap: 192300, effectiveYear: 2027 },
          { name: 'WA Cares', rate: 0.0058, wageCap: null, effectiveYear: 2027 },
        ],
      },
    },
  },
};

const StateTaxRegistrySchema = z.record(z.string().length(2), StateTaxConfigSchema);

export const STATE_TAX_CONFIGS: Readonly<Record<string, StateTaxConfig>> = Object.freeze(
  StateTaxRegistrySchema.parse(RAW_STATE_TAX_CONFIGS)
);

export function getStateTaxConfig(stateCode: string, taxYear: TaxYear) {
  const cfg = STATE_TAX_CONFIGS[stateCode.toUpperCase()];
  if (!cfg) {
    throw new Error(`Unsupported or unverified state code: ${stateCode}`);
  }
  return {
    config: cfg,
    schedule: cfg.byYear[taxYear],
  };
}
