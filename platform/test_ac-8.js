// AC-8: Product Configuration
// Use product-specific notice period and cancellation fee

const { expect } = require('chai');
const { getProductConfig } = require('../../../src/products');

describe('AC-8: Product Configuration', () => {
  it('should return HOME_BASIC config', () => {
    const config = getProductConfig('HOME_BASIC');
    expect(config.noticePeriodDays).to.equal(14);
    expect(config.cancellationFee).to.equal(5000);
  });

  it('should return HOME_COMFORT config', () => {
    const config = getProductConfig('HOME_COMFORT');
    expect(config.noticePeriodDays).to.equal(30);
    expect(config.cancellationFee).to.equal(10000);
  });

  it('should throw for invalid product', () => {
    expect(() => getProductConfig('INVALID')).to.throw('Unknown product');
  });
});
