import { Injectable } from '@nestjs/common';
@Injectable()
export class AccountsService {
  // Synthetic data for account management
  private accounts = [];

  createAccount(data: any) {
    this.accounts.push(data);
    return data;
  }

  getAccounts() {
    return this.accounts;
  }

  updateAccount(id: string, data: any) {
    const account = this.accounts.find(a => a.id === id);
    if (account) {
      Object.assign(account, data);
      return account;
    }
    return null;
  }

  deleteAccount(id: string) {
    const index = this.accounts.findIndex(a => a.id === id);
    if (index !== -1) {
      this.accounts.splice(index, 1);
      return true;
    }
    return false;
  }
}