// Test: AC-9 - Refund Processing
// Ensure refund amount is sent to payment provider
const { expect } = require('chai');
const { processRefund } = require('../../../src/refunds');
const { createMockPaymentProvider } = require('../../../src/providers');

describe('AC-9: Refund Processing', () => {
  it('should send refund amount to payment provider', async () => {
    const provider = createMockPaymentProvider();
    const refundAmount = 10000;
    const result = await processRefund(refundAmount, provider);
    expect(result.success).to.be.true;
    expect(provider.refundAmount).to.equal(refundAmount);
  });

  it('should handle payment provider failure', async () => {
    const provider = createMockPaymentProvider(false);
    const refundAmount = 10000;
    const result = await processRefund(refundAmount, provider);
    expect(result.success).to.be.false;
    expect(result.message).to.include('Payment provider failed');
  });
});