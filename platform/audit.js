const auditLog = [];

export function logAuditEntry({ agent, action, timestamp, details }) {
  auditLog.push({
    id: Date.now(),
    agent,
    action,
    timestamp,
    details,
    hash: crypto.createHash('sha256').update(JSON.stringify({ agent, action, timestamp, details })).digest('hex')
  });
  // In production, persist to DB or file; here, in-memory for synthetic data
}

export { auditLog };