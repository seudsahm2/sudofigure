### 5 Verified Compliance Catches Built Into This Dataset

Before saving `src/data/overtime-roles.ts`, note five primary-source rules verified from the **May 2025 BLS OEWS release (May 2026)**, **IRS Final Tipped Occupation Regulations (April 2026)**, **IRS Fact Sheet FS-2026-13 (August 2026)**, and **DOL Fact Sheet #19** that prevent silent tax errors on your job pages:

1. **Residential Electricians & Plumbers ARE Tip-Eligible:** Commercial trade workers only qualify for overtime, but the IRS Final Treasury Tipped Occupation Code (TTOC) list explicitly includes **Home Electricians (`403`)** and **Home Plumbers (`404`)** under the *400s – Home Services* category.
2. **Interstate Truck Drivers Are Often Disqualified From Overtime:** Drivers of heavy trucks (`> 10,000 lbs` GVWR) in interstate commerce are generally exempt from FLSA Section 7 under the **Motor Carrier Act (`29 U.S.C. § 213(b)(1)`)**—meaning their overtime does **not** qualify under IRC § 225 unless they qualify under the **Small Vehicle Exception** (`≤ 10,000 lbs`) or work strictly intrastate.
3. **Police, Firefighters & Hospital 8/80 Nurses DO Qualify Under Special FLSA Section 7 Rules:** IRS FS-2026-13 confirms that overtime required under **FLSA Section 7(k)** (police: `171 hrs/28 days`; firefighters: `212 hrs/28 days`) and **FLSA Section 7(j)** (hospital "8-and-80" schedules) counts as qualified overtime because both subsections live inside `29 U.S.C. § 207`.
4. **No Double-Counting Tips in Calculator Prefills:** BLS median hourly wages for servers (`$16.94`), bartenders (`$16.51`), and hairstylists (`$17.21`) **already include employer-reported tips**. This file separates `blsMedianHourlyWage2025` (for SEO stat boxes) from `calculatorDefaults.baseHourlyWage` (cash base pay before tips) so your calculator never inflates gross income.
5. **Healthcare SSTB Bar & W-2 Box 14b Reporting:** Registered nurses and paramedics/EMTs are disqualified from the Tips deduction both because they are not on the TTOC list and because healthcare is an **IRC § 199A(d)(2) SSTB**. Starting with 2026 Form W-2s (filed in early 2027), employers report qualified overtime in **Box 12 Code TT**, qualified tips in **Box 12 Code TP**, and the TTOC in **Box 14b**.

---

### Drop-In File: `src/data/overtime-roles.ts`

