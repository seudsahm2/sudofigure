import { describe, it, expect } from 'vitest';
import { calculateHourlyToSalary } from '../src/lib/calculators/hourlyToSalary';

describe('Hourly to Salary Paycheck Engine', () => {
  it('converts $30/hr at 40 hrs/wk and 52 weeks to $62,400 gross', () => {
    const res = calculateHourlyToSalary({
      mode: 'hourly_to_salary',
      hourlyRate: 30,
      annualSalaryInput: 0,
      hoursPerWeek: 40,
      unpaidWeeksOff: 0,
      overtimeHoursPerWeek: 0,
      filingStatus: 'single',
      taxYear: 2027,
    });

    expect(res.annualGross).toBeCloseTo(62400, 2);
    expect(res.monthlyGross).toBeCloseTo(5200, 2);
    expect(res.biweeklyGross).toBeCloseTo(2400, 2);
    expect(res.weeklyGross).toBeCloseTo(1200, 2);
    expect(res.annualNet).toBeLessThan(res.annualGross);
  });

  it('converts $104,000 annual salary at 40 hrs/wk and 2 unpaid weeks off to $52.00/hr', () => {
    const res = calculateHourlyToSalary({
      mode: 'salary_to_hourly',
      hourlyRate: 0,
      annualSalaryInput: 104000,
      hoursPerWeek: 40,
      unpaidWeeksOff: 2,
      overtimeHoursPerWeek: 0,
      filingStatus: 'mfj',
      taxYear: 2027,
    });

    // 50 paid weeks * 40 hrs = 2,000 hrs -> $104,000 / 2,000 = $52.00/hr
    expect(res.effectiveHourlyRate).toBeCloseTo(52, 2);
    expect(res.annualGross).toBeCloseTo(104000, 2);
  });

  it('adds 1.5x overtime pay accurately when overtimeHoursPerWeek > 0', () => {
    const res = calculateHourlyToSalary({
      mode: 'hourly_to_salary',
      hourlyRate: 20,
      annualSalaryInput: 0,
      hoursPerWeek: 40,
      unpaidWeeksOff: 0,
      overtimeHoursPerWeek: 5,
      filingStatus: 'single',
      taxYear: 2027,
    });

    // Regular: $20 * 40 * 52 = $41,600; OT: $30 * 5 * 52 = $7,800; Total = $49,400
    expect(res.regularAnnualPay).toBeCloseTo(41600, 2);
    expect(res.overtimeAnnualPay).toBeCloseTo(7800, 2);
    expect(res.annualGross).toBeCloseTo(49400, 2);
  });
});
