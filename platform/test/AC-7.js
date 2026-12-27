// Test: AC-7 - Monetary Precision
// Ensure all values are integer cents
const { expect } = require('chai');
const { roundToCents } = require('../../../src/utils');

describe('AC-7: Monetary Precision', () => {
  it('should round to nearest cent', () => {
    expect(roundToCents(123.456)).to.equal(12345.6);
    expect(roundToCents(123.455)).to.equal(12345.5);
    expect(roundToCents(123.454)).to.equal(12345.4);
  });

  it('should handle edge cases with half-up rounding', () => {
    expect(roundToCents(123.455)).to.equal(12345.5);
    expect(roundToCents(123.4555)).to.equal(12345.5);
    expect(roundToCents(123.45555)).to.equal(12345.5);
  });
});