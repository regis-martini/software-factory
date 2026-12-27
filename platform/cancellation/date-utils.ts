// date-utils.ts
export function calculateEffectiveDate(requestDate: Date, noticePeriodDays: number): Date {
    const effectiveDate = new Date(requestDate);
    effectiveDate.setDate(effectiveDate.getDate() + noticePeriodDays);
    return effectiveDate;
}

// Audit log entry for notice period adjustment
export function logNoticePeriodAdjustment(requestDate: Date, noticePeriodDays: number): string {
    const effectiveDate = calculateEffectiveDate(requestDate, noticePeriodDays);
    return `Notice period applied: requestDate=${requestDate.toISOString()}, effectiveDate=${effectiveDate.toISOString()}`;
}