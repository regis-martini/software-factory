// platform/accounts/accounts.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from './account.model';
import { AuditService } from './audit.service';

@Injectable()
export class AccountsService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly auditService: AuditService,
  ) {}

  async createAccount(username: string, email: string, password: string): Promise<Account> {
    // Validate account existence
    const existingAccount = await this.accountRepository.findOne({ where: { username, email } });
    if (existingAccount) {
      throw new Error('Account already exists');
    }

    // Create new account
    const account = this.accountRepository.create({ username, email, password });
    await this.accountRepository.save(account);

    // Log audit trail
    await this.audit, logAudit('Account created', { username, email });

    return account;
  }
}