[12/9/2026 11:04 AM] seud: Save this document as STATE_TAX_SPEC.md alongside FINANCIAL_SPEC.md. Every bracket, deduction, exemption, and payroll levy below is verified against official 2026/2027 state revenue department releases, and any figure not yet published as of December 9, 2026 is explicitly flagged so Antigravity never invents an assumption.
0. Six Critical Corrections & State Traps Uncovered in Deep Verification
Enforce these six rules before coding src/lib/calculators/stateTax.ts:
 * Rhode Island TDI Dropped to 1.10% (Not 1.3%): RI lowered its employee TDI rate from 1.3% (2025) to 1.10% on the first $100,000 for 2026 ($1,100 max). RI DLT releases the 2027 rate in mid-December 2026—keep it in a single config constant to update on release day.
 * Vermont Has a Mandatory Employee Payroll Tax (0.11%): Vermont withholds up to 0.11% of all wages (uncapped) for the Child Care Contribution on top of state income tax.
 * New Jersey MFJ/HoH Has 8 Brackets (Not 7): Many third-party sites mistakenly skip New Jersey's 2.45% bracket on $50,001–$70,000 for Married Filing Jointly and Head of Household filers.
 * Exemption Credits vs. Exemption Deductions: California ($158 / $316) and Nebraska ($176 in 2026) grant personal exemptions as tax credits subtracted AFTER bracket tax is calculated, whereas Maine, New Jersey, Rhode Island, Vermont, and Virginia subtract exemptions from income BEFORE brackets apply.
 * Two New Millionaire Surtaxes Take Effect in 2026/2027: Maine adds a +2.0% surcharge starting 2026 (indexed in 2027 to $1,030,400 Single / $1,545,600 MFJ), and Rhode Island adds a new +1.0% surtax over $1,000,000 starting January 1, 2027.
 * Three States Explicitly Have NO Standard Deduction: Connecticut and New Jersey grant $0 standard deduction (relying only on personal exemptions), while Montana starts directly from Federal Taxable Income (inheriting the federal standard deduction automatically).
1. Complete Verified Specs: All 10 Progressive-Tax States
1. California (CA)
 * Income Tax Data Year: 2026 (latest official; CA FTB publishes 2027 CCPI-indexed schedules in October 2027).
 * Standard Deduction (2026): Single/MFS $5,900 | MFJ/QSS/HoH $11,800.
 * Personal Exemption Credit (Subtracted from Tax): Single/MFS/HoH $158 | MFJ/QSS $316 | Dependent $491. (Phases down by $6 per $2,500—or $1,250 MFS—rounded UP above federal AGI phaseout thresholds of $252,203 Single/MFS, $378,310 HoH, $504,411 MFJ in the 2025–2026 cycle.)
 * Surtax: +1.00% Behavioral Health Services Tax (BHST) on taxable income over $1,000,000 (all statuses; effective top rate 13.30%).
 * Mandatory Employee Payroll Tax (2027 Verified): CA SDI = 1.40% on all wages (no wage cap)—up from 1.30% in 2026.
| Rate | Single / MFS (2026 Sched X) | MFJ / QSS (2026 Sched Y) | Head of Household (2026 Sched Z) |
|---|---|---|---|
| 1.00% | $0 – $11,456 | $0 – $22,912 | $0 – $22,927 |
| 2.00% | $11,457 – $27,157 | $22,913 – $54,314 | $22,928 – $54,316 |
| 4.00% | $27,158 – $42,861 | $54,315 – $85,722 | $54,317 – $70,018 |
| 6.00% | $42,862 – $59,498 | $85,723 – $118,996 | $70,019 – $86,654 |
| 8.00% | $59,499 – $75,197 | $118,997 – $150,394 | $86,655 – $102,356 |
| 9.30% | $75,198 – $384,109 | $150,395 – $768,218 | $102,357 – $522,385 |
| 10.30% | $384,110 – $460,927 | $768,219 – $921,854 | $522,386 – $626,864 |
| 11.30% | $460,928 – $768,213 | $921,855 – $1,536,426 | $626,865 – $1,044,771 |
| 12.30% | Over $768,213 | Over $1,536,426 | Over $1,044,771 |
(Source: California Franchise Tax Board, Tax News October 2026.)
2. Connecticut (CT)
 * Income Tax Data Year: 2026 & 2027 (statutory brackets, not inflation-indexed).
 * Standard Deduction: $0 (None).
 * Personal Exemption (Table A — Subtracted from CT AGI): Phases down by $1,000 for each $1,000 (or fraction) of CT AGI above the threshold:
   * Single: $15,000 up to $30,000 AGI -> reaches $0 at $44,001+.
