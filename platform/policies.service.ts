import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy, PolicyDocument } from './schemas/policy.schema';
import { AccountsService } from './accounts.service';
import { QuotesService } from './quotes.service';
import { AuditService } from './audit.service';

@Injectable()
export class PoliciesService {
  constructor(
    @InjectModel(Policy.name) private policyModel: Model<PolicyDocument>,
    private accountsService: AccountsService,
    private quotesService: QuotesService,
    private auditService: AuditService,
  ) {}

  async createPolicy(accountEmail: string, quoteId: string): Promise<Policy> {
    // Validate account existence
    const account = await this.accountsService.getAccount(accountEmail);
    if (!account) {
      throw new Error('Account not found');
    }

    // Get quote details
    const quote = await this.quotesService.getQuote(quoteId);
    if (!quote) {
      throw new Error('Quote not found');
    }

    // Calculate installments
    const annualPremium = quote.annualPremium;
    const monthlyBase = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    
    const installments = Array(12).fill(0);
    installments[0] = monthlyBase + remainder;
    for (let i = 1; i < 12; i++) {
      installments[i] = monthlyBase;
    }

    // Create policy
    const policy = new this.policyModel({
      accountId: account._id,
      quoteId,
      startDate: quote.startDate,
      endDate: quote.endDate,
      installments,
    });
    await policy.save();

    // Log audit
    await this.auditService.log(
      'CREATE_POLICY',
      { accountId: account._id, quoteId },
      'Policy created with installments',
    );

    return policy;
  }
}