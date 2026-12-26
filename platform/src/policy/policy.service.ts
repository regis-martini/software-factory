import { Injectable } from '@nestjs/common';
import { PolicyModel } from './policy.model';
import { InstallmentModel } from './installment.model';
import { AuditLogService } from './audit/audit.log.service';
import { PaymentProvider } from './payment.provider';

@Injectable()
export class PolicyService {
  constructor(
    private readonly auditLogService: AuditLogService,
    private readonly paymentProvider: PaymentProvider
  ) {}

  async createPolicy(policy: PolicyModel): Promise<PolicyModel> {
    // Validate policy creation logic here
    
    // Split annual premium into installments
    const annualPremiumCents = policy.annualPremium * 100;
    const monthlyBase = Math.floor(annualPremiumCents / 12);
    const remainderCents = annualPremiumCents % 12;
    
    // Create installments
    const installments: InstallmentModel[] = [];
    installments.push({
      id: `installment-${Date.now()}-1`,
      policyId: policy.id,
      amountCents: monthlyBase + remainderCents,
      dueDate: new Date(policy.startDate.getTime() + 30 * 24 * 60 * 60 * 1000),
      status: 'PENDING'
    });
    
    for (let i = 2; i <= 12; i++) {
      installments.push({
        id: `installment-${Date.now()}-${i}`, 
        policyId: policy.id,
        amountCents: monthlyBase,
        dueDate: new Date(policy.startDate.getTime() + (i - 1) * 30 * 24 * 60 * 60 * 1000),
        status: 'PENDING'
      });
    }
    
    // Record audit
    this.auditLogService.log(
      'POLICY_CREATED',
      `Created policy ${policy.id} with annual premium ${policy.annualPremium}€`,
      policy
    );
    
    return { ...policy, installments };
  }

  async processPayment(installmentId: string): Promise<void> {
    const installment = await this.findInstallmentById(installmentId);
    
    if (!installment) {
      throw new Error(`Installment ${installmentId} not found`);
    }
    
    // Simulate payment processing
    const success = this.paymentProvider.processPayment(installment.amountCents);
    
    if (success) {
      installment.status = 'PAID';
      // Update policy status if all installments are paid
      const policy = await this.findPolicyByInstallmentId(installmentId);
      if (policy && policy.installments.every(i => i.status === 'PAID')) {
        policy.status = 'PAID_IN_FULL';
      }
      
      this.auditLogService.log(
        'INSTALLMENT_PAID',
        `Processed payment for installment ${installmentId} of ${installment.amountCents} cents`,
        { installmentId, amountCents: installment.amountCents }
      );
    } else {
      throw new Error(`Payment processing failed for installment ${installmentId}`);
    }
  }

  private async findInstallmentById(id: string): Promise<InstallmentModel | null> {
    // Implementation to find installment by ID
    return null;
  }

  private async findPolicyByInstallmentId(id: string): Promise<PolicyModel | null> {
    // Implementation to find policy by installment ID
    return null;
  }
}