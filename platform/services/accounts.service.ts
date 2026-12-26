import { Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { Account } from './account.model';

@Injectable()
export class AccountsService {
  constructor(private readonly auditService: AuditService) {}

  async createAccount(email: string): Promise<Account> {
    // Validate account doesn't already exist
    const existingAccount = await this.findAccountByEmail(email);
    if (existingAccount) {
      throw new Error(`Account with email ${email} already exists`);
    }

    // Create new account
    const account: Account = {
      id: `acc_${Date.now()}`,
      email,
      createdAt: new Date().toISOString(),
      status: 'ACTIVE'
    };

    // Record audit trail
    await this.auditService.logAudit({
      action: 'CREATE_ACCOUNT',
      entity: 'Account',
      entityId: account.id,
      details: {
        email,
        status: account.status
      }
    });

    return account;
  }

  private async findAccountByEmail(email: string): Promise<Account | null> {
    // In a real implementation, this would query a database
    return null;
  }
}