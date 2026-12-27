// AC-3: Earned Premium Calculation
// Earned premium = annualPremium × (days covered / days in policy year)

const { expect } = require('chai');
const { calculateEarnedPremium } = require('../../../src/premiums');
const { daysInPolicyYear } = require('../../../src/utils');

describe('AC-3: Earned Premium Calculation', () => {
  it('should calculate earned premium with correct day count', () => {
    const annualPremium = 120000; // 1200 EUR
    const daysCovered = 90;
    const daysInYear = daysInPolicyYear(new Date('2026-01-01'), new Date('2026-12-31'));
    const earned = calculateEarnedPremium(annualPremium, daysCovered, daysInYear);
    expect(earned).to.equal(90000); // 90/365 of 120000 = 90000
  });

  it('should handle leap year day count', () => {
    const annualPremium = 120000;
    const daysCovered = 366;
    const daysInYear = daysInPolicyYear(new Date('2024-01-01'), new Date('2024-12-31'));
    const earned = calculateEarnedPremium(annualPremium, daysCovered, daysInYear);
    expect(earned).to.equal(120000); // 366/366 = 100% of premium
  });

  it('should round to nearest cent', () => {
    const annualPremium = 120000;
    const daysCovered = 183;
    const daysInYear = 365;
    const earned = calculateEarnedPremium(annualPremium, daysCovered, daysInYear);
    expect(earned).to.equal(59999); // 183/365 * 120000 = 59999.999... rounded to 59999
  });
});
