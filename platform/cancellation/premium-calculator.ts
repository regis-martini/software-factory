// premium-calculator.ts
export function calculateEarnedPremium(annualPremiumCents: number, daysCovered: number, daysInPolicyYear: number): number {
    // Calculate earned premium using half-up rounding
    const earnedPremium = (annualPremiumCents / daysInPolicyYear) * daysCovered;
    return Math.round(earnedPremium);
}

// Helper to determine days in policy year (365 or 366)
export function getDaysInPolicyYear(startDate: Date, endDate: Date): number {
    // Implementation based on actual term length (365 or 366 days)
    // This would typically involve date-fns or similar library for accurate calculation
    return Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
}