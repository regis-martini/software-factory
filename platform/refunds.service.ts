// refunds.service.ts

import { Policy } from './policies.model';
import { Product } from './products.model';
import { dateUtils } from './date-utils';
import { auditService } from './audit.service';

export interface RefundCalculation {
  refundAmountCents: number;
  finalInstallmentCents: number | null;
  auditTrail: string[];
}

export function calculateRefund(
  policy: Policy,
  effectiveDate: Date,
  product: Product
): RefundCalculation {
  const daysInPolicyYear = dateUtils.getDaysInPolicyYear(policy.startDate, policy.endDate);
  const daysCovered = dateUtils.getDaysCovered(policy.startDate, effectiveDate);
  
  // Calculate earned premium
  const earnedPremiumCents = Math.round(
    (policy.annualPremiumCents * daysCovered) / daysInPolicyYear
  );
  
  // Calculate refund
  const refundAmountCents = policy.totalPaidCents - earnedPremiumCents - product.cancellationFeeCents;
  
  let finalInstallmentCents = null;
  if (refundAmountCents < 0) {
    finalInstallmentCents = Math.abs(refundAmountCents);
    refundAmountCents = 0;
  }
  
  // Record audit trail
  const auditTrail = [
    `Refund calculated: ${refundAmountCents} cents`,
    `Earned premium: ${earnedPremiumCents} cents`,
    `Cancellation fee: ${product.cancellationFeeCents} cents`,
    `Final installment: ${finalInstallmentCents || 'none'} cents`
  ];
  
  auditService.logAuditTrail(policy.id, auditTrail);
  
  return {
    refundAmountCents,
    finalInstallmentCents,
    auditTrail
  };
}
