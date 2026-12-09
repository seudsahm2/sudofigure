export interface QuickToolLink {
  title: string;
  shortTitle: string;
  href: string;
  description: string;
  badge?: string;
  category: 'trending-2027' | 'evergreen';
}

export const siteConfig = {
  siteName: 'ClearPayCalc',
  siteTagline: 'Verified US Paycheck, Tax & Benefit Calculators',
  siteUrl: 'https://sudofigure.pages.dev',
  defaultTaxYear: 2027 as const,
  contactEmail: 'hello@clearpaycalc.com',

  /** Feature flag: keeps clean CLS-locked wireframe placeholders in dev/test; flip to true in production */
  adsEnabled: false,
  adsenseClientId: '',
  growScriptSiteId: '',
  cloudflareAnalyticsToken: '',

  /** Primary navigation & Quick Tools rail */
  quickTools: [
    {
      title: '2027 Minimum Wage Paycheck Calculator',
      shortTitle: '2027 Minimum Wage',
      href: '/minimum-wage-calculator/',
      description: 'Compare 2026 vs. 2027 net take-home pay across all 16 states raising minimum wage Jan 1, 2027.',
      badge: '16 States',
      category: 'trending-2027',
    },
    {
      title: 'No Tax on Overtime & Tips Calculator',
      shortTitle: 'Overtime & Tips Tax',
      href: '/overtime-tax-calculator/',
      description: 'Calculate Schedule 1-A OBBBA federal tax savings for qualified overtime (Code TT) and tips (Code TP).',
      badge: 'OBBBA',
      category: 'trending-2027',
    },
    {
      title: '2027 Social Security COLA & Part B Calculator',
      shortTitle: '2027 Social Security COLA',
      href: '/social-security-cola-calculator/',
      description: 'See your true net 2027 monthly deposit after the 3.6% COLA, $209.40 Part B premium, and 2025 MAGI IRMAA.',
      badge: '3.6% COLA',
      category: 'trending-2027',
    },
    {
      title: 'Car Loan Interest Tax Deduction Calculator',
      shortTitle: 'Car Loan Interest Tax',
      href: '/auto-loan-interest-deduction-calculator/',
      description: 'Estimate your IRC § 163(h)(4) deduction up to $10,000 on qualifying new US-assembled personal vehicles.',
      badge: 'OBBBA',
      category: 'trending-2027',
    },
    {
      title: 'Hourly to Salary Paycheck Calculator',
      shortTitle: 'Hourly to Salary',
      href: '/hourly-to-salary-calculator/',
      description: 'Convert hourly wages to annual salary with unpaid time off, overtime, and federal/FICA take-home estimates.',
      badge: 'Evergreen',
      category: 'evergreen',
    },
  ] satisfies QuickToolLink[],
} as const;
