[12/9/2026 11:00 AM] seud: Below is a verified, zero-assumption Financial Specification & Truth Reference (FINANCIAL_SPEC.md) cross-checked against official IRS Revenue Procedures, 2026 IRS Schedule 1-A instructions, the SSA 2027 Fact Sheet, the CMS November 2026 Medicare Release, and U.S. Department of Labor / state labor announcements.
Save this entire specification as FINANCIAL_SPEC.md in your repository alongside PROJECT_PLAN.md, and instruct Antigravity to treat it as the single source of truth—forbidding it from guessing any tax rule, rounding direction, or state rate.
0. The 6 "Silent Bugs" That Break Most AI-Built Tax Calculators
Before any code is written, enforce these six non-negotiable discoveries from primary 2026/2027 IRS and SSA documentation:
Opposite Rounding Rules on the Exact Same IRS Form (Schedule 1-A):
Tips (Part II) & Overtime (Part III) phase out by $100 for each full $1,000 over the MAGI limit -> MUST use Math.floor(excess / 1000). Earning $150,999 causes $0 reduction.
Car Loan Interest (Part IV) phases out by $200 for each $1,000 OR FRACTION THEREOF over the MAGI limit -> MUST use Math.ceil(excess / 1000). Earning $100,001 causes an immediate $200 reduction.
Different Married Filing Separately (MFS) Rules on the Same Form:
Tips & Overtime: MFS is completely disqualified ($0)—married taxpayers must file jointly.
Car Loan Interest: MFS IS eligible, using the $100,000 MAGI threshold.
Apply the Cap FIRST, Then Subtract Phaseout:
Always compute capped = Math.min(qualifiedAmount, maxCap) before subtracting the MAGI phaseout reduction, then floor at 0. Never subtract phaseout from the uncapped amount.
Never Multiply a Deduction by Marginal Rate Alone:
A $10,000–$25,000 deduction frequently crosses tax bracket boundaries (e.g., dropping a filer from 22% into 12%). Always compute tax savings as calcFederalTax(taxableWithoutDeduction) - calcFederalTax(taxableWithDeduction).
Two Tax Years Matter in Q1 2027:
Users filing returns in January–April 2027 are filing Tax Year 2026 (IRS Rev. Proc. 2025-32). Users checking their January 2027 paycheck are in Tax Year 2027 (IRS Rev. Proc. 2026-35). Every tax tool must support a Tax Year Toggle (2026 Filing vs. 2027 Planning).
No State Income Tax Does Not Mean Zero State Deductions:
Washington has $0 state income tax, yet workers still pay mandatory WA PFML + WA Cares (~1.43% combined in 2027). California workers pay CA SDI (1.4% uncapped in 2027) on top of progressive state income tax.
1. Federal Income Tax & FICA Tables (2026 & 2027 Verified)
A. Tax Year 2026 — Used for Returns Filed Jan–Apr 2027 (IRS Rev. Proc. 2025-32)
Standard Deduction: Single $16,100 | Married Filing Jointly (MFJ) / Qualifying Surviving Spouse (QSS) $32,200 | Married Filing Separately (MFS) $16,100 | Head of Household (HoH) $24,150.
FICA: Social Security 6.2% up to $184,500 wage base; Medicare 1.45% on all wages + 0.9% Additional Medicare Tax on wages exceeding $200,000 (Single/HoH), $250,000 (MFJ), or $125,000 (MFS).

(Source: IRS Rev. Proc. 2025-32.)
B. Tax Year 2027 — Used for 2027 Paychecks & Planning (IRS Rev. Proc. 2026-35)
Standard Deduction: Single $16,600 | MFJ / QSS $33,200 | MFS $16,600 | HoH $24,925.
FICA: Social Security 6.2% up to $192,300 wage base; Medicare 1.45% on all wages + 0.9% Additional Medicare Tax above $200,000 (Single/HoH), $250,000 (MFJ), or $125,000 (MFS).

