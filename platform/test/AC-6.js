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