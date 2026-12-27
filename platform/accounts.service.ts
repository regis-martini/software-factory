// platform/accounts.service.ts

import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Account, AccountDocument } from './account.schema';
import { AuditService } from './audit.service';
import { AuditRecord } from './audit.schema';

@Injectable()
export class AccountsService {
  constructor(
    @InjectModel(Account.name) private accountModel: Model<AccountDocument>,
    private auditService: AuditService,
  ) {}

  async createAccount(email: string, password: string): Promise<AccountDocument> {
    // Validate account uniqueness
    const existingAccount = await this.accountModel.findOne({ email });
    if (existingAccount) {
      throw new Error('Account with this email already exists');
    }

    // Hash password (simplified for example)
    const hashedPassword = password;

    // Create new account
    const newAccount = new this.accountModel({
      email,
      password: hashedPassword,
      createdAt: new Date(),
    });

    // Log audit trail
    const auditRecord: AuditRecord = {
      action: 'CREATE_ACCOUNT',
      user: email,
      timestamp: new Date(),
      details: {
        email,
        status: 'ACTIVE',
      },
    };
    await this.auditService.logAudit(auditRecord);

    return await newAccount.save();
  }
}
