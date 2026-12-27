import { Injectable } from '@nestjs/common';
import { Policy } from '../models/policy.model';
import { RefundCalculator } from './refund-calculator';

@Injectable()
export class AuditService {
  private auditLog: any[] = [];

  logPolicyMutation(payload: { action: string; policyId: string; accountId: string; details: any }): void {
    const entry = {
      timestamp: new Date().toISOString(),
      action: payload.action,
      policyId: payload.policyId,
      accountId: payload.accountId,
      details: payload.details,
      hash: this.calculateHash(entry),
    };
    this.auditLog.push(entry);
  }

  private calculateHash(data: any): string {
    // Simplified hash for demonstration; in production, use cryptographic hash
    return JSON.stringify(data);
  }

  getAuditLog(): any[] {
    return this.auditLog;
  }
}