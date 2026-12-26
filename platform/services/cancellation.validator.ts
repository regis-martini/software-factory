import { Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { Policy } from '../policies/policy.entity';
import { PolicyService } from '../policies/policy.service';

@Injectable()
export class CancellationValidator {
  constructor(
    private readonly policyService: PolicyService,
    private readonly auditService: AuditService,
  ) {}

  async validateCancellation(policyId: string, requestedDate: Date): Promise<void> {
    const policy = await this.policyService.findOne(policyId);
    
    // REQ-1: Policy must be ACTIVE
    if (policy.status !== 'ACTIVE') {
      throw new Error(`Policy ${policyId} is not in ACTIVE status`);
    }

    // REQ-1: Cancellation date must be within policy term
    if (requestedDate < policy.startDate || requestedDate > policy.endDate) {
      throw new Error(`Cancellation date ${requestedDate.toISOString()} is outside policy term`);
    }

    // REQ-1: Record reason in audit trail
    await this.auditService.createAuditEntry({
      action: 'CANCELLATION_REQUESTED',
      entityId: policyId,
      oldValue: { status: policy.status },
      newValue: { status: 'PENDING_CANCELLATION' },
      timestamp: new Date(),
      reason: 'Mid-term cancellation requested by policyholder',
    });
  }
}
