import { DateUtils } from './date-utils';

export class RefundCalculator {
  calculateFinalInstallment(annualPremiumCents: number, waivedInstallments: number): number {
    // Remaining installments = 12 - waivedInstallments
    const remaining = 12 - waivedInstallments;
    const baseInstallment = Math.floor(annualPremiumCents / 12);
    const remainder = annualPremiumCents % 12;
    // Final installment includes remainder from annualPremium
    return baseInstallment + (remainder > 0 ? 1 : 0);
  }

  calculateEarnedPremium(annualPremiumCents: number, daysCovered: number, daysInYear: number): number {
    // Earned premium = annualPremium × (daysCovered / daysInYear)
    return Math.round(annualPremiumCents * (daysCovered / daysInYear));
  }
}