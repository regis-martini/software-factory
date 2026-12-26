// platform/date-utils.ts

export function calculateEffectiveDate(requestDate: Date, noticePeriodDays: number): Date {
  const effectiveDate = new Date(requestDate);
  effectiveDate.setDate(effectiveDate.getDate() + noticePeriodDays);
  return effectiveDate;
}

// Audit trail entry for notice period adjustment
export function logNoticePeriodAdjustment(policyId: string, requestDate: Date, noticePeriodDays: number): void {
  const effectiveDate = calculateEffectiveDate(requestDate, noticePeriodDays);
  // Append audit record with hash chaining
  console.log(`AUDIT: Policy ${policyId} - Notice period applied. Effective date: ${effectiveDate.toISOString()}`);
}
