import { describe, it, expect } from 'vitest';
import { MIN_WAGE_STATES } from '../src/data/min-wage-2027';
import { calculateMinWagePaycheckComparison } from '../src/lib/calculators/minWagePaycheck';

describe('2026 vs. 2027 Minimum Wage Paycheck Delta Engine (All 16 States)', () => {
  it('validates all 16 Jan 1, 2027 increase states in MIN_WAGE_STATES', () => {
    expect(MIN_WAGE_STATES).toHaveLength(16);
  });

  it('computes Michigan 2026 ($13.73) vs. 2027 ($15.00) full-time biweekly net raise', () => {
    const result = calculateMinWagePaycheckComparison({
      stateCode: 'MI',
      hoursPerWeek: 40,
      payFrequency: 'biweekly',
      filingStatus: 'single',
    });

    expect(result.hourlyRaise).toBeCloseTo(1.27, 2);
    expect(result.year2026.annualGross).toBeCloseTo(28558.4, 2);
    expect(result.year2027.annualGross).toBeCloseTo(31200.0, 2);
    expect(result.annualGrossDelta).toBeCloseTo(2641.6, 2);
    expect(result.annualNetDelta).toBeGreaterThan(1900);
    expect(result.monthlyNetDelta).toBeCloseTo(result.annualNetDelta / 12, 2);
    expect(result.perPaycheckNetDelta).toBeCloseTo(result.annualNetDelta / 26, 2);
  });

  it('computes Washington 2027 ($17.73) with $0 state income tax but WA PFML + WA Cares levies', () => {
    const result = calculateMinWagePaycheckComparison({
      stateCode: 'WA',
      hoursPerWeek: 40,
      payFrequency: 'monthly',
      filingStatus: 'single',
    });

    expect(result.year2027.stateIncomeTax).toBe(0);
    expect(result.year2027.statePayrollLevies).toBeGreaterThan(500);
    expect(result.year2027.annualNet).toBeLessThan(result.year2027.annualGross);
  });

  it('handles tipped vs. no-tip-credit states accurately (CT flat $6.38 vs. CA $17.40)', () => {
    const ctTipped = calculateMinWagePaycheckComparison({
      stateCode: 'CT',
      hoursPerWeek: 40,
      payFrequency: 'weekly',
      filingStatus: 'single',
      isTipped: true,
    });
    expect(ctTipped.hourlyRaise).toBe(0);
    expect(ctTipped.year2027.hourlyRate).toBe(6.38);

    const caTipped = calculateMinWagePaycheckComparison({
      stateCode: 'CA',
      hoursPerWeek: 40,
      payFrequency: 'weekly',
      filingStatus: 'single',
      isTipped: true,
    });
    expect(caTipped.hourlyRaise).toBeCloseTo(0.5, 2);
    expect(caTipped.year2027.hourlyRate).toBe(17.4);
  });

  it('returns $0 taxes and $0 net pay when hoursPerWeek is 0', () => {
    const zero = calculateMinWagePaycheckComparison({
      stateCode: 'OH',
      hoursPerWeek: 0,
      payFrequency: 'biweekly',
      filingStatus: 'single',
    });

    expect(zero.year2027.annualGross).toBe(0);
    expect(zero.year2027.totalTaxes).toBe(0);
    expect(zero.year2027.annualNet).toBe(0);
  });
});
