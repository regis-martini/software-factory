// platform/audit/audit.service.ts
import { Injectable } from '@nestjs/common';
import { AuditEntry } from './audit.model';
import { AuditRepository } from './audit.repository';

@Injectable()
export class AuditService {
  constructor(private readonly auditRepository: AuditRepository) {}

  async logAudit(action: string, payload: Record<string, any>): Promise<AuditEntry> {
    const auditEntry: AuditEntry = {
      action,
      payload,
      timestamp: new Date().toISOString(),
      user: 'system', // Replace with actual user context
    };
    return this.auditRepository.save(auditEntry);
  }
}