[12/9/2026 11:04 AM] seud: * Head of Household: $19,000 up to $38,000 AGI -> reaches $0 at $56,001+.
   * MFJ / QSS: $24,000 up to $48,000 AGI -> reaches $0 at $71,001+.
   * MFS: $12,000 up to $24,000 AGI -> reaches $0 at $35,001+.
 * Note on CT Credits/Recapture: For paycheck simplicity, clearly note that low-to-moderate earners may also qualify for CT's Personal Tax Credit (Table E) and high earners face CT's 2% rate phaseout/benefit recapture.
 * Mandatory Employee Payroll Tax (2026 & 2027): CT Paid Leave (PFML) = 0.50% up to the federal Social Security wage cap ($184,500 in 2026; $192,300 in 2027).
| Rate | Single / MFS | Head of Household | MFJ / QSS |
|---|---|---|---|
| 2.00% | $0 – $10,000 | $0 – $16,000 | $0 – $20,000 |
| 4.50% | $10,001 – $50,000 | $16,001 – $80,000 | $20,001 – $100,000 |
| 5.50% | $50,001 – $100,000 | $80,001 – $160,000 | $100,001 – $200,000 |
| 6.00% | $100,001 – $200,000 | $160,001 – $320,000 | $200,001 – $400,000 |
| 6.50% | $200,001 – $250,000 | $320,001 – $400,000 | $400,001 – $500,000 |
| 6.90% | $250,001 – $500,000 | $400,001 – $800,000 | $500,001 – $1,000,000 |
| 6.99% | Over $500,000 | Over $800,000 | Over $1,000,000 |
(Source: Conn. Gen. Stat. § 12-700; CT DRS Form CT-1040 Tax Calculation Schedule.)
3. Maine (ME)
 * Income Tax Data Year: 2026 & 2027 Verified.
 * Standard Deduction:
   * 2026: Single/MFS $15,700 | HoH $23,550 | MFJ $31,400. Phases out linearly over $102,250–$177,250 (Single) / $204,550–$354,550 (MFJ).
   * 2027: Conforms to Federal Standard Deduction ($16,600 Single/MFS | $24,925 HoH | $33,200 MFJ), phasing out linearly over $105,400–$180,400 (Single) and $210,850–$360,850 (MFJ).
 * Personal Exemption (Subtracted from Income): $5,300 per taxpayer/spouse in 2026 -> $5,450 in 2027.
 * High-Income Surcharge: +2.00% on Maine taxable income over $1,000,000 Single / $750,000 MFS / $1,500,000 MFJ & HoH in 2026, indexed in 2027 to $1,030,400 (Single) and $1,545,600 (MFJ).
 * Mandatory Employee Payroll Tax (2026 & 2027): Maine PFML = up to 0.50% of wages (employee share statutorily capped at 0.50% through 2027).
