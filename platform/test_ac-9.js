// AC-9: Refund Processing
// Refund amount sent to payment provider, testable

const { expect } = require('chai');
const { processRefund } = require('../../../src/refunds');
const { mockPaymentProvider } = require('../../../src/payments');

describe('AC-9: Refund Processing', () => {
  beforeEach(() => {
    mockPaymentProvider.reset();
  });

  it('should send refund amount to provider', async () => {
    const refundAmount = 35000;
    await processRefund(refundAmount);
    expect(mockPaymentProvider.lastAmount).to.equal(refundAmount);
  });

  it('should handle provider success', async () => {
    mockPaymentProvider.success = true;
    const result = await processRefund(35000);
    expect(result).to.be.true;
  });

  it('should handle provider failure', async () => {
    mockPaymentProvider.success = false;
    await expect(processRefund(35000)).to.be.rejectedWith('Refund failed');
  });
});
