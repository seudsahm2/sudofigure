# ClearPayCalc — Antigravity Engineering & Financial Accuracy Rules

You are building **ClearPayCalc**, a 100% static, client-side US personal finance and paycheck calculator hub deployed on Cloudflare Pages and monetized strictly through display advertising (Google AdSense -> Journey by Mediavine).

Every rule below is mandatory. If a user instruction or convenience shortcut conflicts with these rules, STOP and report the conflict before writing code.

---

## 1. Source-of-Truth Hierarchy (Zero-Assumption Mandate)

All financial numbers, tax brackets, caps, phaseouts, rounding rules, and wage data MUST come strictly from these repository files in order of authority:

1. `FINANCIAL_SPEC.md` — Federal 2026 & 2027 tax tables (IRS Rev. Proc. 2025-32 & 2026-35), FICA caps, Schedule 1-A OBBBA rules (IRC §§ 224, 225, 163(h)(4)), 2027 SSA COLA & CMS Medicare Part B / IRMAA, and all 16 Jan 1, 2027 minimum-wage states.
2. `STATE_TAX_SPEC.md` — Verified bracket tables, standard deductions, exemption types, surtaxes, and mandatory employee payroll levies for all 10 progressive-tax states (`CA, CT, ME, MN, MT, NE, NJ, RI, VT, VA`) plus `AZ`, `CO` (2026 flat 4.40% -> 2027 Amendment 87 6 graduated brackets), and `MI`.
3. `src/data/overtime-roles.ts` — Verified 20-occupation BLS wage, FLSA eligibility, TTOC code, and SSTB compliance dataset.
4. `PROJECT_PLAN.md` — Repository structure, phase sequence, and verification gates.

**Hard Rule:** NEVER guess, interpolate, approximate, or pull tax brackets, state rates, wage caps, or legal eligibility from memory. If a figure is flagged as "pending agency release" in `STATE_TAX_SPEC.md` (e.g., 2027 RI TDI or 2027 MN HoH brackets), isolate it in a single clearly commented config constant and surface the exact `taxYearDataLabel` badge in the UI.

---

## 2. Architecture & Stack Boundaries

- **Static Only:** `astro.config.mjs` MUST use `output: 'static'`. Zero server routes, zero databases, zero external runtime API calls, zero login/auth flows.
- **Strict Math/UI Separation:**
  - All financial formulas MUST live in pure, deterministic, side-effect-free TypeScript modules under `src/lib/calculators/`.
  - React components under `src/components/calculators/` manage UI state, accessibility, and URL query-param sync ONLY. Never write tax bracket loops, phaseouts, or payroll formulas inside `.tsx` or `.astro` templates.
- **Build-Time Schema Validation:** Every dataset in `src/data/` MUST be validated with `zod` on module import so malformed data fails `npm run build` immediately.
- **Zero-JS Default:** All editorial pages, state reference tables, FAQs, and hub layouts MUST remain pure Astro HTML (0 KB client JS). Hydrate ONLY interactive calculator islands (`client:load` for primary above-the-fold calculators).
- **Minimal Dependencies:** Do NOT install heavy UI frameworks (MUI, Chakra, Ant Design) or heavy charting libraries (Chart.js, Recharts, ECharts). Build breakdown visualizations with semantic HTML/Tailwind bars or lightweight inline SVG.
- **Centralized Branding:** Read site name, domain, tax year defaults, and ad IDs exclusively from `src/config/site.ts`. Never hardcode domain strings or publisher IDs across components.

---

## 3. Non-Negotiable Financial Math Invariants

Every calculator engine MUST enforce these exact statutory rules from `FINANCIAL_SPEC.md` and `STATE_TAX_SPEC.md`:

### Federal & Schedule 1-A (OBBBA)
1. **Tax Year Toggle Required:** Support both **Tax Year 2026** (IRS Rev. Proc. 2025-32, for Jan–Apr 2027 filing) and **Tax Year 2027** (IRS Rev. Proc. 2026-35, for 2027 paychecks/planning) with distinct standard deductions and FICA wage bases (`$184,500` in 2026; `$192,300` in 2027).
2. **Bracket-Crossing Tax Savings:** Always compute federal tax savings via full progressive bracket delta:
   `savings = calcFederalTax(taxableWithoutDeduction) - calcFederalTax(taxableWithDeduction)`.
   NEVER multiply a deduction by a single marginal bracket rate.