(Source: IRS Rev. Proc. 2026-35.)
C. Exact Order of Operations for Taxable Income
AGI = Gross Wages/Income minus above-the-line adjustments & pre-tax deductions (Traditional 401(k), HSA, Section 125 health premiums). (Note: Traditional 401(k) lowers Federal/State taxable income, NOT FICA.)
MAGI (Schedule 1-A Part I) = Form 1040 AGI plus excluded foreign earned income, Puerto Rico, or American Samoa exclusions.
Below-the-line position: Schedule 1-A deductions (Form 1040 Line 13a for 2026) are subtracted after AGI alongside the Standard Deduction (or Itemized Deductions). They do not reduce AGI or MAGI, and non-itemizers get them in addition to the full Standard Deduction.
[12/9/2026 11:00 AM] seud: TaxableIncome = Math.max(0, AGI - chosenStdOrItemizedDeduction - schedule1ATotal).
2. OBBBA / Schedule 1-A Deductions (Tax Years 2025–2028)
A. No Tax on Overtime — IRC Sec. 225 / Schedule 1-A Part III
Effective Period: Tax years 2025 through 2028.
W-2 Reporting (2026+): Employers report qualified overtime separately in Form W-2 Box 12, Code TT.
Annual Cap: $12,500 (Single, HoH, QSS) | $25,000 (MFJ combined—one spouse may earn the entire $25,000) | MFS = Ineligible ($0).
MAGI Phaseout: Starts above $150,000 (Single, HoH, QSS) or $300,000 (MFJ).
Exact Formula:// Step 1: Isolate FLSA Sec. 7 half-time premium ONLY
// - From W-2 Box 12 Code TT: use directly
// - From 1.5x total FLSA OT pay: totalPay / 3
// - From 2.0x double-time FLSA OT pay: totalPay / 4 (FLSA requires only 0.5x!)
// - From regularRate & flsaHours (>40/wk): regularRate * 0.5 * flsaHours