| Rate | 2026 Single/MFS | 2026 HoH | 2026 MFJ | 2027 Single/MFS | 2027 MFJ |
|---|---|---|---|---|---|
| 5.80% | < $27,400 | < $41,100 | < $54,850 | < $28,250 | < $56,500 |
| 6.75% | $27,400 – $64,849 | $41,100 – $97,299 | $54,850 – $129,749 | $28,250 – $66,849 | $56,500 – $133,749 |
| 7.15% | $64,850+ | $97,300+ | $129,750+ | $66,850+ | $133,750+ |
(Source: Maine Revenue Services 2026 Form 1040ES-ME & 2027 Withholding Tables 27_wh_tab_instr.pdf. Note: Verify exact 2027 HoH thresholds once Maine posts 27_1040es_fillable.pdf; statutory HoH ratio is 1.5× Single.)
4. Minnesota (MN)
 * Income Tax Data Year: 2026 Full Table Verified; 2027 Partial Release (inflation-adjusted-amounts-2027.pdf, Dec 1, 2026).
 * Standard Deduction:
   * 2026: Single/MFS $15,300 | HoH $23,000 | MFJ $30,600.
   * 2027: Single/MFS $15,800 | MFJ $31,600 (HoH std ded & full 2027 Single/HoH bracket press release expected mid-Dec 2026—use 2026 brackets as fallback labeled "2026 MN Brackets" until posted).
 * Personal Exemption: $0 for taxpayer/spouse ($5,300 dependent exemption only in 2026).
 * Mandatory Employee Payroll Tax (2026 & 2027): MN Paid Leave = 0.44% max employee share (of 0.88% total), capped at the federal OASDI wage base ($184,500 in 2026; $192,300 in 2027).
| Rate | 2026 Single | 2026 MFJ | 2026 MFS | 2026 HoH |
|---|---|---|---|---|
| 5.35% | $0 – $33,310 | $0 – $48,700 (2027: $50,280) | $0 – $24,350 | $0 – $41,010 |
| 6.80% | $33,311 – $109,430 | $48,701 – $193,480 (2027: $199,750) | $24,351 – $96,740 | $41,011 – $164,800 |
| 7.85% | $109,431 – $203,150 | $193,481 – $337,930 | $96,741 – $168,965 | $164,801 – $270,060 |
| 9.85% | Over $203,150 | Over $337,930 | Over $168,965 | Over $270,060 |
(Source: Minnesota Dept. of Revenue Press Release Dec 16, 2025 & 2027 Inflation-Adjusted Amounts PDF.)
[12/9/2026 11:04 AM] seud: 5. Montana (MT)
 * Income Tax Data Year: 2026 & 2027 Verified (HB 337).
 * Standard Deduction & Exemption: Montana starts directly from Federal Taxable Income, automatically inheriting the Federal Standard Deduction ($16,100/$32,200 in 2026; $16,600/$33,200 in 2027) and $0 personal exemption.
 * Mandatory Employee Payroll Tax: None (0%).
| Tax Year & Rate | Single / MFS | Head of Household | MFJ / QSS |
|---|---|---|---|
| 2026 — 4.70% | $0 – $47,500 | $0 – $71,250 | $0 – $95,000 |
| 2026 — 5.65% | Over $47,500 | Over $71,250 | Over $95,000 |
| 2027 — 4.70% | $0 – $65,000 | $0 – $97,500 | $0 – $130,000 |
| 2027 — 5.40% | Over $65,000 | Over $97,500 | Over $130,000 |
(Source: Montana Dept. of Revenue Official Notice on HB 337. Inflation indexing resumes in Tax Year 2028.)
6. Nebraska (NE)
 * Income Tax Data Year: 2026 & 2027 Verified (LB 754 + 2027 Form 1040N-ES).
 * Standard Deduction:
   * 2026: Single/MFS $8,850 | HoH $12,950 | MFJ $17,700.
   * 2027: Single/MFS $9,100 | HoH $13,400 | MFJ $18,200.
 * Personal Exemption Credit (Subtracted from Tax): $176 per exemption in 2026 (confirm 2027 indexed credit from 2027 Form 1040N-ES worksheet before launch).
 * Mandatory Employee Payroll Tax: None (0%).
 * LB 754 Rate Cut: Brackets 3 and 4 merged at 4.55% in 2026 and both drop to 3.99% starting January 1, 2027—making Nebraska effectively a 3-rate schedule in 2027:
