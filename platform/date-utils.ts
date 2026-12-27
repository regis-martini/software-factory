export function calculateEffectiveDate(startDate: Date, requestDate: Date, noticePeriodDays: number): { effectiveDate: Date, adjusted: boolean } {
    const earliestEffectiveDate = addDays(startDate, noticePeriodDays);
    const adjusted = requestDate < earliestEffectiveDate;
    const effectiveDate = adjusted ? earliestEffectiveDate : addDays(requestDate, noticePeriodDays);
    return { effectiveDate, adjusted };
}

function addDays(date: Date, days: number): Date {
    const newDate = new Date(date);
    newDate.setDate(date.getDate() + days);
    return newDate;
}