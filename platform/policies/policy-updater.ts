// platform/policies/policy-updater.ts

import { Policy } from './policy.model';
import { AuditService } from './audit.service';
import { PaymentProvider } from './payment-provider.interface';

export class PolicyUpdater {
  constructor(
    private auditService: AuditService,
    private paymentProvider: PaymentProvider
  ) {}

  async updateStatus(policy: Policy, effectiveDate: Date): Promise<void> {
    // Set to PENDING_CANCELLATION before effective date
    policy.status = 'PENDING_CANCELLATION';
    await this.auditService.log(
      `Policy ${policy.id} status changed to PENDING_CANCELLATION before effective date ${effectiveDate.toISOString()}`
    );

    // Wait until effective date to set to CANCELLED
    // This would typically be handled by a scheduler or event trigger
    // For demonstration, we'll simulate the status change immediately
    // In a real system, this would occur on the effective date
    policy.status = 'CANCELLED';
    await this.auditService.log(
      `Policy ${policy.id} status changed to CANCELLED on effective date ${effectiveDate.toISOString()}`
    );

    // Handle refund processing
    const refundAmount = await this.calculateRefund(policy);
    if (refundAmount > 0) {
      await this.paymentProvider.processRefund(policy.id, refundAmount);
      await this.auditService.log(
        `Refund of ${refundAmount} cents processed for policy ${policy.id}`
      );
    }
  }

  private async calculateRefund(policy: Policy): Promise<number> {
    // Implementation of refund calculation based on REQ-4 and AC-4
    // This is a simplified example
    const totalPaid = policy.installments.reduce((sum, installment) => sum + installment.amount, 0);
    const earnedPremium = this.calculateEarnedPremium(policy);
    const cancellationFee = policy.product.cancellationFee;

    let refund = totalPaid - earnedPremium - cancellationFee;
    // Ensure refund is not negative (per AC-5)
    refund = Math.max(refund, 0);
    return refund;
  }

  private calculateEarnedPremium(policy: Policy): number {
    // Calculate earned premium based on days covered (REQ-3, AC-3)
    const daysInPolicyYear = this.getDaysInPolicyYear(policy);
    const daysCovered = Math.max(0, policy.effectiveDate.getTime() - policy.startDate.getTime());
    const earnedPremium = Math.round(
      (policy.annualPremium / 100) * (daysCovered / daysInPolicyYear) * 100
    );
    return earnedPremium;
  }

  private getDaysInPolicyYear(policy: Policy): number {
    // Calculate days in policy year based on term definition (REQ-3, AC-3)
    // This is a simplified implementation
    const startDate = new Date(policy.startDate);
    const endDate = new Date(policy.startDate);
    endDate.setMonth(endDate.getMonth() + 12);
    return Math.max(0, endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24);
  }
}