import type { FilingStatus } from '@/data/federal-tax';
import {
  SOCIAL_SECURITY_2027,
  resolveIrmaaTier2027,
} from '@/data/social-security-2027';

export interface SocialSecurity2027Params {
  grossMonthly2026: number;
  partBPremium2026?: number;
  deductPartBFromCheck?: boolean;
  includePartDIrmaa?: boolean;
  filingStatus: FilingStatus;
  livedWithSpouseIn2025?: boolean;
  magi2025: number;
  enrolledInPartBIn2026?: boolean;
  statePaysPartB?: boolean;
}

export interface SocialSecurity2027Result {
  grossMonthly2027: number;
  colaDollarIncrease: number;
  partBBase2027: number;
  partBIrmaaSurcharge: number;
  partDIrmaaSurcharge: number;
  effectivePartB2027: number;
  holdHarmlessApplied: boolean;
  netMonthly2026: number;
  netMonthly2027: number;
  trueNetMonthlyGain: number;
  irmaaTierLabel: string;
}

/**
 * Computes 2027 Social Security 3.6% COLA, Medicare Part B / IRMAA surcharges,
 * Hold Harmless protection, and SSA-compliant $0.10 gross / $1.00 net rounding.
 */
export function calculateSocialSecurity2027(
  params: SocialSecurity2027Params
): SocialSecurity2027Result {
  const {
    grossMonthly2026,
    partBPremium2026 = SOCIAL_SECURITY_2027.medicarePartB.standardPremium2026,
    deductPartBFromCheck = true,
    includePartDIrmaa = false,
    filingStatus,
    livedWithSpouseIn2025 = true,
    magi2025,
    enrolledInPartBIn2026 = true,
    statePaysPartB = false,
  } = params;

  const safeGross2026 = Math.max(0, grossMonthly2026);
  const safePartB2026 = Math.max(0, partBPremium2026);

  // SSA truncates COLA gross benefit DOWN to the next lower $0.10
  const grossMonthly2027 =
    Math.floor(safeGross2026 * (1 + SOCIAL_SECURITY_2027.colaRate) * 10) / 10;
  const colaDollarIncrease = Math.max(
    0,
    Math.round((grossMonthly2027 - safeGross2026) * 100) / 100
  );

  const irmaaTier = resolveIrmaaTier2027(
    magi2025,
    filingStatus,
    livedWithSpouseIn2025
  );
  const partBBase2027 = SOCIAL_SECURITY_2027.medicarePartB.standardPremium2027;
  const partBIrmaaSurcharge = irmaaTier.partBIrmaaSurcharge;
  const partDIrmaaSurcharge = includePartDIrmaa ? irmaaTier.partDIrmaaSurcharge : 0;

  const isSubjectToIrmaa = partBIrmaaSurcharge > 0;
  const holdHarmlessCap = Math.round((safePartB2026 + colaDollarIncrease) * 100) / 100;

  const holdHarmlessApplied =
    enrolledInPartBIn2026 &&
    deductPartBFromCheck &&
    !isSubjectToIrmaa &&
    !statePaysPartB &&
    holdHarmlessCap < partBBase2027;

  const effectivePartB2027 = holdHarmlessApplied
    ? holdHarmlessCap
    : irmaaTier.totalMonthlyPartB;

  const partBDeducted2026 =
    deductPartBFromCheck && !statePaysPartB ? safePartB2026 : 0;
  const partBDeducted2027 =
    deductPartBFromCheck && !statePaysPartB ? effectivePartB2027 : 0;

  // SSA rounds final monthly cash benefit DOWN to the next lower whole dollar ($1.00)
  const netMonthly2026 = Math.floor(Math.max(0, safeGross2026 - partBDeducted2026));
  const netMonthly2027 = Math.floor(
    Math.max(0, grossMonthly2027 - partBDeducted2027 - partDIrmaaSurcharge)
  );

  return {
    grossMonthly2027,
    colaDollarIncrease,
    partBBase2027,
    partBIrmaaSurcharge,
    partDIrmaaSurcharge,
    effectivePartB2027,
    holdHarmlessApplied,
    netMonthly2026,
    netMonthly2027,
    trueNetMonthlyGain: netMonthly2027 - netMonthly2026,
    irmaaTierLabel: irmaaTier.label,
  };
}
