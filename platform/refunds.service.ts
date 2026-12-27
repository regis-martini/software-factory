import { Injectable } from '@nestjs/common';
import { Policy } from './policies/policy.entity';
import { Product } from './products/product.entity';
import { AuditService } from './audit/audit.service';
import { formatDate } from './utils/date-utils';
import { calculateEarnedPremium } from './utils/premium-calculator';
import { Refund } from './refunds/refund.entity';

@Injectable()
export class RefundsService {
  constructor(
    private readonly auditService: AuditService,
    private readonly productLoader: ProductLoaderService,
  ) {}

  async calculateRefund(policy: Policy, effectiveDate: Date, product: Product): Promise<Refund> {
    // Calculate earned premium
    const daysInPolicyYear = this.getDaysInPolicyYear(policy.startDate, policy.endDate);
    const daysCovered = this.getDaysCovered(policy.startDate, effectiveDate);
    const earnedPremium = calculateEarnedPremium(policy.annualPremium, daysInPolicyYear, daysCovered);

    // Calculate refund
    const refundAmount = policy.totalPaid - earnedPremium - product.cancellationFee;
    const refund = {
      policyId: policy.id,
      effectiveDate: formatDate(effectiveDate),
      refundAmount: refundAmount < 0 ? -refundAmount : refundAmount,
      finalInstallment: refundAmount < 0 ? Math.abs(refundAmount) : 0,
      reason: refundAmount < 0 ? 'Final installment due' : 'Refund processed',
    };

    // Record audit trail
    await this.auditService.logAudit(
      'refund_processed',
      `Refund of ${refund.refundAmount} cents processed for policy ${policy.id}`,
      { policy, effectiveDate, product }
    );

    return refund;
  }

  private getDaysInPolicyYear(startDate: Date, endDate: Date): number {
    // Calculate actual term length in days (365 or 366)
    const start = new Date(startDate);
    const end = new Date(endDate);
    const timeDiff = end.getTime() - start.getTime();
    return Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  }

  private getDaysCovered(startDate: Date, effectiveDate: Date): number {
    // Days covered is whole days from start to effective date
    const start = new Date(startDate);
    const effective = new Date(effectiveDate);
    const timeDiff = effective.getTime() - start.getTime();
    return Math.floor(timeDiff / (1000 * 60 * 60 * 24));
  }
}