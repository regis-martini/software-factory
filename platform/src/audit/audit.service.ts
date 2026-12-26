import { Injectable } from '@nestjs/common';
import { LogEntry } from './interfaces/log-entry.interface';

@Injectable()
export class AuditService {
  private logs: LogEntry[] = [];

  log(action: string, details: any) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      action,
      details
    };
    this.logs.push(entry);
    return entry;
  }

  getLogs() {
    return this.logs;
  }
}