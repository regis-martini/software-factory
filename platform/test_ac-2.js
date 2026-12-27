// AC-2: Notice Period Adjustment
// Effective date = request date + noticePeriodDays, with adjustments

const { expect } = require('chai');
const { cancelPolicy } = require('../../../src/policies');
const { createMockPolicy } = require('../../../src/policies');
const { auditTrail } = require('../../../src/audit');

describe('AC-2: Notice Period Adjustment', () => {
  it('should apply notice period when request is on start date', async () => {
    const policy = await createMockPolicy({
      startDate: new Date('2026-01-01'),
      noticePeriodDays: 14
    });
    const audit = await cancelPolicy(policy.id, new Date('2026-01-01'), 'Voluntary cancellation');
    expect(audit.effectiveDate).to.eql(new Date('2026-01-15'));
  });

  it('should adjust when request is earlier than notice period', async () => {
    const policy = await create,createMockPolicy({
      startDate: new Date('2026-01-01'),
      noticePeriodDays: 14
    });
    const audit = await cancelPolicy(policy.id, new Date('2026-01-05'), 'Voluntary cancellation');
    expect(audit.effectiveDate).to.eql(new Date('2026-01-15'));
  });

  it('should record notice period adjustment in audit', async () => {
    const policy = await createMockPolicy({
      startDate: new Date('2026-01-01'),
      noticePeriodDays: 7
    });
    const audit = await cancelPolicy(policy.id, new Date('2026-01-01'), 'Voluntary cancellation');
    expect(audit.reason).to.include('Notice period applied');
  });
});
