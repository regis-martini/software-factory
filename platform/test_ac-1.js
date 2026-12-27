// AC-1: Valid Cancellation Request
// Policy must be ACTIVE, cancellation date within term, reason recorded

const { expect } = require('chai');
const { cancelPolicy } = require('../../../src/policies');
const { createMockPolicy } = require('../../../src/policies');
const { auditTrail } = require('../../../src/audit');

describe('AC-1: Valid Cancellation Request', () => {
  it('should reject inactive policy', async () => {
    const policy = await createMockPolicy({ status: 'INACTIVE' });
    await expect(cancelPolicy(policy.id, new Date())).to.be.rejectedWith('Policy not active');
  });

  it('should reject cancellation outside term', async () => {
    const policy = await createMockPolicy({
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-06-01')
    });
    await expect(cancelPolicy(policy.id, new Date('2026-07-01'))).to.be.rejectedWith('Cancellation date out of term');
  });

  it('should record cancellation reason in audit', async () => {
    const policy = await createMockPolicy({ status: 'ACTIVE' });
    const audit = await cancelPolicy(policy.id, new Date(), 'Voluntary cancellation');
    expect(audit.reason).to.equal('Voluntary cancellation');
  });
});
