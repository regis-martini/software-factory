const calculateRefund = (policy, cancellationDate) => {
  const daysRemaining = Math.max(0, policy.termEnd - cancellationDate);
  const annualPremiumCents = policy.premium * 100;
  const dailyRate = Math.floor(annualPremiumCents / 365);
  const refundCents = Math.round(dailyRate * daysRemaining);
  return refundCents;
};

const validateCancellation = (policy, cancellationDate) => {
  if (policy.status !== 'ACTIVE') throw new Error('Policy not active');
  const refund = calculateRefund(policy, cancellationDate);
  // Audit log: {who: 'system', what: 'cancellation validation', when: new Date(), why: `Refund ${refund} cents calculated`}
  return refund;
};

export { validateCancellation };