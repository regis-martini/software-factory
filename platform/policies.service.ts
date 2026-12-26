import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy, PolicyDocument } from './schemas/policy.schema';
import { AuditService } from './audit.service';
import { DateUtils } from './date-utils';
import { Products } from './products';

@Injectable()
export class PoliciesService {
  constructor(
    @InjectModel('Policy') private policyModel: Model<PolicyDocument>,
    private auditService: AuditService,
    private dateUtils: DateUtils,
  ) {}

  async createPolicy(accountId: string, productId: string): Promise<Policy> {
    const product = Products.find(p => p.id === productId);
    const startDate = this.dateUtils.getStartOfToday();
    const endDate = this.dateUtils.addMonths(startDate, 12);
    const annualPremium = await this.calculateAnnualPremium(productId);
    const installments = this.splitIntoInstallments(annualPremium);

    const policy = new this.policyModel({
      accountId,
      productId,
      startDate,
      endDate,
      status: 'ACTIVE',
      installments,
      createdAt: new Date(),
    });

    await this.auditService.log(
      'POLICY_CREATED',
      { accountId, productId, startDate, endDate, annualPremium, installments },
    );

    return await policy.save();
  }

  private calculateAnnualPremium(productId: string): number {
    const product = Products.find(p => p.id === productId);
    const sumInsured = 15000; // Example value from DOMAIN.md
    const ratePerThousand = product.ratePerThousand;
    const minPremium = product.minAnnualPremium;
    const basePremium = Math.max(Math.floor(sumInsured / 1000 * ratePerThousand), minPremium);
    return basePremium;
  }

  private splitIntoInstallments(annualPremium: number): number[] {
    const monthlyBase = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    const installments = Array(12).fill(monthlyBase);
    installments[0] += remainder;
    return installments;
  }
}