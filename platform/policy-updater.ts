// platform/policy-updater.ts

import { AuditService } from './audit.service';
import { Policy } from './policy.model';
import { Injectable } from '@nestjs/common';

@Injectable()
export class PolicyUpdater {
  constructor(private readonly auditService: AuditService) {}

  async updateStatus(policy: Policy, effectiveDate: Date): Promise<void> {
    // Set PENDING_CANCELLATION before effective date
    policy.status = 'PENDING_CANCELLATION';
    await this.auditService.log(
      'POLICY_STATUS_CHANGE',
      `Policy ${policy.id} transitioned to PENDING_CANCELLATION`,
      { previousStatus: policy.previousStatus, newStatus: 'PENDING_CANCELLATION' }
    );

    // Set CANCELLED on effective date
    policy.status = 'CANCELLED';
    await this.auditService.log(
      'POLICY_STATUS_CHANGE',
      `Policy ${policy.id} transitioned to CANCELLED`,
      { previousStatus: 'PENDING_CANCELLATION', newStatus: 'CANCELLED' }
    );
  }
}
