import { Injectable } from '@nestjs/common';
import { AuditService } from './audit.service';

@Injectable()
export class PaymentProviderService {
  constructor(private auditService: AuditService) {}

  async processPayment(amount: number, accountId: string, policyId: string): Promise<boolean> {
    // Simulate payment processing
    const success = Math.random() > 0.2; // 80% success rate
    
    if (success) {
      await this.auditService.log(
        'PROCESS_PAYMENT',
        { accountId, policyId, amount },
        'Payment processed successfully',
      );
    } else {
      await this.auditService.log(
        'PROCESS_PAYMENT_FAILURE',
        { accountId, policyId, amount },
        'Payment failed',
      );
    }

    return success;
  }

  async processRefund(amount: number, accountId: string, policyId: string): Promise<boolean> {
    // Simulate refund processing
    const success = Math.random() > 0.1; // 90% success rate
    
    if (success) {
      await this.auditService.log(
        'PROCESS_REFUND',
        { accountId, policyId, amount },
        'Refund processed successfully',
      );
    } else {
      await this.auditService.log(
        'PROCESS_REFUND_FAILURE',
        { accountId, policyId, amount },
        'Refund failed',
      );
    }

    return success;
  }
}