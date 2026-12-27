import { Injectable } from '@nestjs/common';
import { RefundDto } from './dto/refund.dto';
import { Policy } from '../policies/policy.model';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';

@Injectable()
export class RefundService {
  constructor(
    @InjectModel('Policy') private readonly policyModel: Model<Policy>
  ) {}

  async calculateRefund(policyId: string): Promise<number> {
    const policy = await this.policyModel.findById(policyId);
    if (!policy) throw new Error('Policy not found');

    // Calculate refund using formula from REQ-4
    const totalPaid = policy.totalPaid;
    const earnedPremium = policy.earnedPremium;
    const cancellationFee = policy.cancellationFee;
    
    let refundAmount = totalPaid - earnedPremium - cancellationFee;
    
    // Apply refund rules from AC-4
    if (refundAmount < 0) {
      refundAmount = Math.abs(refundAmount);
      // Apply to final installment due on effective date
      policy.installments[policy.installments.length - 1].amount += refundAmount;
      await policy.save();
    }

    return refundAmount;
  }
}