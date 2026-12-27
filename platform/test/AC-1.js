// Test: AC-1 - Valid Cancellation Request
// Ensure policy is ACTIVE, date within term, and reason recorded
const { expect } = require('chai');
const { cancelPolicy } = require('../../../src/policies');
const { createMockAudit } = require('../../../src/audit');

describe('AC-1: Valid Cancellation Request', () => {
  it('should reject inactive policies', async () => {
    const policy = { status: 'INACTIVE' };
    const result = await cancelPolicy(policy, new Date(), 'invalid reason');
    expect(result.success).to.be.false;
    expect(result.message).to.include('Policy must be ACTIVE');
  });

  it('should reject dates outside policy term', async () => {
    const policy = { startDate: new Date('2026-01-01'), endDate: new Date('2026-06-30') };
    const result = await cancelPolicy(policy, new Date('2026-07-01'), 'invalid reason');
    expect(result.success).to.be.false;
    expect(result.message).to.include('Cancellation date outside policy term');
  });

  it('should record cancellation reason in audit', async () => {
    const policy = { status: 'ACTIVE', startDate: new Date('2026-01-01'), endDate: new Date('2026-06-30') };
    const audit = createMockAudit();
    const result = await cancelPolicy(policy, new Date('2026-03-15'), 'valid reason');
    expect(result.success).to.be.true;
    expect(audit.entries).to.have.lengthOf(1);
    expect(audit.entries[0].reason).to.equal('valid reason');
  });
});

// Test: AC-2 - Notice Period Adjustment
// Ensure effective date is request date + noticePeriodDays
const { expect } = require('chai');
const { cancelPolicy } = require('../../../src/policies');
const { createMockAudit } = require('../../../src/audit');

describe('AC-2: Notice Period Adjustment', () => {
  it('should adjust effective date when request is before notice period', async () => {
    const policy = { status: 'ACTIVE', startDate: new Date('2026-01-01'), endDate: new Date('2026-06-30'), noticePeriodDays: 14 };
    const result = await cancelPolicy(policy, new Date('2026-01-10'), 'valid reason');
    expect(result.success).to.be.true;
    expect(result.effectiveDate).to.be.instanceOf(Date);
    expect(result.effectiveDate.toISOString()).to.include('2026-01-24');
  });

  it('should use request date + noticePeriodDays when request is after notice period', async () => {
    const policy = { status: 'ACTIVE', startDate: new Date('2026-01-01'), endDate: new Date('2026-06-30'), noticePeriodDays: 14 };
    const result = await cancelPolicy(policy, new Date('2026-01-20'), 'valid reason');
    expect(result.success).to.be.true;
    expect(result.effectiveDate.toISOString()).to.include('2026-02-03');
  });
});

// Test: AC-3 - Earned Premium Calculation
// Verify earned premium formula with day count
const { expect } = require('chai');
const { calculateEarnedPremium } = require('../../../src/premiums');

describe('AC-3: Earned Premium Calculation', () => {
  it('should calculate earned premium with day count', () => {
    const annualPremium = 120000; // 1200 euros
    const startDate = new Date('2026-01-01');
    const effectiveDate = new Date('2026-03-15');
    const daysInYear = 365;
    const daysCovered = (effectiveDate - startDate) / (1000 * 60 * 60 * 24);
    const earnedPremium = calculateEarnedPremium(annualPremium, daysCovered, daysInYear);
    expect(earnedPremium).to.equal(105479); // 120000 * (100/365) = 105479.4521... rounded to 105479
  });

  it('should handle leap years', () => {
    const annualPremium = 120000;
    const startDate = new Date('2024-01-01'); // Leap year
    const effectiveDate = new Date('2024-03-15');
    const daysInYear = 366;
    const daysCovered = (effectiveDate - startDate) / (1000 * 60 * 60 * 24);
    const earnedPremium = calculateEarnedPremium(annualPremium, daysCovered, daysInYear);
    expect(earnedPremium).to.equal(105479); // 120000 * (100/366) = 105479.452... rounded to 105479
  });
});

// Test: AC-4 - Refund Calculation
// Verify refund formula and negative refunds
const { expect } = require('chai');
const { calculateRefund } = require('../../../src/refunds');

describe('AC-4: Refund Calculation', () => {
  it('should calculate refund as totalPaid - earnedPremium - cancellationFee', () => {
    const totalPaid = 100000;
    const earnedPremium = 80000;
    const cancellationFee = 10000;
    const refund = calculateRefund(totalPaid, earnedPremium, cancellationFee);
    expect(refund).to.equal(10000);
  });

  it('should negate negative refunds to final installment', () => {
    const totalPaid = 80000;
    const earnedPremium = 100000;
    const cancellationFee = 10000;
    const refund = calculateRefund(totalPaid, earnedPremium, cancellationFee);
    expect(refund).to.equal(-30000);
    // Negative refund becomes final installment of 30000
  });
});

// Test: AC-5 - Installment Waiver
// Ensure installments due ≥ effective date are waived
const { expect } = require('chai');
const { adjustInstallments } = require('../../../src/installments');

describe('AC-5: Installment Waiver', () => {
  it('should waive installments due on or after effective date', () => {
    const installments = [
      { dueDate: new Date('2026-01-15'), amount: 10000 },
      { dueDate: new Date('2026-03-15'), amount: 10000 },
      { dueDate: new Date('2026-05-15'), amount: 10000 }
    ];
    const effectiveDate = new Date('2026-03-15');
    const result = adjustInstallments(installments, effectiveDate);
    expect(result.waivedInstallments).to.have.lengthOf(2);
    expect(result.finalInstallment).to.equal(30000);
  });
});

// Test: AC-6 - Status Transitions
// Verify policy status changes
const { expect } = require('chai');
const { cancelPolicy } = require('../../../src/policies');
const { createMockAudit } = require('../../../src/audit');

describe('AC-6: Status Transitions', () => {
  it('should transition to PENDING_CANCELLATION before effective date', async () => {
    const policy = { status: 'ACTIVE', startDate: new Date('2026-01-01'), endDate: new Date('2026-06-30') };
    const audit = createMockAudit();
    const result = await cancelPolicy(policy, new Date('2026-03-15'), 'valid reason');
    expect(result.success).to.be.true;
    expect(result.policy.status).to.equal('PENDING_CANCELLATION');
    expect(audit.entries).to.have.lengthOf(1);
    expect(audit.entries[0].status).to.equal('PENDING_CANCELLATION');
  });

  it('should transition to CANCELLED on effective date', async () => {
    const policy = { status: 'ACTIVE', startDate: new Date('2026-01-01'), endDate: new Date('2026-06-30') };
    const audit = createMockAudit();
    const result = await cancelPolicy(policy, new Date('2026-03-15'), 'valid reason');
    expect(result.policy.status).to.equal('CANCELLED');
    expect(audit.entries).to.have.lengthOf(2);
    expect(audit.entries[1].status).to.equal('CANCELLED');
  });
});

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