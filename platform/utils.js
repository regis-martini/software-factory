const { log } = require('winston');

// Audit logging utility
function logAudit(action, payload) {
  log.info(`Audit: ${action}`, payload);
}

// Money rounding utility
function roundToCents(value) {
  return Math.round(value);
}

module.exports = { logAudit, roundToCents };