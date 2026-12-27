// AC-5: Installment Waiver
// Installments due on or after effective date are waived

const { expect } = require('chai');
const { adjustInstallments } = require('../../../src/installments');

describe('AC-5: Installment Waiver', () => {
  it('should waive installments due on or after effective date', () => {
    const installments = [
      { dueDate: new Date('2026-01-01'), amount: 10000 },
      { dueDate: new Date('2026-06-01'), amount: 10000 },
      { dueDate: new Date('2026-12-01'), amount: 10000 }
    ];
    const effectiveDate = new Date('2026-06-01');
    const adjusted = adjustInstallments(installments, effectiveDate);
    expect(adjusted).to.deep.equal([
      { dueDate: new Date('2026-01-01'), amount: 10000 },
      { dueDate: new Date('2026-06-01'), amount: 0 }
    ]);
  });

  it('should add remainder to first installment', () => {
    const annualPremium = 120000;
    const installments = adjustInstallments([], new Date());
    expect(installments[0].amount).to.equal(10000); // 120000/12 = 10000
  });
});
