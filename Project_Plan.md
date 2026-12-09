[12/9/2026 8:29 AM] seud: 1. Recommended Tech Stack (Built for Ad Revenue & Programmatic SEO)
For a 100% ad-funded US finance calculator hub, your stack must maximize Google Core Web Vitals (ad scripts slow pages down, so your base site must be ultra-light), handle Programmatic SEO cleanly, and keep hosting at $0/month even at 1,000,000+ monthly pageviews.

2. Project & Domain Name Selection
Choose a short, trustworthy .com that sounds like an authoritative US personal finance utility—not a generic tool dump. Register one of these (or a close available variation):
ClearPayCalc.com (Top Pick — clean, authoritative, covers paychecks, minimum wage, overtime, tips, Social Security, and taxes)
TrueTakeHome.com (High click-through rate on Google for salary, paycheck, and net-check queries)
PayRuleCalc.com (Great fit for law-driven waves like OBBBA tax rules, minimum wage laws, and student loan rules)
NetCheckHub.com (Works smoothly across both worker paychecks and Social Security net checks)
USPayMath.com (Explicitly signals US focus to Tier-1 searchers)
CalcMyPaycheck.com (Exact-match keyword clarity for paycheck & overtime searches)
The blueprint below uses ClearPayCalc as the working project name, centralized in a single src/config/site.ts file so you can swap your purchased .com in 10 seconds.
3. Master Multi-Phase Build Plan for Antigravity
Copy everything below into a file named PROJECT_PLAN.md in your new Antigravity workspace, then instruct Antigravity to execute one phase at a time, verifying every gate before moving to the next phase.
# ClearPayCalc — Master Architecture & Multi-Phase Build Specification

