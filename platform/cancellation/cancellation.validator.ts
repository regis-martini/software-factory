import { Policy } from '../entities/policy.entity';
import { AuditService } from './audit.service';

export class CancellationValidator {
  constructor(private auditService: AuditService) {}

  validate(policy: Policy, cancellationDate: Date): boolean {
    // REQ-1: Policy must be ACTIVE
    if (policy.status !== 'ACTIVE') {
      throw new Error('Cancellation denied: Policy is not in ACTIVE status');
    }

    // REQ-1: Cancellation date must be within policy term
    const startDate = policy.startDate;
    const endDate = policy.endDate;
    
    if (cancellationDate < startDate || cancellationDate > endDate) {
      throw new Error(`Cancellation denied: Date ${cancellationDate.toISOString()} is outside policy term ${startDate.toISOString()}-${endDate.toISOString()}`);
    }

    // REQ-2: Record reason in audit trail
    this.auditService.log({
      action: 'CANCELLATION_REQUESTED',
      policyId: policy.id,
      date: cancellationDate,
      reason: 'Cancellation requested by policyholder'
    });

    return true;
  }
}