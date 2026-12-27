import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy, PolicyDocument } from './schemas/policy.schema';
import { AuditService } from './audit.service';
import { DateUtils } from './date-utils';
import { RefundCalculator } from './refund-calculator';
import { ProductConfig } from '../config/products';

@Injectable()
export class PoliciesService {
  constructor(
    @InjectModel('Policy') private policyModel: Model<PolicyDocument>,
    private auditService: AuditService,
    private dateUtils: DateUtils,
    private refundCalculator: RefundCalculator,
  ) {}

  async createPolicy(quoteData: any, accountId: string): Promise<Policy> {
    const { sumInsuredCents, ratePerThousand, minAnnualPremiumCents, noticePeriodDays } = quoteData;
    const annualPremiumCents = Math.max(
      Math.round(sumInsuredCents / 1000 * ratePerThousand),
      minAnnualPremiumCents
    );

    // Split into installments (AC-5)
    const baseInstallment = Math.floor(annualPremiumCents / 12);
    const remainder = annualPremiumCents % 12;
    const installments = [baseInstallment + (remainder > 0 ? 1 : 0)].concat(
      Array(11).fill(baseInstallment)
    );

    // Set policy dates (AC-3)
    const startDate = new Date();
    const endDate = this.dateUtils.addMonths(startDate, 12);

    const policy = new this.policyModel({
      accountId,
      startDate,
      endDate,
      sumInsuredCents,
      annualPremiumCents,
      installments,
      status: 'ACTIVE',
    });

    // Record audit trail (AC-7)
    await this.auditService.logPolicyMutation({
      action: 'CREATE',
      policyId: policy._id,
      accountId,
      details: {
        annualPremiumCents,
        installments,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
    });

    return await policy.save();
  }

  async adjustInstallments(policyId: string, effectiveDate: Date): Promise<void> {
    const policy = await this.policyModel.findById(policyId);
    if (!policy) throw new Error('Policy not found');

    // Apply installment waiver (AC-5)
    const waivedInstallments = policy.installments.filter(
      (amount, i) => 
        this.dateUtils.isDateAfter(policy.startDate, effectiveDate) ||
        this.dateUtils.isDateEqual(policy.startDate, effectiveDate) && i === 0
    );

    // Calculate final installment (remainder from annualPremium)
    const finalInstallment = this.refundCalculator.calculateFinalInstallment(
      policy.annualPremiumCents,
      waivedInstallments.length
    );

    // Update policy status (AC-6)
    policy.status = 'CANCELLED';
    policy.finalInstallment = finalInstallment;
    await policy.save();
  }
}