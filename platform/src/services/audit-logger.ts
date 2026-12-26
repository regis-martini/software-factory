// Audit Logger
// Tracks all account/policy/payment changes
// Append-only, hash-chained trail

import { Injectable } from '@nestjs/common';

@Injectable()
export class AuditLogger {
  private logs = [];

  log(action: string, payload: any): void {
    const entry = {
      timestamp: new Date().toISOString(),
      action,
      payload,
      // In production, this would be a cryptographic hash of previous logs
      // For synthetic data, we'll just store the raw entry
    };
    this.logs.push(entry);
  }

  getLogs(): any[] {
    return this.logs;
  }
}