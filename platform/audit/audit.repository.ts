// platform/audit/audit.repository.ts
import { Repository } from 'typeorm';
import { AuditEntry } from './audit.model';

export class AuditRepository extends Repository<AuditEntry> {
  async saveAuditEntry(entry: AuditEntry): Promise<AuditEntry> {
    return await this.save(entry);
  }
}