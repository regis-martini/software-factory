// AC-7: Monetary Precision
// All amounts in integer cents, half-up rounding

const { expect } = require('chai');
const { roundToCents } = require('../../../src/utils');

describe('AC-7: Monetary Precision', () => {
  it('should round to nearest cent', () => {
    expect(roundToCents(123.456)).to.equal(12345);
    expect(roundToCents(123.455)).to.equal(12345);
    expect(roundToCents(123.454)).to.equal(12345);
    expect(roundToCents(123.45)).to.equal(12345);
    expect(roundToCents(123.459999)).to.equal(12346);
  });

  it('should handle edge cases', () => {
    expect(roundToCents(0.004999)).to.equal(0);
    expect(roundToCents(0.005)).to.equal(1);
    expect(roundToCents(0.999999)).to.equal(99);
    expect(roundToCents(1.0)).to.equal(100);
  });
});
