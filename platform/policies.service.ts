import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy } from './policies.schema';
import { AuditService } from './audit.service';
import { ProductsService } from './products.service';
import { QuotesService } from './quotes.service';

@Injectable()
export class PoliciesService {
  constructor(
    @InjectModel('Policy') private readonly policyModel: Model<Policy>,
    private readonly productsService: ProductsService,
    private readonly auditService: AuditService,
    private readonly quotesService: QuotesService,
  ) {}

  async getPolicyById(policyId: string): Promise<Policy> {
    const policy = await this.policyModel.findById(policyId).exec();
    if (!policy) {
      throw new NotFoundException(`Policy not found: ${policyId}`);
    }
    return policy;
  }

  async createPolicyFromQuote(quoteId: string): Promise<Policy> {
    const quote = await this.quotesService.getQuoteById(quoteId);
    const productConfig = await this.productsService.getProductConfig(quote.product);

    // Calculate installments
    const annualPremium = quote.annualPremium;
    const installments = this.calculateInstallments(annualPremium, productConfig);

    // Create policy with 12-month term (map quote fields onto the Policy schema)
    const policy = new this.policyModel({
      accountId: (quote as any).accountId ?? 'synthetic-account',
      productId: quote.product,
      product: quote.product,
      sumInsuredCents: quote.sumInsured,
      annualPremiumCents: quote.annualPremium,
      installments,
      status: 'ACTIVE',
      startDate: quote.termStart ?? new Date(),
      endDate: quote.termEnd ?? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
    });

    await policy.save();

    await this.auditService.log(
      'CREATE_POLICY',
      { policyId: policy._id, annualPremium, installments },
      'Policy created from quote with calculated installments'
    );

    return policy;
  }

  private calculateInstallments(annualPremium: number, productConfig: any): number[] {
    const monthlyBase = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;

    return Array(12).fill(monthlyBase).map((amount, i) => {
      if (i === 0 && remainder > 0) {
        return amount + remainder;
      }
      return amount;
    });
  }
}