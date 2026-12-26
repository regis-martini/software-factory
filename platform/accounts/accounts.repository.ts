// platform/accounts/accounts.repository.ts
import { Repository } from 'typeorm';
import { Account } from './account.model';

export class AccountsRepository extends Repository<Account> {
  async createAccount(username: string, email: string, password: string): Promise<Account> {
    const account = this.create({ username, email, password });
    return await this.save(account);
  }
}