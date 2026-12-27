import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy } from './policies.schema';
import { AuditService } from './audit.service';
import { PoliciesService } from './policies.service';
import { ProductsService } from './products.service';

@Injectable()
export class CancellationsService {
  constructor(
    @InjectModel('Policy') private readonly policyModel: Model<Policy>,
    private readonly policiesService: PoliciesService,
    private readonly productsService: ProductsService,
    private readonly auditService: AuditService,
  ) {}

  async cancelPolicy(policyId: string, cancellationDate: Date): Promise<any> {
    const policy = await this.policiesService.getPolicyById(policyId);
    const productConfig = await this.productsService.getProductConfig(policy.product);

    // Calculate refund based on notice period and remaining term
    const refundAmount = this.calculateRefund(
      policy.annualPremium,
      cancellationDate,
      policy.startDate,
      policy.endDate,
      productConfig.noticePeriodDays
    );

    // Update policy status to CANCELLED
    const updatedPolicy = await this.policyModel.findByIdAndUpdate(
      policyId,
      {
        $set: {
          status: 'CANCELLED',
          refundAmount,
          cancellationDate,
        },
      },
      { new: true }
    );

    await this.auditService.log(
      'CANCEL_POLICY',
      { policyId, refundAmount, cancellationDate },
      'Policy cancelled with calculated refund'
    );

    return updatedPolicy;
  }

  private calculateRefund(
    annualPremium: number,
    cancellationDate: Date,
    startDate: Date,
    endDate: Date,
    noticePeriodDays: number
  ): number {
    // Calculate days remaining in policy term
    const daysRemaining = Math.ceil(
      (endDate.getTime() - Math.max(cancellationDate.getTime(), startDate.getTime())) / (1000 * 60 * 60 * 24)
    );

    // Calculate refund percentage based on notice period
    const refundPercentage = Math.min(
      daysRemaining / noticePeriodDays,
      1
    );

    // Calculate refund amount
    return Math.round(annualPremium * refundPercentage);
  }
}