| 2027 Rate | 2027 Single / MFS (Verified Form 1040N-ES) | 2027 MFJ (Statutory 2× Single) |
|---|---|---|
| 2.46% | $0 – $4,270 | $0 – $8,540 |
| 3.51% | $4,271 – $25,570 ($105.04 + 3.51%) | $8,541 – $51,140 |
| 3.99% | Over $25,570 ($852.67 + 3.99%; bracket 4 at $41,200 is also 3.99%) | Over $51,140 |
(Source: Neb. Rev. Stat. § 77-2715.03; Nebraska DOR LB 754 Notice & 2027 Form 1040N-ES. Verify exact 2027 HoH bracket thresholds from 2026/f_1040n-es.pdf p. 6.)
7. New Jersey (NJ)
 * Income Tax Data Year: 2026 & 2027 (statutory brackets, not inflation-indexed).
 * Standard Deduction: $0 (None).
 * Personal Exemption (Subtracted from Income): $1,000 (Single/MFS/HoH) | $2,000 (MFJ/CU Joint). (No tax owed if NJ gross income is at or below the filing threshold: $10,000 Single/MFS or $20,000 MFJ/HoH.)
 * Mandatory Employee Payroll Taxes (2027 Official NJ DOL Verified):
   * Employee UI (0.3825%) + WF/SWF (0.0425%) = 0.425% up to $46,400 wage cap ($44,800 in 2026).
   * Employee TDI (SDI) = 0.24% up to $177,100 wage cap (up from 0.19% on $171,100 in 2026).
   * Employee FLI = 0.24% up to $177,100 wage cap (up from 0.23% on $171,100 in 2026).
| Rate | Single / MFS (7 Brackets) | MFJ / HoH / QSS (8 Brackets) |
|---|---|---|
| 1.40% | $0 – $20,000 | $0 – $20,000 |
| 1.75% | $20,001 – $35,000 | $20,001 – $50,000 |
| 2.45% | Not applicable | $50,001 – $70,000 |
| 3.50% | $35,001 – $40,000 | $70,001 – $80,000 |
| 5.525% | $40,001 – $75,000 | $80,001 – $150,000 |
| 6.37% | $75,001 – $500,000 | $150,001 – $500,000 |
| 8.97% | $500,001 – $1,000,000 | $500,001 – $1,000,000 |
| 10.75% | Over $1,000,000 | Over $1,000,000 |
(Source: NJ Division of Taxation Form NJ-1040 & NJ Dept. of Labor 2027 Contribution Rates.)
8. Rhode Island (RI)
 * Income Tax Data Year: 2026 & 2027 Fully Verified (ADV 2026-24, Nov 25, 2026).
 * Uniform Brackets: Rhode Island applies the exact same bracket thresholds to ALL filing statuses:
   * 2026: 3.75% $0–$82,050 | 4.75% $82,051–$186,450 | 5.99% Over $186,450.
   * 2027: 3.75% $0–$84,700 | 4.75% $84,701–$192,550 | 5.99% $192,551–$1,000,000 | 6.99% (5.99% + 1.00% new surtax) Over $1,000,000.
 * Standard Deduction:
   * 2026: Single/MFS $11,200 | HoH $16,800 | MFJ $22,400.
   * 2027: Single $11,550 | MFS $11,575 | HoH $17,350 | MFJ $23,150.
 * Personal & Dependency Exemption: $5,250 (2026) -> $5,400 (2027) per person.
 * Phaseout (Applies to BOTH Standard Deduction & Exemptions):
[12/9/2026 11:04 AM] seud: * 2026: Phases out in 20% steps across $261,000–$290,800 ($7,450 increments) -> $0 above $290,800.
   * 2027: Phases out across $269,550–$300,350 ($7,700 increments) -> $0 above $300,350.
 * Mandatory Employee Payroll Tax: RI TDI/TCI = 1.10% on the first $100,000 of wages ($1,100 max) in 2026. (RI DLT announces 2027 rate/cap in mid-December 2026.)