## 0. Global Engineering Rules (Strictly Enforced Across All Phases)
1. **100% Static & Client-Side:** Configure Astro with `output: 'static'`. Zero backend servers, zero databases, zero external API calls at runtime. All calculations execute deterministically in the browser.
2. **Strict Separation of Concerns:** All financial math MUST live in pure, side-effect-free TypeScript modules under `src/lib/calculators/`. React components handle UI state only—never put tax/paycheck formulas directly inside JSX.
3. **Test-Driven Financial Accuracy:** Every formula in `src/lib/calculators/` MUST have a corresponding Vitest test suite in `tests/` covering standard cases, bracket boundaries, and phaseout edge cases. Never advance phases with failing tests.
4. **Evergreen URL Discipline:** NEVER include years (e.g., `2026` or `2027`) inside URL slugs. Put years in page `<title>`, `<h1>`, and data files only so URLs retain SEO authority every year (e.g., `/minimum-wage-calculator/california/`, NOT `/2027-california-minimum-wage/`).
5. **Ad-Revenue & CLS Protection:** Every ad container (`AdSlot.astro`) MUST reserve fixed minimum dimensions (`min-h-[90px]`, `min-h-[250px]`, `min-h-[600px]`) to guarantee Cumulative Layout Shift (CLS) stays under 0.05 when AdSense or Journey by Mediavine scripts inject ads.
6. **YMYL Finance Trust Design:** Use a calm, authoritative US fintech aesthetic—clean white/slate backgrounds (`#F8FAFC`), deep navy primary (`#0F172A`), trustworthy emerald accents (`#059669`) for net gains, crisp tabular numerals (`tabular-nums`) for all currency outputs, and clear "Estimate / Source Cited" disclaimers below every calculator.
7. **Zero Bloated Dependencies:** Do not install heavy UI kits (MUI, Chakra) or heavy chart libraries. Use Tailwind CSS + clean native HTML inputs + lightweight semantic SVG/CSS progress bars.
Target Repository Structure
clearpaycalc/
├── astro.config.mjs
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── public/
│   ├── _headers                    # Cloudflare Pages caching & security headers
│   ├── robots.txt
│   ├── ads.txt                     # Placeholder for AdSense / Mediavine lines
│   └── favicon.svg
[12/9/2026 8:29 AM] seud: ├── src/
│   ├── config/
│   │   └── site.ts                 # Brand name, domain, AdSense ID, Grow.me toggle
│   ├── data/
│   │   ├── schemas.ts              # Zod schemas for all financial datasets
│   │   ├── federal-tax-2027.ts     # Verified IRS Rev. Proc. 2026-35 brackets & deductions
│   │   ├── obbba-rules.ts          # Verified Overtime, Tips & Auto Loan Interest caps
│   │   ├── social-security-2027.ts # Verified 3.6% COLA, $209.40 Part B & IRMAA tiers
│   │   ├── min-wage-2027.ts        # All 16 Jan-1-2027 increase states + tax metadata
│   │   └── overtime-roles.ts       # 20 high-search US hourly/tipped job profiles
│   ├── lib/
│   │   ├── format.ts               # USD currency, percent, and query-param helpers
│   │   └── calculators/
│   │       ├── federalTax.ts       # Progressive bracket & FICA tax engine
│   │       ├── minWagePaycheck.ts  # 2026 vs 2027 net paycheck delta engine
│   │       ├── socialSecurity.ts   # 2027 COLA vs Medicare Part B / IRMAA engine
│   │       └── obbbaDeductions.ts  # Overtime, Tips & Auto Loan Interest savings engine
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.astro
│   │   │   ├── Footer.astro
│   │   │   ├── Breadcrumbs.astro
│   │   │   └── AdSlot.astro        # CLS-locked placeholder/live ad component
│   │   ├── seo/
│   │   │   ├── BaseHead.astro      # Canonical, OpenGraph, meta tags
│   │   │   └── SchemaOrg.astro     # WebApplication, FAQPage & BreadcrumbList JSON-LD
│   │   ├── ui/
│   │   │   ├── RelatedCalculators.astro
│   │   │   └── SourceCitation.astro
│   │   └── calculators/            # React Islands (hydrated via client:load)
│   │       ├── MinWageCalculator.tsx
│   │       ├── SocialSecurityCalculator.tsx
│   │       ├── OvertimeTipsCalculator.tsx
│   │       ├── AutoLoanTaxCalculator.tsx
│   │       └── HourlyToSalaryCalculator.tsx
│   ├── layouts/
│   │   ├── BaseLayout.astro
│   │   └── CalculatorLayout.astro  # 2-column desktop layout (tool + sticky 300x600 ad rail)
│   └── pages/
│       ├── index.astro
│       ├── minimum-wage-calculator/
│       │   ├── index.astro         # National 2027 comparison hub + 16-state table
│       │   └── [state].astro       # 16 programmatic state pages
│       ├── social-security-cola-calculator/
│       │   └── index.astro
│       ├── overtime-tax-calculator/
│       │   ├── index.astro         # Main No Tax on Overtime & Tips calculator
│       │   └── [role].astro        # 20 programmatic US job pages
│       ├── auto-loan-interest-deduction-calculator/
│       │   └── index.astro
│       ├── hourly-to-salary-calculator/
│       │   └── index.astro         # Evergreen 365-day anchor tool
│       ├── about.astro
│       ├── methodology.astro
│       ├── privacy-policy.astro
│       ├── disclaimer.astro
│       └── contact.astro
└── tests/
    ├── federalTax.test.ts
    ├── minWagePaycheck.test.ts
    ├── socialSecurity.test.ts
    └── obbbaDeductions.test.ts
