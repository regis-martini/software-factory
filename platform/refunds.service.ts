import { Injectable } from '@nestjs/common';
import { AuditService } from './audit.service';

@Injectable()
export class RefundsService {
  constructor(private readonly auditService: AuditService) {}

  calculateRefund(totalPaid: number, earnedPremium: number, cancellationFee: number): number {
    const refund = totalPaid - earnedPremium - cancellationFee;
    // Apply half-up rounding to cents
    const roundedRefund = Math.round(refund * 100) / 100;
    // If refund is negative, negate to final installment
    return roundedRefund < 0 ? Math.abs(roundedRefund) : roundedRefund;
  }

  processRefund(policyId: string, refundAmount: number): void {
    // Simulate payment provider success/failure
    const success = Math.random() > 0.2; // 80% success rate for testing
    
    // Record audit trail
    this.auditService.logAudit(
      'REFUND_PROCESSING',
      `Processed refund of ${refundAmount} cents for policy ${policyId}`,
      { success }
    );

    // Simulate payment provider response
    if (success) {
      console.log(`Refund of ${refundAmount} cents successful for policy ${policyId}`);
    } else {
      console.warn(`Refund of ${refundAmount} cents failed for policy ${policyId}`);
    }
  }
}