9. Vermont (VT)
 * Income Tax Data Year: 2026 Verified (2026 Form IN-114 Instructions & TaxTables-2026.pdf; 2027 schedules release late Dec 2026).
 * Standard Deduction & Personal Exemption:
   * Personal Exemption (2026): $5,400 per person ($450/mo withholding allowance × 12; up from $5,300 in 2025).
   * Standard Deduction: $7,650 Single/MFS | $15,300 MFJ in 2025 (verify final 2026 indexed amount on 2026 Form IN-111 when VT publishes final forms).
 * Important VT Rules: Filers with Federal AGI over $150,000 owe a 3% minimum tax of AGI if higher than bracket tax. Vermont starts from Federal AGI and does not conform to OBBBA tips/overtime/car loan deductions.
 * Mandatory Employee Payroll Tax (2026 & 2027): VT Child Care Contribution = up to 0.11% of all wages (uncapped; 25% employee share of 0.44% total).
| Rate | 2026 Single (Sched X) | 2026 MFJ / QSS (Sched Y-1) | 2026 MFS (Sched Y-2) | 2026 HoH (Sched Z) |
|---|---|---|---|---|
| 3.35% | $0 – $50,750 | $0 – $84,700 | $0 – $42,350 | $0 – $68,000 |
| 6.60% | $50,751 – $122,850 | $84,701 – $204,750 | $42,351 – $102,375 | $68,001 – $175,500 |
| 7.60% | $122,851 – $256,300 | $204,751 – $312,050 | $102,376 – $156,025 | $175,501 – $284,150 |
| 8.75% | Over $256,300 | Over $312,050 | Over $156,025 | Over $284,150 |
(Source: Vermont Dept. of Taxes, 2026 Form IN-114 Instructions.)
10. Virginia (VA)
 * Income Tax Data Year: 2026 & 2027 (statutory brackets, not inflation-indexed).
 * Uniform Brackets (SAME for ALL filing statuses):
   * 2.00%: $0 – $3,000
   * 3.00%: $3,001 – $5,000 ($60 + 3.00%)
   * 5.00%: $5,001 – $17,000 ($120 + 5.00%)
   * 5.75%: Over $17,000 ($720 + 5.75%)
 * Standard Deduction (2026 Legislative Summary Update):
   * 2026: Single/MFS/HoH $8,750 | MFJ $17,500.
   * 2027+ Enacted Increase: Virginia's 2026 General Assembly extended and increased the standard deduction under Va. Code § 58.1-322.03 to $9,300 (Single) and $18,600 (MFJ) (confirm the exact 2027 vs. 2028 phase-in line in 2026-legislative-summary.pdf before toggling 2027 to $9,300).
 * Personal Exemption (Subtracted from Income): $930 per taxpayer, spouse, and dependent.
 * Mandatory Employee Payroll Tax: None (0%).
 * Conformity Note: Virginia replaced rolling IRC conformity with a fixed date of December 31, 2025 in February 2026.
11. Arizona (AZ)
 * Income Tax Data Year: 2026 & 2027 Verified (Flat 2.50%).
 * Standard Deduction: Conforms to Federal Standard Deduction ($16,100 Single/MFS | $24,150 HoH | $32,200 MFJ in 2026; $16,600 Single/MFS | $24,925 HoH | $33,200 MFJ in 2027).
 * Personal Exemption: $0 under age 65 ($2,100 additional exemption for age 65+).
 * Mandatory Employee Payroll Tax: None (0%).
12. Colorado (CO)
 * Income Tax Data Year: 2026 Flat (4.40%) -> 2027 Amendment 87 Progressive Brackets.
 * Starting Base & Addbacks: Starts from Federal Taxable Income (inherits Federal Standard Deduction). If Federal AGI exceeds $300,000, add back federal standard/itemized deductions above $1,000 (Single/MFS/HoH) or $2,000 (MFJ). Colorado also adds back the federal Overtime deduction (while conforming to Tips).
 * Personal Exemption: $0.
 * 2026 Rate: Flat 4.40% across all filing statuses.
 * 2027 Amendment 87 Graduated Brackets (identical across all filing statuses):
   * 3.70%: $0 – $25,000
   * 4.20%: $25,001 – $100,000
   * 4.40%: $100,001 – $500,000
   * 7.40%: $500,001 – $750,000
   * 7.90%: $750,001 – $1,000,000
   * 8.40%: Over $1,000,000
 * Mandatory Employee Payroll Tax (CO FAMLI): 0.44% up to $184,500 in 2026; drops to 0.43% up to $192,300 in 2027.
