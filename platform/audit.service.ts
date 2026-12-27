import { Injectable } from '@nestjs/common';
import { Policy } from './policy.model';

@Injectable()
export class AuditService {
  async logAudit(auditEntry: any): Promise<void> {
    // In a real system, this would persist to a database
    console.log('Audit log:', auditEntry);
    // For testing, we'll just log to console
  }
}