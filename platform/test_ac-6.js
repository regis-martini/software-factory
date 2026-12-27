// AC-6: Status Transitions
// Policy status changes to PENDING_CANCELLATION then CANCELLED

const { expect } = require('chai');
const { cancelPolicy } = require('../../../src/policies');
const { createMockPolicy } = require('../../../src/policies');
const { auditTrail } = require('../../../src/audit');

describe('AC-6: Status Transitions', () => {
  it('should transition to PENDING_CANCELLATION', async () => {
    const policy = await createMockPolicy({ status: 'ACTIVE' });
    const audit = await cancelPolicy(policy.id, new Date(), 'Voluntary cancellation');
    expect(audit.statusChanges).to.deep.equal([
      { from: 'ACTIVE', to: 'PENDING_CANCELLATION' },
      { from: 'PENDING_CANCELLATION', to: 'CANCELLED' }
    ]);
  });

  it('should record status changes in audit', async () => {
    const policy = await createMockPolicy({ status: 'ACTIVE' });
    const audit = await cancelPolicy(policy.id, new Date(), 'Voluntary cancellation');
    expect(audit.statusChanges).to.have.lengthOf(2);
  });
});
