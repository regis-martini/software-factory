import { Injectable } from '@nestjs/common';
import { AccountModel } from './account.model';
import { AuditLog } from './audit.log';

@Injectable()
export class AccountService {
  private accounts: AccountModel[] = [];
  private accountIdCounter = 1;

  createAccount(data: Partial<AccountModel>): AccountModel {
    const account: AccountModel = {
      id: this.accountIdCounter++,
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    AuditLog.log(
      'CREATE_ACCOUNT',
      `Account created: ${JSON.stringify(account)}`
    );
    
    this.accounts.push(account);
    return account;
  }

  getAccounts(): AccountModel[] {
    AuditLog.log(
      'READ_ACCOUNTS',
      `Retrieved ${this.accounts.length} accounts`
    );
    return [...this.accounts];
  }

  getAccount(id: number): AccountModel | null {
    const account = this.accounts.find(a => a.id === id);
    if (account) {
      AuditLog.log(
        'READ_ACCOUNT',
        `Account ${id} retrieved`
      );
      return { ...account };
    }
    return null;
  }

  updateAccount(id: number, data: Partial<AccountModel>): AccountModel | null {
    const account = this.accounts.find(a => a.id === id);
    if (account) {
      const updated = {
        ...account,
        ...data,
        updatedAt: new Date()
      };
      
      AuditLog.log(
        'UPDATE_ACCOUNT',
        `Account ${id} updated: ${JSON.stringify(data)}`
      );
      
      this.accounts = this.accounts.map(a => 
        a.id === id ? updated : a
      );
      return updated;
    }
    return null;
  }

  deleteAccount(id: number): boolean {
    const index = this.accounts.findIndex(a => a.id === id);
    if (index !== -1) {
      const deleted = this.accounts.splice(index, 1);
      
      AuditLog.log(
        'DELETE_ACCOUNT',
        `Account ${id} deleted: ${JSON.stringify(deleted[0])}`
      );
      
      return true;
    }
    return false;
  }
}