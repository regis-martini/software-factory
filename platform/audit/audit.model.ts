// platform/audit/audit.model.ts
export interface AuditEntry {
  action: string;
  payload: Record<string, any>;
  timestamp: string;
  user: string;
}