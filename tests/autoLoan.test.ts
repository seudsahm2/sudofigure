import { describe, it, expect } from 'vitest';
import { calculateAutoLoanTaxSavings } from '../src/lib/calculators/autoLoan';

describe('Auto Loan Amortization & IRC § 163(h)(4) Tax Savings Engine', () => {
  it('computes 5-year amortization schedule and Year-1 tax savings accurately', () => {
    const res = calculateAutoLoanTaxSavings({
      loanAmount: 40000,
      aprPercent: 6.5,
      termMonths: 60,
      filingStatus: 'single',
      taxYear: 2027,
      magi: 80000,
    });

    expect(res.monthlyPayment).toBeCloseTo(782.65, 2);
    expect(res.year1InterestPaid).toBeGreaterThan(2300);
    expect(res.year1InterestPaid).toBeLessThan(2500);
    expect(res.eligibleDeduction).toBeCloseTo(res.year1InterestPaid, 2);
    expect(res.federalTaxSavings).toBeGreaterThan(500);
    expect(res.schedule).toHaveLength(5);
    expect(res.schedule[4].endingBalance).toBeCloseTo(0, 2);
  });

  it('flags MAGI phaseout range ($100,001–$149,999 Single) and $0 when gates fail', () => {
    const phaseout = calculateAutoLoanTaxSavings({
      loanAmount: 50000,
      aprPercent: 7.0,
      termMonths: 60,
      filingStatus: 'single',
      taxYear: 2027,
      magi: 110000,
    });
    expect(phaseout.inPhaseoutRange).toBe(true);
    expect(phaseout.eligibleDeduction).toBeLessThan(phaseout.year1InterestPaid);

    const disqualified = calculateAutoLoanTaxSavings({
      loanAmount: 50000,
      aprPercent: 7.0,
      termMonths: 60,
      filingStatus: 'single',
      taxYear: 2027,
      magi: 70000,
      meetsVehicleAndLoanGates: false,
    });
    expect(disqualified.eligibleDeduction).toBe(0);
    expect(disqualified.federalTaxSavings).toBe(0);
  });
});
