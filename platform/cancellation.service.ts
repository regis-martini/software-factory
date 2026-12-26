import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy, PolicyDocument } from './schemas/policy.schema';
import { ProductsService } from './products.service';
import { AuditService } from './audit.service';
import { PaymentProviderService } from './payment-provider.service';

@Injectable()
export class CancellationService {
  constructor(
    @InjectModel(Policy.name) private policyModel: Model<PolicyDocument>,
    private productsService: ProductsService,
    private auditService: AuditService,
    private paymentProviderService: PaymentProviderService,
  ) {}

  async cancelPolicy(policyId: string, reason: string): Promise<void> {
    const policy = await this.policyModel.findById(policyId);
    if (!policy) {
      throw new Error('Policy not found');
    }

    // Validate cancellation (AC-1)
    if (policy.status !== 'ACTIVE') {
      throw new Error('Policy must be active for cancellation');
    }

    // Calculate effective date (AC-2)
    const noticePeriod = await this.productsService.getNoticePeriod(policy.productId);
    const effectiveDate = new Date(policy.endDate);
    effectiveDate.setDate(effectiveDate.getDate() + noticePeriod);

    // Update status to PENDING_CANCELLATION (AC-6)
    policy.status = 'PENDING_CANCELLATION';
    policy.effectiveDate = effectiveDate;
    await policy.save();

    // Log audit (AC-7)
    await this.auditService.log(
      'CANCEL_POLICY',
      { policyId },
      `Cancellation requested: ${reason}`,
    );

    // Calculate refund (AC-4)
    const refundAmount = await this.calculateRefund(policy);
    
    // Process refund through payment provider (AC-9)
    await this.paymentProviderService.processRefund(
      refundAmount,
      policy.accountId,
      policyId,
    );

    // Final status update to CANCELLED on effective date
    await this.policyModel.findByIdAndUpdate(policyId, {
      status: 'CANCELLED',
      endDate: effectiveDate,
    });
  }

  private async calculateRefund(policy: Policy): Promise<number> {
    // Calculate days in policy year (AC-4)
    const startDate = policy.startDate;
    const endDate = policy.endDate;
    const daysInTerm = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    
    // Calculate earned premium
    const annualPremium = policy.installments.reduce((sum, installment) => sum + installment, 0);
    const dailyPremium = annualPremium / daysInTerm;
    const earnedPremium = dailyPremium * (endDate.getTime() - startDate.getTime());
    
    // Calculate refund
    const totalPaid = policy.installments.reduce((sum, installment) => sum + installment, 0);
    const refundAmount = Math.max(0, totalPaid - earnedPremium - policy.cancellationFee);
    
    // Handle negative refund (AC-5)
    if (refundAmount < 0) {
      return Math.abs(refundAmount);
    }
    
    return refundAmount;
  }
}