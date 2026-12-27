import { Policy } from '../entities/policy.entity';
import { AuditService } from './audit.service';

export class PolicyUpdater {
  constructor(private readonly auditService: AuditService) {}

  async updateStatus(policy: Policy, effectiveDate: Date): Promise<void> {
    if (policy.status === 'ACTIVE') {
      policy.status = 'PENDING_CANCELLATION';
      await this.auditService.log(
        `Policy ${policy.id} status changed to PENDING_CANCELLATION before effective date ${effectiveDate.toISOString()}`
      );
    }

    if (effectiveDate >= new Date()) {
      policy.status = 'CANCELLED';
      await this.auditService.log(
        `Policy ${policy.id} status changed to CANCELLED on effective date ${effectiveDate.toISOString()}`
      );
    }
  }
}