const { calculateRefund, logAudit } = require('./utils');

// Refund processing logic
function processRefund(policy, cancellationDate) {
  const { annualPremium, startDate, endDate } = policy;
  const totalDays = (endDate - startDate) / (1000 * 60 * 60 * 24);
  const daysRemaining = (endDate - cancellationDate) / (1000 * 60 * 60 * 24);
  const refundRate = daysRemaining / totalDays;
  const refundAmount = Math.round(refundRate * annualPremium);
  
  logAudit('refund_processed', {
    policyId: policy.id,
    amount: refundAmount,
    cancellationDate,
    reason: 'Mid-term cancellation'
  });
  
  return refundAmount;
}

module.exports = { processRefund };