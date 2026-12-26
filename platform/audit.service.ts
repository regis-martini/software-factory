import { Injectable } from '@nestjs/common';
import { AuditEntry } from './interfaces/audit-entry.interface';

@Injectable()
export class AuditService {
  private auditEntries: AuditEntry[] = [];

  async log(action: string, data: Record<string, any>, message: string): Promise<void> {
    const entry: AuditEntry = {
      timestamp: new Date().toISOString(),
      action,
      data,
      message,
    };
    
    this.auditEntries.push(entry);
    console.log(`[AUDIT] ${action}:`, entry);
  }

  getEntries(): AuditEntry[] {
    return [...this.auditEntries];
  }
}