// Payment Service
// Handles installment calculations and payment processing
// Integrates with mocked payment provider

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditLogger } from './audit-logger';

@Injectable()
export class PaymentService {
  private config: any;
  private paymentSuccess: boolean;

  constructor(
    private configService: ConfigService,
    private auditLogger: AuditLogger
  ) {
    this.config = this.configService.get('config');
    this.paymentSuccess = this.config.PAYMENT_SUCCESS;
  }

  calculateInstallments(annualPremium: number): any[] {
    const monthly = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    
    return [
      { 
        id: 1,
        amount: monthly + remainder,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
      },
      ...Array(11).fill(0).map((_, i) => ({
        id: i + 2,
        amount: monthly,
        dueDate: new Date(Date.now() + (7 + i) * 24 * 60 * 60 * 1000)
      }))
    ];
  }

  processPayment(policyId: number, installmentId: number): boolean {
    // In a real system, this would interface with a payment gateway
    // For this demo, we'll use the config setting
    const success = this.paymentSuccess;
    
    // Log payment attempt
    this.auditLogger.log('payment.attempt', { policyId, installmentId, success });
    
    return success;
  }
}