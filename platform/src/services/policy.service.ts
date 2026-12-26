// policy.service.ts
import { Injectable } from '@nestjs/common';
import { AuditService } from './audit.service';
import { Policy } from './policy.model';

@Injectable()
export class PolicyService {
  constructor(private readonly auditService: AuditService) {}

  async issuePolicy(accountId: string, quoteId: string, startDate: Date): Promise<Policy> {
    // Fetch quote details
    const quote = await this.getQuote(quoteId);
    const annualPremium = quote.annualPremium;

    // Calculate installments
    const monthlyBase = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    const firstInstallment = monthlyBase + remainder;
    const installments = Array(12).fill(0).map((_, i) => {
      const dueDate = new Date(startDate);
      dueDate.setMonth(dueDate.getMonth() + i);
      return {
        amountCents: i === 0 ? firstInstallment : monthlyBase,
        dueDate,
        status: 'PENDING',
      };
    });

    // Create policy
    const policy = {
      id: `POLICY_${Date.now()}`,
      accountId,
      quoteId,
      startDate,
      installments,
      status: 'ACTIVE',
      createdAt: new Date(),
    };

    // Audit trail
    this.auditService.log({
      action: 'POLICY_ISSUED',
      resource: 'policy',
      resourceId: policy.id,
      details: {
        accountId,
        quoteId,
        startDate: policy.startDate.toISOString(),
        installments: installments.map(i => ({
          dueDate: i.dueDate.toISOString(),
          amountCents: i.amountCents,
        })),
      },
    });

    return policy;
  }

  private async getQuote(quoteId: string): Promise<{ annualPremium: number }> {
    // Simulate fetching quote from database
    return {
      annualPremium: 120000, // Example value from REQ-3
    };
  }
}
