// platform/premium-calculator.ts

import { Policy, Product } from './types';
import { calculateDaysBetween } from './date-utils';

export function calculateEarnedPremium(policy: Policy, cancellationDate: Date, product: Product): number {
  const daysCovered = calculateDaysBetween(policy.startDate, cancellationDate);
  const daysInPolicyYear = calculateDaysBetween(policy.startDate, policy.endDate);

  // Calculate earned premium in cents (integer arithmetic, half-up:
  // floor((2*numerator + denominator) / (2*denominator)))
  const numerator = policy.annualPremiumCents * daysCovered;
  const earnedPremiumCents = Math.floor((2 * numerator + daysInPolicyYear) / (2 * daysInPolicyYear));

  return earnedPremiumCents;
}