```ts
import { z } from 'zod';

/**
 * Verified 20-Occupation Dataset for /overtime-tax-calculator/[role]/
 *
 * Primary Sources:
 * - Wages: U.S. Bureau of Labor Statistics (BLS) OEWS May 2025 National Estimates (released May 15, 2026).
 * - Overtime Rules: IRC § 225 (P.L. 119-21 § 70202), IRS Notice 2025-69, IRS FS-2026-13 (Aug 6, 2026),
 *   and U.S. DOL Wage & Hour Division Fact Sheets (#19, #54).
 * - Tipped Occupations: IRC § 224 (P.L. 119-21 § 70201) & IRS Final Regulations (Apr 2026) TTOC List.
 *
 * NOTE: BLS median hourly wages for tipped roles include employer-reported tips.
 * `calculatorDefaults.baseHourlyWage` intentionally reflects realistic base cash hourly pay
 * (excluding tips) so calculator prefills do not double-count tip income.
 */

export const OvertimeRoleSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(2),
  pluralTitle: z.string().min(2),
  category: z.enum([
    'Healthcare & Emergency',
    'Hospitality & Food Service',
    'Skilled Trades & Construction',
    'Logistics, Warehouse & Manufacturing',
    'Public Safety & Security',
    'Personal Services & Retail',
  ]),
  socCode: z.string(),
  socOfficialTitle: z.string(),

  /** Verified BLS OEWS May 2025 national median hourly wage (USD) */
  blsMedianHourlyWage2025: z.number().positive(),
  blsWageIncludesTips: z.boolean(),

  /** Realistic non-double-counted defaults for OvertimeTipsCalculator.tsx */
  calculatorDefaults: z.object({
    defaultMode: z.enum(['overtime', 'tips', 'combined']),
    baseHourlyWage: z.number().positive(),
    weeklyRegularHours: z.number().min(1).max(60),
    weeklyFlsaOvertimeHours: z.number().min(0).max(40),
    weeklyQualifiedTips: z.number().min(0),
    weeksPerYear: z.number().int().min(1).max(52),
  }),

  /** IRC § 225 (No Tax on Overtime) Compliance */
  flsaOvertimeEligibility: z.enum(['typically_eligible', 'conditional', 'often_exempt']),
  flsaRuleCitation: z.string(),
  flsaEligibilityNote: z.string(),
  flsaWarningBanner: z.string().nullable(),

  /** IRC § 224 (No Tax on Tips) & SSTB Compliance */
  tipsEligibility: z.enum(['primary_ttoc', 'conditional_ttoc', 'ineligible']),
  ttocCode: z.string().nullable(),
  ttocTitle: z.string().nullable(),
  selfEmployedTipsEligible: z.boolean(),
  sstbDisqualified: z.boolean(),
  tipsAndSstbNote: z.string(),

  /** Programmatic SEO Metadata (Year-Agnostic URLs, Current-Year Copy) */
  seoTitle: z.string(),
  metaDescription: z.string(),
  workedExampleBlurb: z.string(),
  faqs: z
    .array(
      z.object({
        question: z.string(),
        answer: z.string(),
      })
    )
    .min(2),
});

export type OvertimeRole = z.infer<typeof OvertimeRoleSchema>;

const RAW_OVERTIME_ROLES: OvertimeRole[] = [
  {
    slug: 'registered-nurse',
    title: 'Registered Nurse (RN)',
    pluralTitle: 'Registered Nurses',
    category: 'Healthcare & Emergency',
    socCode: '29-1141',
    socOfficialTitle: 'Registered Nurses',
    blsMedianHourlyWage2025: 46.9,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 47.0,
      weeklyRegularHours: 36,
      weeklyFlsaOvertimeHours: 8,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'conditional',
    flsaRuleCitation: '29 U.S.C. § 207(a) & § 207(j) (8-and-80 Hospital Rule); 29 CFR § 541.301',
    flsaEligibilityNote:
      'Hourly staff RNs paid on an hourly basis are non-exempt and qualify for IRC § 225. Hospital nurses on an agreed FLSA Section 7(j) "8-and-80" schedule also qualify on daily hours over 8 and biweekly hours over 80.',
    flsaWarningBanner:
      'Salaried RNs (such as nurse managers or salaried staff RNs meeting the Learned Professional exemption) are FLSA-exempt and do NOT qualify. Shift differentials count toward your FLSA regular rate, but voluntary hospital "bonus shift" stipends not required by FLSA Section 7 do not.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: true,
    tipsAndSstbNote:
      'Ineligible for No Tax on Tips. Healthcare is a Specified Service Trade or Business (SSTB) under IRC § 199A(d)(2) and Registered Nurses are not on the IRS Treasury Tipped Occupation List.',
    seoTitle: 'Registered Nurse (RN) Overtime Tax Deduction Calculator (2026/2027)',
    metaDescription:
      'Calculate your federal tax refund under the No Tax on Overtime rule for hourly RNs—including FLSA 40-hour and hospital 8-and-80 (Section 7j) schedules.',
    workedExampleBlurb:
      'At $47/hr, picking up one extra 8-hour FLSA overtime shift per week adds a $23.50/hr deductible half-time premium ($9,400/year over 50 weeks), staying well under the $12,500 single cap.',
    faqs: [
      {
        question: 'Do nurses on the hospital 8-and-80 schedule qualify for No Tax on Overtime?',
        answer:
          'Yes. Because the 8-and-80 rule is authorized under FLSA Section 7(j) (29 U.S.C. § 207(j)), the 0.5x overtime premium paid for hours over 8 in a day or 80 in a 14-day period counts as qualified overtime under IRC § 225.',
      },
      {
        question: 'Does California daily overtime for nurses count if I work 36 hours a week?',
        answer:
          'Only if your hospital operates under an official federal FLSA 8-and-80 agreement. State-mandated daily overtime alone (without federal Section 7(a) or 7(j) triggers) does not qualify for the federal deduction.',
      },
    ],
  },
  {
    slug: 'warehouse-worker',
    title: 'Warehouse Worker',
    pluralTitle: 'Warehouse Workers',
    category: 'Logistics, Warehouse & Manufacturing',
    socCode: '53-7062',
    socOfficialTitle: 'Laborers and Freight, Stock, and Material Movers, Hand',
    blsMedianHourlyWage2025: 18.38,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 20.5,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 10,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly warehouse associates, pickers, packers, and forklift operators are standard FLSA non-exempt employees eligible for the IRC § 225 overtime premium deduction on hours worked over 40 per workweek.',
    flsaWarningBanner:
      'Peak-season shift incentives or holiday double-time only qualify up to the FLSA-required 0.5x half-time premium on hours exceeding 40 in a workweek. Loaders who exercise discretion over safe interstate truck loading for a motor carrier may be subject to the Motor Carrier Act exemption.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Not an SSTB, but standard warehouse operations are not on the IRS Treasury Tipped Occupation List (TTOC).',
    seoTitle: 'Warehouse Worker Overtime Tax Calculator (2026/2027 No Tax on Overtime)',
    metaDescription:
      'Estimate how much federal income tax warehouse associates, pickers, and fulfillment workers save on mandatory and peak-season overtime under IRC § 225.',
    workedExampleBlurb:
      'A fulfillment worker earning $20.50/hr with 10 weekly FLSA overtime hours generates $10.25/hr in qualified half-time premium—about $5,125/year in deductible overtime.',
    faqs: [
      {
        question: 'Does mandatory extra time (MET) during peak season qualify?',
        answer:
          'Yes. Any hours worked over 40 in a single FLSA workweek qualify for the 0.5x overtime premium deduction, up to $12,500 single or $25,000 married filing jointly.',
      },
      {
        question: 'Are FICA Social Security and Medicare taxes removed from warehouse overtime?',
        answer:
          'No. The deduction reduces federal income tax only. You still pay 7.65% FICA taxes and any applicable state income tax on your full overtime pay.',
      },
    ],
  },
  {
    slug: 'restaurant-server',
    title: 'Restaurant Server',
    pluralTitle: 'Restaurant Servers',
    category: 'Hospitality & Food Service',
    socCode: '35-3031',
    socOfficialTitle: 'Waiters and Waitresses',
    blsMedianHourlyWage2025: 16.94,
    blsWageIncludesTips: true,
    calculatorDefaults: {
      defaultMode: 'tips',
      baseHourlyWage: 6.5,
      weeklyRegularHours: 35,
      weeklyFlsaOvertimeHours: 0,
      weeklyQualifiedTips: 550,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a) & § 203(m)(2)(A)',
    flsaEligibilityNote:
      'Hourly servers are FLSA non-exempt. When a tipped server works over 40 hours, FLSA overtime is calculated on the full applicable minimum wage (before tip credit), and the 0.5x premium qualifies under IRC § 225.',
    flsaWarningBanner: null,
    tipsEligibility: 'primary_ttoc',
    ttocCode: '102',
    ttocTitle: 'Wait Staff',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Primary eligible occupation under IRS Final Regulations (TTOC 102 – Wait Staff). Voluntary cash, credit/debit card, and tip-pool payouts qualify up to $25,000/return (W-2 Box 12 Code TP). Mandatory automatic gratuities (e.g., 18% large-party service charges) are disqualified.',
    seoTitle: 'Restaurant Server No Tax on Tips Calculator (2026/2027 TTOC 102)',
    metaDescription:
      'Calculate your federal tax savings under the $25,000 No Tax on Tips deduction for restaurant servers and waitstaff—including voluntary tips vs. auto-gratuity rules.',
    workedExampleBlurb:
      'A server earning $6.50/hr base pay plus $550/week in voluntary card and cash tips ($27,500/year) hits the full $25,000 per-return IRC § 224 tip deduction cap.',
    faqs: [
      {
        question: 'Do automatic 18% large-party gratuities count as tax-free tips?',
        answer:
          'No. IRS Final Regulations specify that qualified tips must be voluntary and determined by the customer without consequence of nonpayment. Mandatory service charges distributed to servers are regular wages.',
      },
      {
        question: 'Does the $25,000 tip cap double to $50,000 if my spouse is also a server?',
        answer:
          'No. Unlike the overtime cap (which doubles to $25,000 for Married Filing Jointly), the IRC § 224 tip deduction is strictly capped at $25,000 per tax return regardless of filing status.',
      },
    ],
  },
  {
    slug: 'bartender',
    title: 'Bartender',
    pluralTitle: 'Bartenders',
    category: 'Hospitality & Food Service',
    socCode: '35-3011',
    socOfficialTitle: 'Bartenders',
    blsMedianHourlyWage2025: 16.51,
    blsWageIncludesTips: true,
    calculatorDefaults: {
      defaultMode: 'combined',
      baseHourlyWage: 8.0,
      weeklyRegularHours: 36,
      weeklyFlsaOvertimeHours: 4,
      weeklyQualifiedTips: 650,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly W-2 bartenders qualify for both the IRC § 225 overtime premium deduction (hours over 40/week) and the IRC § 224 tip deduction on the same Schedule 1-A return.',
    flsaWarningBanner: null,
    tipsEligibility: 'primary_ttoc',
    ttocCode: '101',
    ttocTitle: 'Bartenders',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Primary eligible occupation (TTOC 101 – Bartenders, including mixologists and taproom attendants). Independent event bartenders (1099) may claim voluntary tips up to their Schedule C net business income.',
    seoTitle: 'Bartender No Tax on Tips & Overtime Calculator (2026/2027 TTOC 101)',
    metaDescription:
      'Estimate federal tax savings for W-2 and event bartenders under TTOC 101—combining the $25,000 tip deduction and FLSA overtime premium deduction.',
    workedExampleBlurb:
      'A bartender earning $650/week in voluntary tips over 50 weeks ($32,500) claims the full $25,000 tip cap plus any separate FLSA overtime half-time premium earned on busy event weeks.',
    faqs: [
      {
        question: 'Can a bartender claim both No Tax on Tips and No Tax on Overtime?',
        answer:
          'Yes. Qualified tips (Schedule 1-A Part II, up to $25,000) and qualified FLSA overtime premiums (Part III, up to $12,500 single / $25,000 joint) are separate deductions that stack on the same return.',
      },
      {
        question: 'Do tip-outs received from servers count as qualified tips?',
        answer:
          'Yes. Voluntary customer tips redistributed through a valid tip pool or tip-out arrangement remain qualified tips when properly reported.',
      },
    ],
  },
  {
    slug: 'police-officer',
    title: 'Police Officer',
    pluralTitle: 'Police Officers',
    category: 'Public Safety & Security',
    socCode: '33-3051',
    socOfficialTitle: "Police and Sheriff's Patrol Officers",
    blsMedianHourlyWage2025: 36.66,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 37.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 8,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'conditional',
    flsaRuleCitation: '29 U.S.C. § 207(k) (Law Enforcement Work Period) & § 207(o)',
    flsaEligibilityNote:
      'Law enforcement overtime required under FLSA Section 7(k) (e.g., exceeding 171 hours in a 28-day work period, or proportional 7-to-28-day ratio) qualifies for the IRC § 225 deduction.',
    flsaWarningBanner:
      'Union/CBA overtime paid BEFORE crossing your department’s FLSA 7(k) statutory threshold (for example, court-time minimums or overtime paid after 40 hours when your agency uses a 171-hour/28-day 7(k) period) does NOT qualify under IRC § 225. Check W-2 Box 12 Code TT.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote: 'Not a tipped occupation; law enforcement officers cannot accept tips.',
    seoTitle: 'Police Officer Overtime Tax Deduction Calculator (FLSA 7k Rules 2026/2027)',
    metaDescription:
      'Calculate federal tax savings on qualified police overtime under IRC § 225—explaining the FLSA Section 7(k) 171-hour threshold, CBA overtime traps, and MAGI phaseout.',
    workedExampleBlurb:
      'At $37/hr, 8 weekly hours of FLSA-required overtime generate $18.50/hr in qualified premium ($7,400/year), saving $1,628 in the 22% federal bracket.',
    faqs: [
      {
        question: 'Does police overtime under the FLSA 7(k) 28-day cycle qualify?',
        answer:
          'Yes. IRS FS-2026-13 confirms that overtime premiums required by FLSA Section 7(k) qualify, but only for hours that actually exceed the statutory 7(k) threshold (such as 171 hours in 28 days).',
      },
      {
        question: 'Does off-duty private security detail count toward the police overtime deduction?',
        answer:
          'Under FLSA Section 7(p)(1), special detail work for a separate private employer is excluded from the public agency’s overtime hours, so it only generates FLSA overtime if you exceed 40 hours in a week for that specific private employer.',
      },
    ],
  },
  {
    slug: 'firefighter',
    title: 'Firefighter',
    pluralTitle: 'Firefighters',
    category: 'Public Safety & Security',
    socCode: '33-2011',
    socOfficialTitle: 'Firefighters',
    blsMedianHourlyWage2025: 28.67,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 29.0,
      weeklyRegularHours: 53,
      weeklyFlsaOvertimeHours: 10,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'conditional',
    flsaRuleCitation: '29 U.S.C. § 207(k) (Fire Protection 212-Hour / 28-Day Rule)',
    flsaEligibilityNote:
      'Public-sector firefighters qualify for IRC § 225 on the 0.5x FLSA overtime premium earned above their department’s Section 7(k) statutory threshold (212 hours in a 28-day cycle, or 53 hours/week equivalent).',
    flsaWarningBanner:
      'Scheduled 24/48 shifts only trigger FLSA 7(k) overtime once hours exceed the 212-hour/28-day statutory ceiling (prorated for 14- or 27-day cycles). Contractual overtime paid below the 7(k) statutory threshold does NOT qualify for W-2 Box 12 Code TT.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote: 'Not a tipped occupation under IRS TTOC regulations.',
    seoTitle: 'Firefighter Overtime Tax Deduction Calculator (FLSA 7k 2026/2027)',
    metaDescription:
      'Estimate federal tax savings on qualified firefighter overtime under IRC § 225—covering FLSA Section 7(k) 212-hour/28-day cycles and the $12,500/$25,000 deduction caps.',
    workedExampleBlurb:
      'At $29/hr, 10 weekly hours above the FLSA 7(k) threshold yield $14.50/hr in qualified premium—about $7,250/year in deductible federal taxable income.',
    faqs: [
      {
        question: 'Why is my W-2 Box 12 Code TT lower than the overtime shown on my fire department paystub?',
        answer:
          'Many fire union contracts pay 1.5x overtime earlier than federal law requires (e.g., for shift holdovers or unscheduled callback before hitting 212 hours in 28 days). Only the 0.5x premium strictly required by FLSA Section 7(k) belongs in Code TT.',
      },
      {
        question: 'Does paid sick leave or vacation count toward the 212-hour FLSA threshold?',
        answer:
          'Under federal FLSA rules, only hours actually worked count toward the overtime threshold—even if your union contract counts PTO toward contractual overtime.',
      },
    ],
  },
  {
    slug: 'electrician',
    title: 'Electrician',
    pluralTitle: 'Electricians',
    category: 'Skilled Trades & Construction',
    socCode: '47-2111',
    socOfficialTitle: 'Electricians',
    blsMedianHourlyWage2025: 34.37,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 34.5,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 10,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'W-2 journeyman and apprentice electricians are blue-collar non-exempt employees under FLSA regardless of pay level (29 CFR § 541.3(a)), qualifying for IRC § 225 on hours over 40/week.',
    flsaWarningBanner:
      'Union IBEW double-time (2.0x) on Sundays or holidays only qualifies for the federal 0.5x half-time portion (one-fourth of double-time pay) on hours over 40/week. Independent 1099 electrical contractors cannot claim the overtime deduction.',
    tipsEligibility: 'conditional_ttoc',
    ttocCode: '403',
    ttocTitle: 'Home Electricians',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Conditional tip eligibility: Residential electricians are explicitly included under IRS TTOC 403 (Home Electricians, 400s – Home Services). Voluntary homeowner tips qualify under IRC § 224; commercial/industrial electricians do not fall under TTOC 403.',
    seoTitle: 'Electrician Overtime Tax Calculator (2026/2027 + Home Tip Rules)',
    metaDescription:
      'Calculate federal tax savings on electrician overtime (including 1.5x vs. 2.0x union double-time) plus residential TTOC 403 tip eligibility.',
    workedExampleBlurb:
      'At $34.50/hr, working 10 hours of FLSA overtime per week generates $17.25/hr in qualified premium ($8,625/year over 50 weeks).',
    faqs: [
      {
        question: 'If I earn union double-time (2.0x) on overtime hours, how much is tax-deductible?',
        answer:
          'Only the FLSA-required 0.5x half-time premium qualifies—equal to one-quarter (25%) of your total 2.0x double-time pay for hours worked over 40 in that workweek.',
      },
      {
        question: 'Can residential service electricians deduct voluntary tips from homeowners?',
        answer:
          'Yes. IRS Final Regulations list "Home Electricians" as TTOC 403, allowing voluntary tips on residential service calls to qualify under IRC § 224.',
      },
    ],
  },
  {
    slug: 'truck-driver',
    title: 'Truck Driver (CDL / Local)',
    pluralTitle: 'Truck Drivers',
    category: 'Logistics, Warehouse & Manufacturing',
    socCode: '53-3032',
    socOfficialTitle: 'Heavy and Tractor-Trailer Truck Drivers',
    blsMedianHourlyWage2025: 28.19,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 28.25,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 12,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'often_exempt',
    flsaRuleCitation: '29 U.S.C. § 213(b)(1) (Motor Carrier Act Exemption) & Small Vehicle Exception',
    flsaEligibilityNote:
      'Local intrastate W-2 drivers (hauling freight not part of continuous interstate commerce) and drivers operating vehicles 10,000 lbs or less in a workweek (Small Vehicle Exception) are FLSA non-exempt and qualify for IRC § 225.',
    flsaWarningBanner:
      'CRITICAL EXEMPTION: Most interstate CDL heavy truck drivers (>10,000 lbs GVWR) working for a motor carrier are FLSA-EXEMPT under 29 U.S.C. § 213(b)(1) and DO NOT qualify for No Tax on Overtime—even if their carrier voluntarily pays 1.5x overtime. Owner-operators (1099) are also ineligible.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Heavy freight haulers (SOC 53-3032) are not on the TTOC list (note: TTOC 809 covers Home Movers and TTOC 804 covers local Goods Delivery People, not long-haul freight).',
    seoTitle: 'Truck Driver Overtime Tax Calculator (Motor Carrier 13(b)(1) Rules 2026/2027)',
    metaDescription:
      'Check if you qualify for No Tax on Overtime as a CDL or local truck driver—covering the FLSA Motor Carrier Act exemption, Small Vehicle Exception, and hourly/mileage math.',
    workedExampleBlurb:
      'For an eligible non-exempt local driver at $28.25/hr working 12 FLSA overtime hours/week, the $14.125/hr premium equals $8,475/year in qualified overtime.',
    faqs: [
      {
        question: 'Why do most OTR interstate truck drivers not qualify for No Tax on Overtime?',
        answer:
          'IRC § 225 applies strictly to overtime legally required by FLSA Section 7. Because 29 U.S.C. § 213(b)(1) exempts interstate motor carrier drivers of vehicles over 10,000 lbs from FLSA overtime, voluntary carrier overtime pay does not qualify.',
      },
      {
        question: 'What if I drive a heavy truck some days and a 10,000 lb or lighter box truck other days?',
        answer:
          'Under DOL Fact Sheet #19 (Small Vehicle Exception), if you work in whole or in part on a non-hazmat vehicle weighing 10,000 lbs or less during a workweek, the Motor Carrier exemption does not apply for that entire workweek.',
      },
    ],
  },
  {
    slug: 'construction-worker',
    title: 'Construction Worker',
    pluralTitle: 'Construction Workers',
    category: 'Skilled Trades & Construction',
    socCode: '47-2061',
    socOfficialTitle: 'Construction Laborers',
    blsMedianHourlyWage2025: 22.65,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 23.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 10,
      weeklyQualifiedTips: 0,
      weeksPerYear: 48,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly W-2 construction laborers, carpenters, ironworkers, and equipment operators are blue-collar non-exempt workers under FLSA and qualify for IRC § 225 on hours worked over 40 per workweek.',
    flsaWarningBanner:
      'Independent subcontractors paid on Form 1099-NEC do NOT qualify for No Tax on Overtime. On prevailing-wage/Davis-Bacon jobs, only the 0.5x FLSA overtime premium on base cash wages qualifies—not fringe benefit cash-in-lieu payments.',
    tipsEligibility: 'conditional_ttoc',
    ttocCode: '401',
    ttocTitle: 'Home Maintenance and Repair Workers',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Commercial construction is not tipped, but residential painters, roofers, flooring installers, and handymen fall under IRS TTOC 401 (Home Maintenance and Repair Workers) for voluntary homeowner tips.',
    seoTitle: 'Construction Worker Overtime Tax Deduction Calculator (2026/2027)',
    metaDescription:
      'Estimate federal tax savings on construction overtime pay under IRC § 225—covering W-2 vs. 1099 eligibility, 50-hour seasonal weeks, and prevailing-wage rules.',
    workedExampleBlurb:
      'A W-2 construction laborer earning $23/hr with 10 weekly FLSA overtime hours across 48 active weeks generates $5,520 in qualified overtime deductions.',
    faqs: [
      {
        question: 'Do 1099 construction subcontractors qualify for the overtime tax deduction?',
        answer:
          'No. FLSA Section 7 applies only to W-2 employees, so self-employed 1099 subcontractors cannot claim IRC § 225.',
      },
      {
        question: 'Does prevailing wage fringe cash count toward my overtime premium?',
        answer:
          'Under FLSA/Davis-Bacon rules, bona fide fringe benefits (or cash paid in lieu of fringes) are excluded from the regular rate used to compute the 0.5x overtime premium.',
      },
    ],
  },
  {
    slug: 'delivery-driver',
    title: 'Delivery Driver',
    pluralTitle: 'Delivery Drivers',
    category: 'Logistics, Warehouse & Manufacturing',
    socCode: '53-3033',
    socOfficialTitle: 'Delivery Truck Drivers and Driver/Sales Workers (Light Truck)',
    blsMedianHourlyWage2025: 21.13,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'combined',
      baseHourlyWage: 19.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 6,
      weeklyQualifiedTips: 200,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'conditional',
    flsaRuleCitation: '29 U.S.C. § 207(a) & Small Vehicle Exception (≤10,000 lbs)',
    flsaEligibilityNote:
      'W-2 local package, pizza, and grocery drivers operating vehicles 10,000 lbs or less are generally non-exempt and qualify for IRC § 225 overtime.',
    flsaWarningBanner:
      '1099 gig delivery drivers (DoorDash, Uber Eats, Instacart, Amazon Flex) are independent contractors: you CANNOT claim No Tax on Overtime, but you CAN claim No Tax on Tips (TTOC 804) capped at your Schedule C net business profit.',
    tipsEligibility: 'primary_ttoc',
    ttocCode: '804',
    ttocTitle: 'Goods Delivery People',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Explicitly covered under IRS Final Regulations TTOC 804 (Goods Delivery People)—listing pizza, grocery, floral, package, appliance, furniture, and app/platform-based delivery drivers. Self-employed 1099 drivers are capped at net Schedule C profit.',
    seoTitle: 'Delivery Driver No Tax on Tips & Overtime Calculator (2026/2027 TTOC 804)',
    metaDescription:
      'Calculate federal tax savings for W-2 package/food delivery drivers and 1099 gig drivers (DoorDash, Instacart, Uber Eats) under IRS TTOC 804.',
    workedExampleBlurb:
      'A W-2 local delivery driver at $19/hr with 6 weekly overtime hours ($2,850/yr OT premium) plus $200/week in voluntary tips ($10,000/yr) deducts $12,850 combined.',
    faqs: [
      {
        question: 'Do DoorDash, Uber Eats, and Instacart tips qualify for No Tax on Tips?',
        answer:
          'Yes. IRS TTOC 804 explicitly includes app/platform-based delivery workers. Because gig drivers are self-employed, your tip deduction cannot exceed your net Schedule C business income (after mileage/expenses) from delivery work.',
      },
      {
        question: 'Do W-2 UPS or FedEx Ground drivers qualify for overtime deductions?',
        answer:
          'It depends on vehicle weight and interstate commerce rules (DOL Fact Sheet #19). Drivers operating step vans over 10,000 lbs carrying interstate packages may be exempt under the Motor Carrier Act unless working a small-vehicle week.',
      },
    ],
  },
  {
    slug: 'hairstylist',
    title: 'Hairstylist / Cosmetologist',
    pluralTitle: 'Hairstylists & Barbers',
    category: 'Personal Services & Retail',
    socCode: '39-5012',
    socOfficialTitle: 'Hairdressers, Hairstylists, and Cosmetologists',
    blsMedianHourlyWage2025: 17.21,
    blsWageIncludesTips: true,
    calculatorDefaults: {
      defaultMode: 'tips',
      baseHourlyWage: 15.0,
      weeklyRegularHours: 36,
      weeklyFlsaOvertimeHours: 0,
      weeklyQualifiedTips: 300,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'conditional',
    flsaRuleCitation: '29 U.S.C. § 207(a) & § 207(i) (Retail/Service Commission Exemption)',
    flsaEligibilityNote:
      'W-2 hourly salon stylists qualify for IRC § 225 overtime when working over 40 hours/week, unless exempt under the FLSA Section 7(i) retail commission exemption.',
    flsaWarningBanner:
      'Roughly 48% of hairstylists are self-employed booth renters (1099): booth renters CANNOT claim the overtime deduction, but CAN deduct up to $25,000 of qualified customer tips (limited to net Schedule C business profit).',
    tipsEligibility: 'primary_ttoc',
    ttocCode: '603',
    ttocTitle: 'Barbers, Hairdressers, Hairstylists, and Cosmetologists',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Primary eligible occupation under IRS TTOC 603 (600s – Personal Appearance and Wellness). Beauty/salon services are NOT an SSTB, so both W-2 salon employees and self-employed booth renters qualify.',
    seoTitle: 'Hairstylist & Barber No Tax on Tips Calculator (2026/2027 TTOC 603)',
    metaDescription:
      'Calculate federal tax savings for W-2 salon stylists and self-employed booth renters under IRS TTOC 603—covering the $25,000 tip cap and Schedule C net income limit.',
    workedExampleBlurb:
      'A hairstylist earning $300/week in voluntary client tips ($15,000/year) deducts the entire $15,000 from federal taxable income—provided net business income covers it if self-employed.',
    faqs: [
      {
        question: 'Can self-employed booth-renting hairstylists claim No Tax on Tips?',
        answer:
          'Yes. Self-employed stylists under TTOC 603 can deduct up to $25,000 in voluntary client tips, but the deduction cannot exceed your net Schedule C business profit before the tip deduction.',
      },
      {
        question: 'Do self-employed stylists still pay 15.3% self-employment tax on tips?',
        answer:
          'Yes. IRC § 224 eliminates federal income tax on qualified tips only; tips remain fully subject to 15.3% Self-Employment (SE) tax.',
      },
    ],
  },
  {
    slug: 'hotel-housekeeper',
    title: 'Hotel Housekeeper',
    pluralTitle: 'Hotel Housekeepers',
    category: 'Hospitality & Food Service',
    socCode: '37-2012',
    socOfficialTitle: 'Maids and Housekeeping Cleaners',
    blsMedianHourlyWage2025: 17.07,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'combined',
      baseHourlyWage: 17.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 4,
      weeklyQualifiedTips: 75,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly W-2 hotel and resort housekeepers are FLSA non-exempt employees eligible for IRC § 225 overtime premiums on hours over 40 per workweek.',
    flsaWarningBanner: null,
    tipsEligibility: 'primary_ttoc',
    ttocCode: '304',
    ttocTitle: 'Maids and Housekeeping Cleaners',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Primary eligible occupation under IRS TTOC 304 (300s – Hospitality and Guest Services) for hotels/resorts, and TTOC 407 (Home Cleaning Service Workers) for private residential cleaners. Voluntary cash and QR-code room tips qualify.',
    seoTitle: 'Hotel Housekeeper Tips & Overtime Tax Calculator (2026/2027 TTOC 304)',
    metaDescription:
      'Calculate federal tax savings for hotel housekeepers and maids under IRS TTOC 304—combining voluntary room tips and FLSA overtime deductions.',
    workedExampleBlurb:
      'A hotel housekeeper at $17/hr working 4 overtime hours/week ($1,700/yr OT premium) and earning $75/week in room tips ($3,750/yr) deducts $5,450 total.',
    faqs: [
      {
        question: 'Do digital QR-code hotel housekeeping tips qualify for No Tax on Tips?',
        answer:
          'Yes. Voluntary tips paid via credit card, debit card, or digital tipping apps count as "cash tips" under IRC § 224 as long as they are reported as income.',
      },
      {
        question: 'What if I clean private homes instead of hotels?',
        answer:
          'Private residential cleaners also qualify under a separate code—TTOC 407 (Home Cleaning Service Workers)—subject to the net business income limit if self-employed.',
      },
    ],
  },
  {
    slug: 'barista',
    title: 'Barista / Counter Server',
    pluralTitle: 'Baristas',
    category: 'Hospitality & Food Service',
    socCode: '35-3023',
    socOfficialTitle: 'Fast Food and Counter Workers',
    blsMedianHourlyWage2025: 15.0,
    blsWageIncludesTips: true,
    calculatorDefaults: {
      defaultMode: 'tips',
      baseHourlyWage: 15.0,
      weeklyRegularHours: 35,
      weeklyFlsaOvertimeHours: 0,
      weeklyQualifiedTips: 120,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly W-2 baristas and coffee shop shift leads are FLSA non-exempt and qualify for IRC § 225 overtime on hours over 40/week.',
    flsaWarningBanner: null,
    tipsEligibility: 'primary_ttoc',
    ttocCode: '107',
    ttocTitle: 'Fast Food and Counter Workers',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Explicitly listed as an illustrative example ("Barista") under IRS TTOC 107 (Fast Food and Counter Workers). Voluntary tip-jar splits and touchscreen card tips qualify under IRC § 224.',
    seoTitle: 'Barista No Tax on Tips & Overtime Calculator (2026/2027 TTOC 107)',
    metaDescription:
      'Estimate federal tax savings for coffee shop baristas under IRS TTOC 107—covering credit card touchscreen tips, tip pools, and overtime pay.',
    workedExampleBlurb:
      'A barista making $15/hr plus $120/week in pooled digital and cash tips ($6,000/year) deducts the full $6,000 in tips on Schedule 1-A, saving ~$720 in the 12% federal bracket.',
    faqs: [
      {
        question: 'Do iPad / credit card touchscreen tips at a coffee shop qualify?',
        answer:
          'Yes. Credit card and electronic point-of-sale tips distributed to baristas through a tip pool are qualified cash tips under IRC § 224 (TTOC 107).',
      },
      {
        question: 'Do I still owe payroll taxes on my barista tips?',
        answer:
          'Yes. Your employer still withholds 7.65% FICA (Social Security and Medicare) taxes and applicable state taxes on reported tips.',
      },
    ],
  },
  {
    slug: 'factory-worker',
    title: 'Factory / Manufacturing Worker',
    pluralTitle: 'Factory Workers',
    category: 'Logistics, Warehouse & Manufacturing',
    socCode: '51-2090',
    socOfficialTitle: 'Assemblers and Fabricators',
    blsMedianHourlyWage2025: 21.85,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 22.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 10,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly assembly-line and plant production workers are classic FLSA non-exempt employees qualifying for IRC § 225 on all hours worked over 40 in a workweek.',
    flsaWarningBanner:
      'Non-discretionary production/attendance bonuses and night-shift differentials increase your FLSA regular rate (boosting your qualified 0.5x overtime premium), whereas standalone Saturday/Sunday double-time on a sub-40-hour week does not qualify.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote: 'Not a tipped occupation under IRS TTOC regulations.',
    seoTitle: 'Factory & Manufacturing Overtime Tax Calculator (2026/2027)',
    metaDescription:
      'Calculate federal tax savings on factory, assembly-line, and plant overtime pay under IRC § 225—including shift differentials and 50-hour production schedules.',
    workedExampleBlurb:
      'At $22/hr, working 10 hours of weekly FLSA overtime adds $11/hr in qualified half-time premium ($5,500/year over 50 weeks).',
    faqs: [
      {
        question: 'Does a night-shift differential increase my overtime tax deduction?',
        answer:
          'Yes. Under the FLSA, shift differentials are included in your regular rate of pay, so your 0.5x overtime premium—and your IRC § 225 deduction—is calculated on your base wage plus shift differential.',
      },
      {
        question: 'What if my factory pays 1.5x on Saturdays even if I took a sick day on Tuesday?',
        answer:
          'If you took an unpaid or paid day off and did not actually work more than 40 hours that week, contractual Saturday overtime is not required by FLSA Section 7 and does not qualify for the federal deduction.',
      },
    ],
  },
  {
    slug: 'paramedic-emt',
    title: 'Paramedic / EMT',
    pluralTitle: 'Paramedics & EMTs',
    category: 'Healthcare & Emergency',
    socCode: '29-2043',
    socOfficialTitle: 'Paramedics (SOC 29-2043; EMTs SOC 29-2042: $21.38/hr)',
    blsMedianHourlyWage2025: 29.13,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 26.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 14,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a) (Private/Hospital EMS) or § 207(k) (Fire-Based EMS)',
    flsaEligibilityNote:
      'Paramedics and EMTs are explicitly non-exempt first responders under 29 CFR § 541.3(b). Private and hospital-based EMS qualify after 40 hours/week; fire-department dual-trained firefighter/paramedics follow FLSA Section 7(k).',
    flsaWarningBanner:
      'Check whether your employer uses a standard 40-hour FLSA workweek (most private/third-service EMS) or a fire-protection Section 7(k) 212-hour/28-day cycle, as your qualified overtime threshold depends on which applies.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: true,
    tipsAndSstbNote:
      'Ineligible for No Tax on Tips. Healthcare/EMS is an IRC § 199A(d)(2) SSTB and is not on the IRS TTOC list.',
    seoTitle: 'Paramedic & EMT Overtime Tax Deduction Calculator (2026/2027)',
    metaDescription:
      'Calculate federal tax savings on paramedic and EMT overtime under IRC § 225—covering 24-hour shifts, private EMS 40-hour rules, and fire-based 7(k) schedules.',
    workedExampleBlurb:
      'A paramedic/EMT at $26/hr averaging 14 weekly FLSA overtime hours generates $13/hr in qualified premium ($9,100/year over 50 weeks).',
    faqs: [
      {
        question: 'Are paramedics exempt professionals under the FLSA like doctors?',
        answer:
          'No. Federal regulation 29 CFR § 541.3(b) explicitly classifies paramedics and EMTs as non-exempt first responders eligible for FLSA overtime—and therefore eligible for IRC § 225.',
      },
      {
        question: 'Does unpaid sleep time on a 24-hour shift count toward overtime hours?',
        answer:
          'Bona fide excluded sleep time (if agreed and uninterrupted) does not count as hours worked, whereas any sleep period interrupted by emergency calls must be counted toward your FLSA overtime hours.',
      },
    ],
  },
  {
    slug: 'retail-supervisor',
    title: 'Retail Supervisor / Shift Lead',
    pluralTitle: 'Retail Supervisors',
    category: 'Personal Services & Retail',
    socCode: '41-1011',
    socOfficialTitle: 'First-Line Supervisors of Retail Sales Workers',
    blsMedianHourlyWage2025: 23.33,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 23.5,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 6,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'conditional',
    flsaRuleCitation: '29 U.S.C. § 207(a) & 29 CFR § 541.100 (Executive Exemption)',
    flsaEligibilityNote:
      'Hourly assistant managers, keyholders, and department leads are FLSA non-exempt and qualify for IRC § 225 on hours worked over 40/week.',
    flsaWarningBanner:
      'Salaried store managers who direct 2+ full-time employees and meet the FLSA Executive Exemption duties and salary tests are exempt and DO NOT qualify for the overtime tax deduction.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'General retail supervision is not on the IRS TTOC list (note: managers/supervisors are also barred by FLSA from keeping employee tip-pool funds).',
    seoTitle: 'Retail Supervisor & Shift Lead Overtime Tax Calculator (2026/2027)',
    metaDescription:
      'Estimate federal tax savings for hourly retail supervisors, keyholders, and assistant managers under IRC § 225—plus salaried Executive Exemption rules.',
    workedExampleBlurb:
      'An hourly shift lead earning $23.50/hr with 6 weekly overtime hours earns $11.75/hr in qualified premium ($3,525/year over 50 weeks).',
    faqs: [
      {
        question: 'Does holiday retail overtime in November and December qualify?',
        answer:
          'Yes. Any hours an hourly retail supervisor works over 40 in a workweek during Q4 holiday rushes qualify for the 0.5x FLSA overtime premium deduction.',
      },
      {
        question: 'I am a salaried assistant store manager who gets occasional extra-shift bonuses—do I qualify?',
        answer:
          'If your employer classifies you as FLSA-exempt (Executive Exemption), extra shift pay is not FLSA-required overtime and does not qualify for IRC § 225.',
      },
    ],
  },
  {
    slug: 'mechanic',
    title: 'Automotive Mechanic / Technician',
    pluralTitle: 'Automotive Mechanics',
    category: 'Skilled Trades & Construction',
    socCode: '49-3023',
    socOfficialTitle: 'Automotive Service Technicians and Mechanics',
    blsMedianHourlyWage2025: 24.34,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 25.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 8,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'conditional',
    flsaRuleCitation: '29 U.S.C. § 207(a), § 213(b)(10)(A) (Dealership) & § 213(b)(1) (Carrier)',
    flsaEligibilityNote:
      'Hourly mechanics at independent repair shops, tire/lube chains, and municipal fleets are generally FLSA non-exempt and qualify for IRC § 225 on hours over 40/week.',
    flsaWarningBanner:
      'DEALERSHIP & CARRIER TRAP: Mechanics employed by auto dealerships who are paid primarily on flat-rate/commission are frequently exempt from FLSA overtime under 29 U.S.C. § 213(b)(10)(A)—and mechanics employed directly by interstate trucking carriers may be exempt under § 213(b)(1). Exempt mechanics do NOT qualify for IRC § 225.',
    tipsEligibility: 'conditional_ttoc',
    ttocCode: '409',
    ttocTitle: 'Roadside Assistance Workers',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Standard shop mechanics are not a tipped TTOC role, but mobile/tow Roadside Assistance Workers (linked to SOC 49-3023) ARE eligible under IRS TTOC 409 for voluntary customer tips.',
    seoTitle: 'Auto Mechanic Overtime Tax Calculator (Flat-Rate & Dealership Rules 2026/2027)',
    metaDescription:
      'Calculate federal tax savings for hourly independent shop mechanics under IRC § 225—explaining the dealership 13(b)(10) flat-rate exemption and TTOC 409 roadside tips.',
    workedExampleBlurb:
      'An eligible independent-shop mechanic earning $25/hr with 8 weekly FLSA overtime hours generates $12.50/hr in qualified premium ($5,000/year over 50 weeks).',
    faqs: [
      {
        question: 'Do flat-rate dealership mechanics qualify for No Tax on Overtime?',
        answer:
          'Often no. Under 29 U.S.C. § 213(b)(10)(A), mechanics employed by vehicle dealerships who are paid primarily on commission/flat-rate are exempt from FLSA overtime, making them ineligible for IRC § 225. Mechanics at independent garages are NOT covered by that dealership exemption.',
      },
      {
        question: 'What about mechanics who work for a truck leasing company or commercial garage?',
        answer:
          'Per DOL Fact Sheet #19, the Motor Carrier exemption does NOT apply to commercial garages or truck-leasing repair firms—so hourly mechanics there generally remain FLSA non-exempt and eligible.',
      },
    ],
  },
  {
    slug: 'plumber',
    title: 'Plumber / Pipefitter',
    pluralTitle: 'Plumbers & Pipefitters',
    category: 'Skilled Trades & Construction',
    socCode: '47-2152',
    socOfficialTitle: 'Plumbers, Pipefitters, and Steamfitters',
    blsMedianHourlyWage2025: 34.7,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 35.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 8,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'W-2 hourly plumbers, pipefitters, and steamfitters are non-exempt blue-collar tradespeople eligible for the IRC § 225 overtime premium deduction on hours worked over 40/week.',
    flsaWarningBanner:
      'Emergency after-hours call-out flat fees or union double-time only qualify for the FLSA-required 0.5x half-time premium on actual hours exceeding 40 in the workweek. Self-employed 1099 plumbers cannot claim the overtime deduction.',
    tipsEligibility: 'conditional_ttoc',
    ttocCode: '404',
    ttocTitle: 'Home Plumbers',
    selfEmployedTipsEligible: true,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Conditional tip eligibility: Residential plumbers are explicitly included under IRS TTOC 404 (Home Plumbers, 400s – Home Services). Voluntary homeowner tips qualify under IRC § 224; commercial pipefitters do not fall under TTOC 404.',
    seoTitle: 'Plumber & Pipefitter Overtime Tax Calculator (2026/2027 + TTOC 404)',
    metaDescription:
      'Calculate federal tax savings on plumber overtime pay (including emergency call-outs and double-time) plus residential Home Plumber (TTOC 404) tip eligibility.',
    workedExampleBlurb:
      'At $35/hr, 8 weekly hours of FLSA overtime generate $17.50/hr in qualified premium ($7,000/year over 50 weeks).',
    faqs: [
      {
        question: 'Does on-call waiting time count toward plumber overtime?',
        answer:
          'Under FLSA rules, time spent actively responding to emergency calls counts as hours worked, while unrestricted on-call time spent at home generally does not.',
      },
      {
        question: 'Are residential plumbers eligible for No Tax on Tips?',
        answer:
          'Yes. IRS Final Regulations include "Home Plumbers" as TTOC 404, so voluntary tips from residential customers qualify under IRC § 224.',
      },
    ],
  },
  {
    slug: 'cnc-machinist',
    title: 'CNC Machinist',
    pluralTitle: 'CNC Machinists',
    category: 'Logistics, Warehouse & Manufacturing',
    socCode: '51-4041',
    socOfficialTitle: 'Machinists',
    blsMedianHourlyWage2025: 28.25,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 28.5,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 10,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly CNC machinists, tool-and-die makers, and machine shop operators are FLSA non-exempt production employees qualifying for IRC § 225 on hours worked over 40/week.',
    flsaWarningBanner: null,
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote: 'Not a tipped occupation under IRS TTOC regulations.',
    seoTitle: 'CNC Machinist Overtime Tax Deduction Calculator (2026/2027)',
    metaDescription:
      'Calculate how much federal income tax CNC machinists and tool-and-die makers save on 50-hour shop weeks under the IRC § 225 No Tax on Overtime deduction.',
    workedExampleBlurb:
      'A CNC machinist earning $28.50/hr with 10 weekly FLSA overtime hours accumulates $14.25/hr in qualified premium ($7,125/year over 50 weeks).',
    faqs: [
      {
        question: 'How much of my 1.5x machinist overtime paycheck is deductible?',
        answer:
          'Exactly one-third (33.33%) of your 1.5x FLSA overtime gross pay—representing the 0.5x half-time premium above your regular hourly rate.',
      },
      {
        question: 'Does the overtime deduction lower my Adjusted Gross Income (AGI)?',
        answer:
          'No. Schedule 1-A deductions are subtracted below AGI alongside the Standard Deduction, so they reduce federal taxable income without changing your AGI.',
      },
    ],
  },
  {
    slug: 'security-guard',
    title: 'Security Guard / Officer',
    pluralTitle: 'Security Guards',
    category: 'Public Safety & Security',
    socCode: '33-9032',
    socOfficialTitle: 'Security Guards',
    blsMedianHourlyWage2025: 18.28,
    blsWageIncludesTips: false,
    calculatorDefaults: {
      defaultMode: 'overtime',
      baseHourlyWage: 19.0,
      weeklyRegularHours: 40,
      weeklyFlsaOvertimeHours: 12,
      weeklyQualifiedTips: 0,
      weeksPerYear: 50,
    },
    flsaOvertimeEligibility: 'typically_eligible',
    flsaRuleCitation: '29 U.S.C. § 207(a)',
    flsaEligibilityNote:
      'Hourly W-2 unarmed and armed private security guards are FLSA non-exempt employees eligible for IRC § 225 on all hours worked over 40 in a workweek for the same employer.',
    flsaWarningBanner:
      'Working 30 hours for Security Company A and 25 hours for Security Company B in the same week does NOT generate FLSA overtime unless both companies are legally joint employers.',
    tipsEligibility: 'ineligible',
    ttocCode: null,
    ttocTitle: null,
    selfEmployedTipsEligible: false,
    sstbDisqualified: false,
    tipsAndSstbNote:
      'Private security guards are not on the IRS TTOC list (even at nightclubs or events where tips occasionally occur).',
    seoTitle: 'Security Guard Overtime Tax Deduction Calculator (2026/2027)',
    metaDescription:
      'Calculate federal tax savings on private security officer overtime shifts under IRC § 225—covering 12-hour shifts, double-coverage weeks, and multi-employer rules.',
    workedExampleBlurb:
      'At $19/hr, working 12 weekly FLSA overtime hours generates $9.50/hr in qualified premium ($5,700/year over 50 weeks).',
    faqs: [
      {
        question: 'If I work 60 hours a week split between two different security agencies, do I get overtime?',
        answer:
          'Only if you exceed 40 hours with a single employer (or two legally affiliated joint employers). Hours worked for completely separate companies do not combine under the FLSA.',
      },
      {
        question: 'Are armed security guards paid higher wages still eligible for No Tax on Overtime?',
        answer:
          'Yes. Hourly W-2 armed guards remain eligible up to the $12,500 single ($25,000 joint) deduction cap, subject to MAGI phaseout starting above $150,000 single ($300,000 joint).',
      },
    ],
  },
];

const OvertimeRolesArraySchema = z
  .array(OvertimeRoleSchema)
  .length(20)
  .refine(
    (roles) => new Set(roles.map((r) => r.slug)).size === roles.length,
    'Duplicate role slug detected in OVERTIME_ROLES'
  );

/** Build-time validated export — throws immediately during `astro build` if any field violates schema */
export const OVERTIME_ROLES: readonly OvertimeRole[] =
  OvertimeRolesArraySchema.parse(RAW_OVERTIME_ROLES);

export function getOvertimeRoleBySlug(slug: string): OvertimeRole | undefined {
  return OVERTIME_ROLES.find((role) => role.slug === slug);
}

```

---

### How Antigravity Should Wire This Into Phase 5

* **Programmatic Routing:** In `src/pages/overtime-tax-calculator/[role].astro`, import `OVERTIME_ROLES` and return `OVERTIME_ROLES.map((role) => ({ params: { role: role.slug }, props: { role } }))` inside `getStaticPaths()`.
* **UI Trust Badges:** Render `role.flsaWarningBanner` in an amber callout box immediately beneath the calculator inputs whenever non-null, and display `W-2 Box 12 Code TT` / `Code TP` + `TTOC ${role.ttocCode}` badges directly from the typed object so Antigravity never hardcodes copy in JSX.