3. **Order of Operations:** Subtract Schedule 1-A deductions below AGI alongside the Standard or Itemized Deduction (`TaxableIncome = Math.max(0, agi - stdOrItemized - schedule1ATotal)`). Schedule 1-A deductions NEVER reduce AGI, MAGI, or FICA.
4. **Cap Before Phaseout:** Always apply `Math.min(qualifiedAmount, cap)` FIRST, then subtract the MAGI phaseout reduction, then floor at `0`.
5. **Opposite Schedule 1-A Rounding Directions (DO NOT MIX):**
   - **Tips (Part II) & Overtime (Part III):** `$100` reduction per **full `$1,000`** over `$150k / $300k` -> MUST use `Math.floor(excess / 1000) * 100`.
   - **Car Loan Interest (Part IV):** `$200` reduction per **`$1,000` or fraction thereof** over `$100k / $200k` -> MUST use `Math.ceil(excess / 1000) * 200`.
6. **Opposite MFS Eligibility Rules:**
   - **Tips & Overtime:** Married Filing Separately (`MFS`) MUST return `0`.
   - **Car Loan Interest:** `MFS` IS eligible (`$100,000` threshold).
7. **Cap Asymmetry:**
   - **Overtime:** `$12,500` Single/HoH/QSS, `$25,000` MFJ. Isolate FLSA 0.5x premium only (`1.5x pay / 3`; `2.0x pay / 4`).
   - **Tips:** `$25,000` **per return** for ALL eligible statuses (NEVER `$50,000` for MFJ). Self-employed tips MUST be capped at net Schedule C business income.
   - **Car Loan Interest:** `$10,000` per return; reduce dollar-for-dollar by any business-use interest claimed elsewhere.

### Social Security (2027 COLA & Medicare Part B)
1. **Gross COLA Rounding:** `Math.floor(gross2026 * 1.036 * 10) / 10` (round DOWN to next lower `$0.10`).
2. **IRMAA Lookback:** Always label the IRMAA income input as **2025 MAGI** (two-year lookback), including the special 3-tier MFS cliff (`$112k` / `$388k`).
3. **Hold Harmless Gate:** Apply Hold Harmless ONLY when the user is enrolled in Part B in 2026, deducts Part B from Social Security, is NOT subject to IRMAA, and does NOT have state Medicaid paying Part B.
4. **Final Monthly Deposit Rounding:** `Math.floor(Math.max(0, gross2027 - totalDeductions))` (round DOWN to next lower whole dollar).

