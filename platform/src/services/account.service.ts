// Account Service
// Handles account creation, reading, updating, and deletion
// Synthetic data only

import { Injectable } from '@nestjs/common';
import { AuditLogger } from './audit-logger';

@Injectable()
export class AccountService {
  private accounts = [];
  private nextAccountId = 1;

  constructor(private auditLogger: AuditLogger) {}

  createAccount(name: string, email: string, dob: Date, address: string): any {
    const account = {
      id: this.nextAccountId++,
      name,
      email,
      dob,
      address,
      createdAt: new Date()
    };
    this.accounts.push(account);
    this.auditLogger.log('account.created', account);
    return account;
  }

  getAccounts(): any[] {
    return this.accounts;
  }

  getAccountById(id: number): any {
    return this.accounts.find(account => account.id === id);
  }

  updateAccount(id: number, updates: Partial<any>): any {
    const account = this.accounts.find(a => a.id === id);
    if (!account) return null;
    Object.assign(account, updates);
    this.auditLogger.log('account.updated', { id, updates });
    return account;
  }

  deleteAccount(id: number): boolean {
    const index = this.accounts.findIndex(a => a.id === id);
    if (index === -1) return false;
    const deleted = this.accounts.splice(index, 1);
    this.auditLogger.log('account.deleted', { id, deleted });
    return true;
  }
}