if (filingStatus === 'MFS'  !hasValidSSN  !isNonExemptW2) return 0;
const cap = filingStatus === 'MFJ' ? 25000 : 12500;
const threshold = filingStatus === 'MFJ' ? 300000 : 150000;
const capped = Math.min(qualifiedOvertime, cap);
const excess = Math.max(0, magi - threshold);
const fullThousands = Math.floor(excess / 1000); // MUST round DOWN (Schedule 1-A Line 25)
const reduction = fullThousands * 100;
return Math.max(0, capped - reduction);
Mandatory Eligibility Rules & Disclaimers to Display:
Must be an FLSA-covered, non-exempt W-2 employee (independent contractors/1099 and exempt salaried workers do not qualify).
Only overtime required by federal FLSA Section 7 (hours exceeding 40 in a single workweek) qualifies—overtime paid solely under state daily-overtime rules (e.g., California's over-8-hours/day rule when weekly hours are 40 or less), union contracts, or holiday pay does not qualify.
Employee (and spouse if claiming on MFJ) must have a valid employment SSN issued by the return due date.
Eliminates federal income tax only—overtime remains fully subject to FICA (7.65%) and applicable state/local income taxes.
B. No Tax on Tips — IRC Sec. 224 / Schedule 1-A Part II
Effective Period: Tax years 2025 through 2028.
W-2 Reporting (2026+): Reported in Form W-2 Box 12, Code TP (and Form 4137 for unreported tips).
Annual Cap: $25,000 per return for Single, HoH, QSS, and MFJ (does not double to $50,000 for MFJ) | MFS = Ineligible ($0).
Self-Employed Special Rule: Unlike overtime, self-employed workers CAN claim qualified tips, but the deduction cannot exceed their net business income (before this deduction) from the specific trade or business where the tips were earned.
MAGI Phaseout: Starts above $150,000 (Single, HoH, QSS) or $300,000 (MFJ).
Exact Formula:if (filingStatus === 'MFS'  !hasValidSSN  isSSTB) return 0;
const eligibleTips = isSelfEmployed
  ? Math.min(qualifiedTips, Math.max(0, netBusinessIncome))
  : qualifiedTips;
const threshold = filingStatus === 'MFJ' ? 300000 : 150000;
const capped = Math.min(eligibleTips, 25000); // $25,000 per return for all eligible statuses
const excess = Math.max(0, magi - threshold);
const fullThousands = Math.floor(excess / 1000); // MUST round DOWN (Schedule 1-A Line 13)
const reduction = fullThousands * 100;
return Math.max(0, capped - reduction);
Mandatory Eligibility Rules & Disclaimers:
Must be voluntary cash, credit/debit card, or tip-pool tips determined by the payor—mandatory service charges and automatic gratuities (e.g., 18% auto-gratuity for large parties) are disqualified.
Occupation must be on the Treasury list of jobs that "customarily and regularly" received tips on or before December 31, 2024.
SSTB Disqualification: Tips received in the course of a Specified Service Trade or Business (health, law, accounting, consulting, financial services, performing arts, athletics, etc.) do not qualify.
Valid employment SSN required; FICA (7.65% / 15.3% SE tax) and applicable state taxes still apply.
[12/9/2026 11:00 AM] seud: C. No Tax on Car Loan Interest (QPVLI) — IRC Sec. 163(h)(4) / Schedule 1-A Part IV
Effective Period: Tax years 2025 through 2028.
Annual Cap: $10,000 per tax return (NOT per vehicle, NOT per person).
Filing Status: ALL filing statuses eligible, INCLUDING Married Filing Separately (MFS).
MAGI Phaseout: Starts above $100,000 (Single, HoH, MFS, QSS) or $200,000 (MFJ); fully phased out at $150,000 / $250,000.
Exact Formula (Note Math.ceil!):if (!meetsVehicleAndLoanGates) return 0;
// Reduce qualified interest dollar-for-dollar by any business-use interest claimed elsewhere
const personalInterest = Math.max(0, totalQualifiedInterestPaid - businessInterestClaimed);
const threshold = filingStatus === 'MFJ' ? 200000 : 100000;
const capped = Math.min(personalInterest, 10000);
const excess = Math.max(0, magi - threshold);
const thousandChunks = Math.ceil(excess / 1000); // MUST round UP (Schedule 1-A Line 34)
const reduction = thousandChunks * 200;
return Math.max(0, capped - reduction);
Mandatory Eligibility Gates (Display as Interactive Checklist):
Loan originated after December 31, 2024, secured by a first lien on the vehicle.
Brand-new vehicle (original use starts with taxpayer—no used cars, no lease buyouts, no leases, no salvage/scrap titles).
Final assembly occurred in the United States and VIN is reported on Schedule 1-A.
Passenger vehicle (car, minivan, van, SUV, pickup truck, motorcycle) for public roads with GVWR under 14,000 lbs, purchased for personal use (no fleet sales, no related-party loans).
Refinancing: Qualifies only if the original loan and vehicle qualified, secured by a first lien, and only on interest attributable to the remaining balance as of refinancing.
3. 2027 Social Security COLA & Medicare Part B / IRMAA Spec
A. Official 2027 Parameters (SSA Oct 2026 & CMS Nov 17, 2026 Releases)
2027 COLA Increase: 3.6% (effective with December 2026 benefits paid January 2027; average retired worker rises from $2,095 to $2,170).
2027 Standard Medicare Part B Monthly Premium: $209.40 (up +$6.50 from $202.90 in 2026).
2027 Medicare Part B Annual Deductible: $292 (up from $283 in 2026).
IRMAA Income Lookback: 2027 IRMAA tiers are determined strictly by 2025 MAGI (two years prior), NOT 2027 income.
B. Official 2027 Medicare Part B & Part D IRMAA Brackets (CMS)

Special 3-Tier Cliff — Married Filing Separately (Lived with Spouse at Any Time in 2025):
$112,000 or less -> +$0.00 ($209.40/mo; Part D +$0.00)
$112,001 to $387,999 -> +$460.60 ($670.00/mo; Part D +$88.30)
$388,000 or more -> +$502.40 ($711.80/mo; Part D +$96.40)
(Source: CMS 2027 Medicare Parts A & B Fact Sheet.)
C. Exact SSA Rounding & Hold Harmless Rules
COLA Gross Calculation: Multiply prior gross monthly benefit by 1.036 and truncate/round down to the next lower $0.10: gross2027 = Math.floor(gross2026 * 1.036 * 10) / 10.
Hold Harmless Eligibility: Applies only if the beneficiary (a) was already enrolled in Part B and receiving Social Security in 2026, (b) has Part B deducted directly from Social Security, (c) is NOT subject to IRMAA, and (d) is NOT in a Medicaid/Medicare Savings Program where the state pays Part B.
When eligible: effectivePartB2027 = Math.min(209.40, partB2026 + Math.max(0, gross2027 - gross2026)).
Real-world note: For anyone paying the full $202.90 standard premium in 2026, their gross check must exceed $203, meaning their 3.6% COLA ($7.30+) already covers the $6.50 Part B hike. Hold Harmless only activates in 2027 for beneficiaries whose 2026 Part B was already reduced below $202.90 from prior years and whose COLA dollar increase is smaller than the gap up to $209.40.
Final Monthly Cash Benefit Rounding: Subtract Part B (and optional Part D IRMAA / voluntary federal tax withholding), then round DOWN to the next lower whole dollar ($1.00): net2027 = Math.floor(Math.max(0, gross2027 - effectivePartB2027)).
4. January 1, 2027 State Minimum Wage & State Tax Dataset (All 16 States Verified)
Every single figure below is cross-verified against GovDocs, CBS News, Economic Policy Institute (EPI), Rippling, and the U.S. Department of Labor.
[12/9/2026 11:00 AM] seud: Important paycheck modeling rule for Antigravity: For progressive-tax states (CA, CT, ME, MN, MT, NE, NJ, RI, VT, VA), encode each state's published bracket table + state standard deduction/personal exemption in src/data/state-tax-2027.ts and label the state tax line "Estimated State Income Tax (Excludes optional local/city taxes)"—never approximate a progressive state with a fake flat average! Notice Ohio's $26,050 threshold: a full-time Ohio minimum wage worker ($11.40 × 2,080 = $23,712/yr) owes $0.00 in Ohio state income tax.
5. Golden Vitest Test Vectors (Copy Straight Into tests/)
Give Antigravity these 7 exact hand-verified test cases. If any single test fails by even $0.01, the calculator logic has a bug and must not ship.
// Golden Test 1: Bracket-Crossing Tax Savings (Tax Year 2026 — Single)
// AGI = $70,000, Std Ded = $16,100, Qualified OT Deduction = $10,000
// Without OT: Taxable = $53,900 -> Tax = $1,240 + $4,560 + $770 = $6,570.00
// With OT:    Taxable = $43,900 -> Tax = $1,240 + $3,780        = $5,020.00
// Expected Exact Federal Tax Savings = $1,550.00 (NOT $2,200!)

// Golden Test 2: Schedule 1-A Rounding Split — Overtime Rounds DOWN (Math.floor)
// Single, MAGI = $150,999, Qualified OT = $10,000 -> Excess $999 -> floor(0.999) = 0 -> Deduction = $10,000
// Single, MAGI = $168,700, Qualified OT = $10,000 -> Excess $18,700 -> floor(18.7) = 18 -> -$1,800 -> Deduction = $8,200

// Golden Test 3: Schedule 1-A Rounding Split — Car Loan Rounds UP (Math.ceil)
// Single, MAGI = $100,001, Qualified Interest = $5,000  -> Excess $1      -> ceil(0.001) = 1  -> -$200   -> Deduction = $4,800
// Single, MAGI = $120,600, Qualified Interest = $10,000 -> Excess $20,600 -> ceil(20.6)  = 21 -> -$4,200 -> Deduction = $5,800

// Golden Test 4: Cap Applied BEFORE Phaseout
// Single, MAGI = $175,000, Qualified OT = $20,000 (exceeds $12,500 cap)
// Step 1: min(20000, 12500) = $12,500; Step 2: floor(25000/1000)*100 = $2,500 -> Deduction = $10,000

// Golden Test 5: Married Filing Separately (MFS) Rule Split
// MFS, MAGI = $80,000, Tips = $5,000, OT = $5,000, Car Interest = $4,000
// Expected: Tips = $0, Overtime = $0, Car Loan Interest = $4,000

// Golden Test 6: Double-Time (2.0x) Overtime Extraction
// Regular rate = $20/hr, 100 FLSA OT hours paid at 2.0x ($40/hr = $4,000 total)
// FLSA premium is ONLY 0.5x ($10/hr * 100) -> Qualified OT = $1,000 (1/4 of $4,000, NOT $2,000!)

// Golden Test 7: 2027 Social Security Average Retiree Net Check
// 2026 Gross = $2,095.00, 2026 Part B = $202.90, 2025 MAGI = $60,000 (Single, no IRMAA)
// 2026 Net = floor(2095.00 - 202.90) = $1,892.00
// 2027 Gross = floor(2095.00 * 1.036 * 10) / 10 = $2,170.40
// 2027 Part B = $209.40 -> 2027 Net = floor(2170.40 - 209.40) = $1,961.00
// Expected True Net Monthly Gain = +$69.00/mo
Exact Instruction to Paste Into Antigravity
"Save FINANCIAL_SPEC.md in the root directory. Before writing any code in Phase 2, read FINANCIAL_SPEC.md line by line. You are strictly forbidden from assuming, approximating, or inventing any tax bracket, cap, phaseout rounding direction, or state wage figure. Implement all 7 Golden Test Vectors in tests/ first, then implement src/data/ and src/lib/calculators/ until 100% of unit tests pass with exact cent-level equality."