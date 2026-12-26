// Audit Trail Repository
// Simulates append-only storage for audit records
// In production, this would interface with PostgreSQL

export class AuditRepository {
  constructor() {
    this.entries = [];
  }

  save(entry) {
    // In production: insert into PostgreSQL table
    // For synthetic data: simulate append-only storage
    this.entries.push({...entry, id: `audit-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`});
    return this.entries[this.entries.length - 1];
  }

  getEntries() {
    return this.entries;
  }
}