13. Michigan (MI)
 * Income Tax Data Year: 2026 Verified (Form 446); 2027 pending Jan/Feb 2027 Form 446 release (holds $5,900 constant).
 * Rate: Flat 4.25% for both 2026 and 2027.
 * Standard Deduction: $0 under age 67.
 * Personal Exemption (Subtracted from Income): $5,900 per taxpayer, spouse ($11,800 MFJ), and dependent.
 * Mandatory Employee Payroll Tax: None statewide (0%). Local city income taxes (such as Detroit) are excluded.
2. Strict TypeScript Architecture & Golden State Tax Tests for Antigravity
Instruct Antigravity to model all 16 minimum-wage states (6 flat/zero + 10 progressive) with one unified Zod-validated schema so zero state-specific if/else hacks leak into React components:
export interface TaxBracket {
  upTo: number | null; // null = infinity
  rate: number;        // e.g., 0.058 for 5.8%
}

export interface EmployeePayrollLevy {
  name: string;        // e.g., "CA SDI", "NJ FLI", "WA Cares"
  rate: number;        // e.g., 0.014
  wageCap: number | null; // null = uncapped; 192300 = 2027 OASDI cap
  effectiveYear: 2026 | 2027;
}

export interface StateTaxConfig {
  code: string;
  taxYearDataLabel: string; // Shown in UI badge, e.g. "2027 Verified" or "2026 FTB Tables + 2027 SDI"
  exemptionType: 'deduction' | 'credit' | 'ct_phaseout' | 'none';
  standardDeduction: Record<'single' | 'mfj' | 'mfs' | 'hoh', number>;
  personalExemptionAmount: Record<'single' | 'mfj' | 'mfs' | 'hoh', number>;
  brackets: Record<'single' | 'mfj' | 'mfs' | 'hoh', TaxBracket[]>;
  surtax?: { threshold: Record<'single' | 'mfj' | 'mfs' | 'hoh', number>; rate: number; label: string };
  payrollLevies: EmployeePayrollLevy[];
}
[12/9/2026 11:04 AM] seud: 5 Golden State Tax Unit Tests (Paste into tests/stateTax.test.ts)
// State Test 1: California 2026 Single Full-Time 2027 Min Wage ($17.40 * 2,080 = $36,192 gross)
// Taxable = $36,192 - $5,900 = $30,292
// Bracket Tax = $114.56 + $314.02 + ($30,292 - $27,157) * 0.04 = $553.98
// Minus $158 Personal Exemption Credit -> Net CA Income Tax = $395.98
// Plus 2027 CA SDI (1.4% uncapped) = $506.69 -> Total CA State Deductions = $902.67

// State Test 2: Ohio 2027 Min Wage ($11.40 * 2,080 = $23,712 gross)
// Below $26,050 Ohio zero-tax threshold -> Expected OH Income Tax = $0.00

// State Test 3: New Jersey MFJ 8th Bracket (2.45%) Check ($62,000 gross, $2,000 exemption -> $60,000 taxable)
// $20k*1.4% ($280) + $30k*1.75% ($525) + $10k*2.45% ($245) = $1,050.00 (NOT $1,155.00!)

// State Test 4: Montana 2027 HB 337 Single ($100,000 gross -> $100k - $16,600 fed std ded = $83,400 taxable)
// $65,000 * 4.70% ($3,055.00) + $18,400 * 5.40% ($993.60) = $4,048.60

// State Test 5: Rhode Island 2027 Single Full-Time Min Wage ($17.00 * 2,080 = $35,360 gross)
// Taxable = $35,360 - $11,550 (2027 Std Ded) - $5,400 (2027 Exemption) = $18,410
// RI Income Tax = $18,410 * 3.75% = $690.38
// RI TDI (1.10% of $35,360) = $388.96 -> Total RI State Deductions = $1,079.34