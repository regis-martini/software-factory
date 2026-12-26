// platform/premium-calculator.ts

import { Policy, Product } from './types';
import { calculateDaysBetween } from './date-utils';

export function calculateEarnedPremium(policy: Policy, cancellationDate: Date, product: Product): number {
  const daysCovered = calculateDaysBetween(policy.startDate, cancellationDate);
  const daysInPolicyYear = calculateDaysBetween(policy.startDate, policy.endDate);

  // Calculate earned premium in cents
  const earnedPremiumCents = (policy.annualPremiumCents * daysCovered) / daysInPolicyYear;
  const rounded = parseFloat(earnedPremiumCents.toFixed(0));

  return rounded;
}