Phase 1: Project Scaffolding, Design System & Ad-Safe Layout
Objective: Bootstrap a clean Astro 5 + React + TypeScript + Tailwind CSS project with strict SEO primitives and CLS-proof ad containers.
Tasks for Antigravity:
Initialize Astro (static output), add @astrojs/react, @astrojs/tailwind (or Tailwind v4 Vite plugin), @astrojs/sitemap, zod, and vitest.
Create src/config/site.ts containing siteName, siteUrl, defaultTaxYear: 2027, adsEnabled: false (feature flag so clean wireframe placeholders show in dev and live AdSense slots activate with one boolean), adsenseClientId, and growScriptSiteId.
Build BaseLayout.astro and CalculatorLayout.astro:
Desktop layout: max-width 1200px container, 8-column main content area (calculator card immediately above the fold) + 4-column sticky right sidebar (top-6) housing a 300x600 ad slot and a "Quick Tools" box.
[12/9/2026 8:29 AM] seud: Mobile layout: single column, calculator inputs immediately visible within the first viewport, 320x100 reserved slot above the results/explanation section.
Build AdSlot.astro with explicit fixed min-height per slot type (leaderboard: 90px desktop / 100px mobile; rectangle: 250px; sidebar-sticky: 600px) and clean subtle styling when adsEnabled: false.
Build BaseHead.astro (strict canonical URL, responsive viewport, Inter/system font stack with zero font layout shift) and SchemaOrg.astro (typed JSON-LD generator for WebApplication, FAQPage, and BreadcrumbList).
Verification Gate: npm run build succeeds with zero TypeScript errors; homepage renders cleanly on 375px mobile and 1440px desktop viewports with zero horizontal overflow.
Phase 2: Verified 2026/2027 Data Layer & Pure Calculation Engines (TDD)
Objective: Encode verified official IRS, CMS, and State Labor Department data into Zod-validated files and build 100% unit-tested TypeScript math engines.
Verified Official Data to Encode in src/data/:
federal-tax-2027.ts (IRS Rev. Proc. 2026-35):
2027 Standard Deduction: Single / MFS $16,600, Married Filing Jointly $33,200, Head of Household $24,925.
2027 Single Brackets: 10% ($0–$12,800), 12% ($12,801–$52,025), 22% ($52,026–$109,125), 24% ($109,126–$208,325), 32% ($208,326–$264,550), 35% ($264,551–$661,375), 37% (>$661,375).
2027 MFJ Brackets: 10% ($0–$25,600), 12% ($25,601–$104,050), 22% ($104,051–$218,250), 24% ($218,251–$416,650), 32% ($416,651–$529,100), 35% ($529,101–$793,650), 37% (>$793,650).
2027 Head of Household Brackets: 10% ($0–$18,250), 12% ($18,251–$69,650), 22% ($69,651–$109,100), 24% ($109,101–$208,300), 32% ($208,301–$264,550), 35% ($264,551–$661,350), 37% (>$661,350).
FICA: Social Security 6.2% (up to wage base cap), Medicare 1.45% (+ 0.9% Additional Medicare over $200k single / $250k MFJ).
social-security-2027.ts (CMS Nov 2026 Official Release):
2027 COLA Rate: 3.6%.
2027 Medicare Part B Standard Premium: $209.40/month (up $6.50 from $202.90 in 2026); annual Part B deductible $292 (up from $283).
2027 IRMAA Surcharge Brackets: Single $112,000–$141,000 ($293.10/mo total), $141,000–$177,000 ($418.80/mo total), scaling up to $711.80/mo at $500,000+ single / $750,000+ MFJ.
min-wage-2027.ts (16 States Increasing Jan 1, 2027):
Encode all 16 states with exact Jan 1, 2027 rates, tipped rates where applicable, state income tax model (flat/progressive/none), and slug:
Arizona ($15.65 / $12.65 tipped), California ($17.40), Colorado ($15.71 / $12.69 tipped), Connecticut ($17.48), Maine ($15.70 / $7.85 tipped), Michigan ($15.00 / $6.30 tipped), Minnesota ($11.87), Montana ($11.20), Nebraska ($15.26), New Jersey ($16.48 large employer / $6.61 tipped), Ohio ($11.40 / $5.70 tipped), Rhode Island ($17.00), South Dakota ($12.30 / $6.15 tipped), Vermont ($14.91 / $7.46 tipped), Virginia ($13.75), Washington ($17.73).
obbba-rules.ts (IRS Working Families Tax Cuts / OBBBA):
No Tax on Overtime (Sec. 70202): Isolates the FLSA premium half-time portion (total1_5xOvertimePay / 3), capped at $12,500 Single / $25,000 MFJ; phases out above $150,000 Single / $300,000 MFJ MAGI.
No Tax on Tips (Sec. 70201): Up to $25,000 qualified tips; phases out above $150,000 Single / $300,000 MFJ MAGI.
No Tax on Car Loan Interest (Sec. 70203): Up to $10,000 annual interest on loans originated after Dec 31, 2024 for personal-use new vehicles under 14,000 lbs GVWR; phases out above $100,000 Single / $200,000 MFJ MAGI.
Tasks for Antigravity:
Create Zod validation schemas in src/data/schemas.ts and validate all datasets on import.
Implement pure engines in src/lib/calculators/: federalTax.ts, minWagePaycheck.ts, socialSecurity.ts, obbbaDeductions.ts.
Write unit tests in tests/ testing at least 25 distinct scenarios (e.g., standard paycheck, Washington 0% state tax vs. California progressive tax, Social Security Hold-Harmless boundary, IRMAA jump, OBBBA overtime cap hit, MAGI phaseout reduction, zero-income edge cases).
[12/9/2026 8:29 AM] seud: Verification Gate: npx vitest run passes 100% of unit tests with zero warnings.
Phase 3: Wave 1 Interactive React Calculators (Target Peak: Jan–Feb 2027)
Objective: Build polished, instant-feedback React calculators designed for high session duration and shareability.
Tasks for Antigravity:
MinWageCalculator.tsx:
Props: optional defaultStateSlug (so /minimum-wage-calculator/california/ boots pre-configured for California).
Inputs: State selector, Hourly Wage (defaults to state's Jan 1, 2027 rate, editable), Hours/Week (40 default), Pay Frequency (Weekly, Biweekly, Semi-Monthly, Monthly), Filing Status, Optional Tipped Worker toggle.
Outputs: Large primary KPI card (Estimated Net Take-Home Pay per Paycheck + Annual Take-Home), a 2026 vs. 2027 Raise Comparison Badge (showing exact extra net dollars per month), visual horizontal breakdown bar (Net Pay vs. Federal Tax vs. FICA vs. State Tax), and a "Copy Shareable Result Link" button that encodes inputs into URL query parameters (?state=mi&hours=40&freq=biweekly).
SocialSecurityCalculator.tsx:
Inputs: Current 2026 Monthly Gross Social Security Benefit (slider + numeric input, default $2,095), "Deduct Medicare Part B from Check?" toggle (default ON), Filing Status & Estimated MAGI (to automatically apply 2027 IRMAA brackets if applicable).
Outputs: New Jan 2027 Gross Check (+3.6%), 2027 Medicare Part B Deduction (-$209.40 or IRMAA tier), True Net Monthly Deposit, and Actual Net Monthly Dollar Increase (clearly showing how much of the 3.6% COLA was absorbed by the $6.50 Part B increase).
HourlyToSalaryCalculator.tsx: (Evergreen 365-day anchor tool)
Converts hourly <-> annual salary with unpaid vacation weeks, overtime hours toggle, and federal/FICA take-home estimate.
Verification Gate: All inputs update outputs instantaneously (zero submit-button friction), URL query params hydrate state accurately on reload, and all keyboard/ARIA accessibility labels pass audit.
Phase 4: Wave 2 OBBBA Tax Savings Calculators (Target Peak: Jan–Apr 2027)
Objective: Capture massive Q1 2027 US tax-filing search traffic with interactive calculators for the newly effective deductions.
Tasks for Antigravity:
OvertimeTipsCalculator.tsx:
Props: optional defaultRoleSlug (pre-fills realistic base hourly rate, weekly overtime hours, or weekly tips for programmatic job pages).
Mode Tabs: Overtime Deduction, Tips Deduction, or Combined.
Smart UX Feature: For Overtime, let users toggle between "I know my total 1.5x overtime pay" (calculator automatically extracts the deductible 1/3 premium portion and explains why in plain English) OR "I have my W-2 Box 12 Code TT amount".
Outputs: Qualified Deduction Amount (respecting $12,500/$25,000 caps and MAGI phaseout), Marginal Tax Bracket Before vs. After, and Estimated Federal Tax Refund / Savings (clearly noting that FICA and state taxes may still apply).
AutoLoanTaxCalculator.tsx:
Inputs: Loan Amount, APR (%), Loan Term (months), Filing Status, Estimated MAGI, plus quick eligibility checklist toggles (Loan originated after Dec 31, 2024; personal-use new vehicle under 14,000 lbs GVWR).
Outputs: Year-1 Interest Paid (computed via standard monthly amortization loop), Eligible Deduction (capped at $10,000 with $100k/$200k MAGI phaseout), and Estimated Federal Tax Savings + 5-year interest schedule table.
Verification Gate: All OBBBA edge cases match Vitest unit tests; clear visual warning appears when a user's MAGI enters the phaseout range.
Phase 5: Programmatic SEO Engine (40+ High-Intent Landing Pages)
Objective: Multiply organic US Google entry points using Astro getStaticPaths() while keeping every page genuinely useful and avoiding thin/duplicate content penalties.
Tasks for Antigravity:
State Minimum Wage Pages (/minimum-wage-calculator/[state]/):
Generate 16 static pages for the Jan 1, 2027 increase states (california, washington, michigan, connecticut, rhode-island, new-jersey, colorado, maine, arizona, nebraska, vermont, virginia, south-dakota, mn, ohio, montana).
[12/9/2026 8:29 AM] seud: Each page must include: State-specific H1 (California Minimum Wage Paycheck Calculator (2027 Rate: $17.40/hr)), pre-loaded MinWageCalculator, a static HTML Weekly / Biweekly / Monthly / Annual Paycheck Reference Table (for 20h, 30h, 40h, and 45h weeks—Google loves ranking these tables in Featured Snippets!), state-specific tipped/tax summary, 4 unique state FAQs with FAQPage JSON-LD, and internal links to neighboring states + the Overtime Tax Calculator.
Role-Specific Overtime & Tips Pages (/overtime-tax-calculator/[role]/):
Generate 20 static pages targeting high-volume US worker searches: registered-nurse, warehouse-worker, restaurant-server, bartender, police-officer, firefighter, electrician, truck-driver, construction-worker, delivery-driver, hairstylist, hotel-housekeeper, barista, factory-worker, paramedic-emt, retail-supervisor, mechanic, plumber, cnc-machinist, security-guard.
Each page boots OvertimeTipsCalculator with realistic US baseline hourly wage, typical weekly OT/tips, a role-specific worked example breakdown, and FAQPage JSON-LD.
Hub Pages & Internal Cross-Linking:
Build /index.astro (clean category grid highlighting "Trending 2027 Tools" first, then "Evergreen Paycheck Tools").
Build /minimum-wage-calculator/index.astro featuring a sortable comparison table of all 16 states linking out to each state page.
Place RelatedCalculators.astro immediately below every calculator result card so users click 2–3 tools per visit (multiplying ad RPM).
Verification Gate: npm run build outputs 40+ static HTML pages in dist/; dist/sitemap-index.xml lists every canonical URL; zero duplicate <title> or <meta name="description"> tags across the entire build.
Phase 6: YMYL Trust, E-E-A-T & AdSense / Mediavine Compliance Layer
Objective: Guarantee fast Google AdSense approval on Day 1 and prepare the site for Journey by Mediavine (Grow.me) verification.
Tasks for Antigravity:
Create high-trust editorial & legal pages linked cleanly in the footer:
/methodology/ — Explicitly documents formulas and cites primary government sources (IRS Rev. Proc. 2026-35, IRS Working Families Tax Cuts guidance, CMS 2027 Medicare Fact Sheet, US Department of Labor Wage and Hour Division).
/about/ — Explains ClearPayCalc's mission (fast, zero-signup, privacy-first client-side calculators).
/privacy-policy/ — Includes required Google AdSense & Mediavine/Grow third-party cookie and personalized advertising disclosures + CCPA/GDPR language.
/disclaimer/ — Clear financial/tax estimation disclaimer ("Informational estimates only, not certified tax or legal advice").
/contact/ — Clean contact email / static feedback instructions.
Configure public/robots.txt pointing to the sitemap URL, and create public/ads.txt ready for your AdSense publisher ID.
Add conditional script injection in BaseHead.astro for Google AdSense (adsenseClientId), Mediavine Grow (growScriptSiteId), and Cloudflare Web Analytics so activating monetization requires editing only src/config/site.ts.
Verification Gate: Zero broken internal links; all legal/trust pages render with complete metadata and clear navigation.
Phase 7: Performance Hardening, QA & Cloudflare Pages Deployment
Objective: Ship a sub-second global static site ready for Google Search Console indexing and AdSense review.
Tasks for Antigravity:
Create public/_headers with strict Cloudflare Pages caching (/_astro/* immutable 1-year cache) and security headers (X-Content-Type-Options: nosniff, Referrer-Policy: strict-origin-when-cross-origin).
Run production build (npm run build) and local preview (npm run preview).
Audit built HTML/JS bundle sizes: confirm non-calculator pages ship 0 KB JS and calculator pages ship minimal React hydration payloads.
Provide exact deployment commands/settings for connecting the GitHub repo to Cloudflare Pages (Build command: npm run build, Build output directory: dist, Node version 22).
[12/9/2026 8:29 AM] seud: Verification Gate:
npx vitest run — 100% pass.
npm run build — 0 errors.
Lighthouse Mobile Audit on 3 representative pages (/, /minimum-wage-calculator/california/, /overtime-tax-calculator/registered-nurse/): Performance 95+, SEO 100, Accessibility 95+, CLS under 0.05.