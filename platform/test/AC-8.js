// Test: AC-8 - Product Configuration
// Verify notice period and cancellation fee from JSON
const { expect } = require('chai');
const { applyProductConfig } = require('../../../src/products');

describe('AC-8: Product Configuration', () => {
  it('should apply notice period and cancellation fee from JSON', () => {
    const productConfig = {
      noticePeriodDays: 14,
      cancellationFee: 10000
    };
    const policy = { status: 'ACTIVE' };
    const result = applyProductConfig(policy, productConfig);
    expect(result.noticePeriodDays).to.equal(14);
    expect(result.cancellationFee).to.equal(10000);
  });
});