### State Income Tax & Payroll Levies
1. **No Fake Flat Approximations:** Use the exact verified bracket tables from `STATE_TAX_SPEC.md` for all progressive states (including Colorado's 2027 Amendment 87 6-bracket schedule: `3.70%` to `8.40%` and >`$300k` AGI standard-deduction addback).
2. **Exemption Credits vs. Deductions:**
   - Subtract **credits AFTER bracket tax** for `CA` (`$158`/`$316`) and `NE` (`$176` 2026).
   - Subtract **deductions/exemptions BEFORE brackets** for `ME, NJ, RI, VT, VA` and `CT` (Table A phaseout).
   - Apply `$0` standard deduction for `CT` and `NJ`; start `MT` from Federal Taxable Income.
3. **Mandatory Edge Checks:**
   - `OH`: `$0.00` state income tax when taxable income is `$26,050` or below (`2.75%` only on excess).
   - `NJ`: Preserve all **8 brackets** for MFJ/HoH/QSS (including `2.45%` on `$50,001–$70,000`).
   - `CA` (`+1.0%` over `$1M`), `ME` (`+2.0%` over `$1,030,400` Single / `$1,545,600` MFJ in 2027), and `RI` (`+1.0%` over `$1M` in 2027): enforce millionaire surtaxes.
   - Include mandatory employee payroll levies (`CA SDI 1.4%`, `WA PFML ~0.8484% + WA Cares 0.58%`, `CO FAMLI 0.44% (2026) / 0.43% (2027)`, `CT PFML 0.50%`, `ME PFML 0.50%`, `MN PFML 0.44%`, `NJ UI/WF + TDI + FLI`, `RI TDI 1.10%`, `VT CCC 0.11%`) as a separate visible line item from state income tax.

---

## 4. Programmatic SEO, URL & Role Compliance

- **Evergreen URL Slugs ONLY:** NEVER put a year (`2026`, `2027`) in any file path or route slug.
  - Good: `/minimum-wage-calculator/california/`, `/overtime-tax-calculator/registered-nurse/`
  - Bad: `/2027-california-minimum-wage/`, `/overtime-tax-2026/nurse/`
- **Role Compliance UI (`src/data/overtime-roles.ts`):**
  - Always hydrate `OvertimeTipsCalculator.tsx` from `role.calculatorDefaults` (NEVER from `role.blsMedianHourlyWage2025` to prevent double-counting tips).
  - Whenever `role.flsaWarningBanner` is non-null, render it prominently in an amber compliance callout right below the calculator inputs (critical for `truck-driver`, `mechanic`, `police-officer`, `firefighter`, `registered-nurse`, `delivery-driver`, and `hairstylist`).
  - Display `W-2 Box 12 Code TT` / `Code TP` and `TTOC` badges dynamically from the typed role object.
- **Unique SEO Metadata:** Every generated static page MUST have a unique `<title>`, `<meta name="description">`, canonical URL, `BreadcrumbList`, `WebApplication` (on calculator pages), and unique `FAQPage` JSON-LD. Zero duplicate titles or thin boilerplate pages.
- **Internal Cross-Linking:** Every calculator page MUST include `RelatedCalculators.astro` immediately below the result card to drive multi-page sessions.

---

## 5. Ad Revenue, Zero-CLS & Performance Rules

- **Strict CLS Lock (`CLS < 0.05`):** Every `AdSlot.astro` instance MUST reserve explicit fixed dimensions via CSS `min-height` and `aspect-ratio` / container width before scripts load:
  - `leaderboard`: `min-h-[90px]` desktop / `min-h-[100px]` mobile
  - `rectangle`: `min-h-[250px]`
  - `sidebar-sticky`: `min-h-[600px]` inside a sticky desktop rail (`sticky top-6`)
- **Feature-Flagged Ad Injection:** When `siteConfig.adsEnabled === false`, render subtle labeled layout placeholders matching exact production dimensions; never load external AdSense or Grow.me scripts in dev/test builds.
- **Above-the-Fold Priority:** On both `375px` mobile and `1440px` desktop viewports, the primary calculator inputs and headline MUST be immediately usable without scrolling past a giant hero banner. Never stack two ad slots back-to-back.
- **Core Web Vitals Budget:** Keep calculator islands lightweight, use `tabular-nums` on all currency outputs so numbers never jitter horizontally as sliders move, and avoid blocking web fonts (use system font stack or `font-display: swap` with metric-matched fallback).

---

## 6. YMYL Trust, Editorial & Accessibility Standards

- **Visual Tone:** Authoritative US fintech palette — `#F8FAFC` background, `#0F172A` navy primary, `#059669` emerald for net gains/savings, `#D97706` amber for tax/eligibility warnings.
- **Mandatory Disclosures:** Every calculator page MUST include `SourceCitation.astro` linking to `/methodology/` and stating:
  1. Primary government source(s) used (IRS Rev. Proc., Schedule 1-A, CMS/SSA release, state revenue agency).
  2. Which taxes are excluded (e.g., FICA still applies to OBBBA deductions; municipal/city taxes excluded from state paycheck estimates).
  3. Clear "Educational estimate only — not certified tax or legal advice" notice.
- **Accessibility:** Every numeric input, toggle, select, and tab MUST have an explicit `<label>` or `aria-label`, keyboard navigation support, and clear focus rings.

---

## 7. Strict TDD & Phase Verification Protocol

You MUST execute `PROJECT_PLAN.md` **one phase at a time**. NEVER begin Phase N+1 until Phase N passes every verification gate and the user explicitly approves advancing.

### Test-Driven Development Workflow (Mandatory for Phase 2+)
1. **Red First:** Write all 12 Golden Test Vectors first (7 Federal/OBBBA/SSA vectors from `FINANCIAL_SPEC.md` + 5 State Tax vectors from `STATE_TAX_SPEC.md`) plus boundary/zero/negative-input tests in `tests/`.
2. **Green Second:** Implement `src/data/` and `src/lib/calculators/` until `npx vitest run` achieves **100% pass with exact cent-level (`toBeCloseTo(expected, 2)`) accuracy**.
3. **Never Alter Golden Tests to Make Code Pass:** If a Golden Test fails, fix the implementation—never weaken or edit the expected assertion unless the user provides a newer official government citation.

### Required Commands Before Reporting Any Phase Complete
Run and show actual output for every applicable command:
1. `npx vitest run` — 100% tests passing, 0 skipped.
2. `npx astro check` — 0 TypeScript or Astro template errors.
3. `npm run build` — Clean static build in `dist/`, verifying `dist/sitemap-index.xml` and generated programmatic page counts.
4. **Duplicate SEO Audit (Phase 5+):** Confirm zero duplicate `<title>` or `<meta name="description">` tags across `dist/**/*.html`.

---

## 8. Hard Prohibitions (Never Do This)

- NEVER invent or round off IRS, CMS, SSA, or state tax brackets.
- NEVER put years inside URL routes.
- NEVER put financial formulas inside React components.
- NEVER ship an `AdSlot` without reserved `min-height` dimensions.
- NEVER remove or soften compliance warning banners (`flsaWarningBanner`, SSTB disqualifications, MFS exclusions, or FICA disclaimers).
- NEVER introduce backend APIs, paid SaaS dependencies, or unnecessary third-party npm packages.