import type { FilingStatus } from '@/data/federal-tax';
import { OBBBA_RULES } from '@/data/obbba-rules';

export type OvertimePremiumInput =
  | { source: 'w2_box12_tt'; amount: number }
  | { source: 'total_1_5x_pay'; totalOvertimePay: number }
  | { source: 'total_2_0x_pay'; totalDoubleTimePay: number }
  | { source: 'hourly_breakdown'; regularHourlyRate: number; flsaOvertimeHours: number };

export interface OvertimeDeductionParams {
  qualifiedOvertimePremium: number;
  filingStatus: FilingStatus;
  magi: number;
  hasValidSsn?: boolean;
  isNonExemptW2?: boolean;
}

export interface TipsDeductionParams {
  qualifiedTips: number;
  filingStatus: FilingStatus;
  magi: number;
  isSelfEmployed?: boolean;
  netBusinessIncome?: number;
  hasValidSsn?: boolean;
  isSstb?: boolean;
}

export interface CarLoanInterestDeductionParams {
  totalQualifiedInterestPaid: number;
  businessInterestClaimed?: number;
  filingStatus: FilingStatus;
  magi: number;
  meetsVehicleAndLoanGates?: boolean;
}

/**
 * Isolates the FLSA Section 7 half-time (0.5x) overtime premium only.
 * 1.5x total OT pay -> 1/3; 2.0x double-time OT pay -> 1/4.
 */
export function extractQualifiedOvertimePremium(input: OvertimePremiumInput): number {
  switch (input.source) {
    case 'w2_box12_tt':
      return Math.max(0, input.amount);
    case 'total_1_5x_pay':
      return Math.max(0, input.totalOvertimePay) / 3;
    case 'total_2_0x_pay':
      return Math.max(0, input.totalDoubleTimePay) / 4;
    case 'hourly_breakdown':
      return (
        Math.max(0, input.regularHourlyRate) *
        0.5 *
        Math.max(0, input.flsaOvertimeHours)
      );
  }
}

/**
 * IRC § 225 / Schedule 1-A Part III: No Tax on Overtime.
 * MFS is ineligible ($0). Cap applied BEFORE phaseout; excess rounds DOWN (Math.floor).
 */
export function calculateOvertimeDeduction(params: OvertimeDeductionParams): number {
  const {
    qualifiedOvertimePremium,
    filingStatus,
    magi,
    hasValidSsn = true,
    isNonExemptW2 = true,
  } = params;

  const rules = OBBBA_RULES.overtime;
  if (filingStatus === 'mfs' || !hasValidSsn || !isNonExemptW2) {
    return 0;
  }

  const cap = rules.annualCap[filingStatus];
  const threshold = rules.phaseout.magiThreshold[filingStatus];

  const capped = Math.min(Math.max(0, qualifiedOvertimePremium), cap);
  const excess = Math.max(0, magi - threshold);
  const fullThousands = Math.floor(excess / rules.phaseout.incrementSize);
  const reduction = fullThousands * rules.phaseout.reductionPerIncrement;

  return Math.max(0, capped - reduction);
}

/**
 * IRC § 224 / Schedule 1-A Part II: No Tax on Tips.
 * MFS is ineligible ($0). $25,000 cap per return (including MFJ).
 * Self-employed tips are capped at net Schedule C business income.
 * Cap applied BEFORE phaseout; excess rounds DOWN (Math.floor).
 */
export function calculateTipsDeduction(params: TipsDeductionParams): number {
  const {
    qualifiedTips,
    filingStatus,
    magi,
    isSelfEmployed = false,
    netBusinessIncome = 0,
    hasValidSsn = true,
    isSstb = false,
  } = params;

  const rules = OBBBA_RULES.tips;
  if (filingStatus === 'mfs' || !hasValidSsn || isSstb) {
    return 0;
  }

  const safeTips = Math.max(0, qualifiedTips);
  const eligibleTips = isSelfEmployed
    ? Math.min(safeTips, Math.max(0, netBusinessIncome))
    : safeTips;

  const cap = rules.annualCap[filingStatus];
  const threshold = rules.phaseout.magiThreshold[filingStatus];

  const capped = Math.min(eligibleTips, cap);
  const excess = Math.max(0, magi - threshold);
  const fullThousands = Math.floor(excess / rules.phaseout.incrementSize);
  const reduction = fullThousands * rules.phaseout.reductionPerIncrement;

  return Math.max(0, capped - reduction);
}

/**
 * IRC § 163(h)(4) / Schedule 1-A Part IV: No Tax on Car Loan Interest.
 * MFS IS eligible ($100,000 threshold). Business-use interest subtracted first.
 * Cap ($10,000) applied BEFORE phaseout; excess rounds UP (Math.ceil).
 */
export function calculateCarLoanInterestDeduction(
  params: CarLoanInterestDeductionParams
): number {
  const {
    totalQualifiedInterestPaid,
    businessInterestClaimed = 0,
    filingStatus,
    magi,
    meetsVehicleAndLoanGates = true,
  } = params;

  if (!meetsVehicleAndLoanGates) {
    return 0;
  }

  const rules = OBBBA_RULES.carLoanInterest;
  const personalInterest = Math.max(
    0,
    totalQualifiedInterestPaid - Math.max(0, businessInterestClaimed)
  );

  const cap = rules.annualCap[filingStatus];
  const threshold = rules.phaseout.magiThreshold[filingStatus];

  const capped = Math.min(personalInterest, cap);
  const excess = Math.max(0, magi - threshold);
  const thousandChunks = Math.ceil(excess / rules.phaseout.incrementSize);
  const reduction = thousandChunks * rules.phaseout.reductionPerIncrement;

  return Math.max(0, capped - reduction);
}
