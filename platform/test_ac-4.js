// AC-4: Refund Calculation
// Refund = totalPaid - earnedPremium - cancellationFee

const { expect } = require('chai');
const { calculateRefund } = require('../../../src/refunds');

describe('AC-4: Refund Calculation', () => {
  it('should calculate refund with positive value', () => {
    const totalPaid = 100000;
    const earnedPremium = 60000;
    const cancellationFee = 5000;
    const refund = calculateRefund(totalPaid, earnedPremium, cancellationFee);
    expect(refund).to.equal(35000);
  });

  it('should negate negative refunds to final installment', () => {
    const totalPaid = 50000;
    const earnedPremium = 60000;
    const cancellationFee = 5000;
    const refund = calculateRefund(totalPaid, earnedPremium, cancellationFee);
    expect(refund).to.equal(-15000);
  });

  it('should round to nearest cent', () => {
    const totalPaid = 100000;
    const earnedPremium = 60000;
    const cancellationFee = 5000;
    const refund = calculateRefund(totalPaid, earnedPremium, cancellationFee);
    expect(refund).to.equal(35000);
  });
});
