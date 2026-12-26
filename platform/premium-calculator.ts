export function calculateEarnedPremium(annualPremium: number, daysCovered: number, daysInPolicyYear: number): number {
  const earnedPremium = (annualPremium * daysCovered) / daysInPolicyYear;
  return Math.round(earnedPremium);
}
