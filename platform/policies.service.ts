import { Injectable } from '@nestjs/common';
import { AuditService } from './audit.service';
import { Policy } from './policy.model';

@Injectable()
export class PoliciesService {
  constructor(private readonly auditService: AuditService) {}

  async createPolicy(policyData: any): Promise<Policy> {
    // Assume annualPremium is already calculated from quote
    const annualPremium = policyData.annualPremium; // in cents

    // Split into installments
    const baseAmount = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    const firstInstallment = baseAmount + remainder;
    const otherInstallments = baseAmount;

    // Create installments array
    const installments = [firstInstallment, ...Array(11).fill(otherInstallments)];

    // Set start and end dates
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setMonth(startDate.getMonth() + 12);

    // Create policy
    const policy: Policy = {
      id: Date.now().toString(),
      accountId: policyData.accountId,
      startDate,
      endDate,
      status: 'ACTIVE',
      installments,
      // other fields...
    };

    // Log audit
    await this.auditService.logAudit({
      action: 'CREATE_POLICY',
      policyId: policy.id,
      accountId: policy.accountId,
      timestamp: new Date(),
      details: `Policy created for account ${policy.accountId} with annual premium ${annualPremium} cents`,
    });

    return policy;
  }
}