import { startOfDay, endOfDay, addMonths } from 'date-fns';

export function calculateEarnedPremium(annualPremiumCents: number, startDate: Date, effectiveDate: Date): number {
  // Calculate days covered (from start to effective date)
  const daysCovered = Math.max(0, Math.floor((endOfDay(effectiveDate) - startOfDay(startDate)) / (1000 * 60 * 60 * 24)));

  // Calculate days in policy year (from start to start + 12 months)
  const endDate = addMonths(startDate, 12);
  const daysInPolicyYear = Math.max(0, Math.floor((endOfDay(endDate) - startOfDay(startDate)) / (1000 * 60 * 60 * 24)));

  // Calculate earned premium in cents
  const earnedPremiumCents = Math.round((annualPremiumCents * daysCovered) / daysInPolicyYear);

  return earnedPremiumCents;
}