// Audit Trail Model
// Stores immutable records of account/policy/payment changes
// Format: {id, userId, action, timestamp, details}
// Timestamp is ISO 8601 string with millisecond precision
// Details includes entity type, affected ID, and change summary

export const AuditModel = {
  id: 'audit-001',
  userId: 'user-001',
  action: 'CREATE_ACCOUNT',
  timestamp: new Date().toISOString(),
  details: {
    entityType: 'account',
    entityId: 'acc-001',
    changeSummary: 'Initial account creation with synthetic data'
  }
};