import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Account, AccountDocument } from './schemas/account.schema';
import { AuditService } from './audit.service';

@Injectable()
export class AccountsService {
  constructor(
    @InjectModel(Account.name) private accountModel: Model<AccountDocument>,
    private auditService: AuditService,
  ) {}

  async createAccount(email: string): Promise<Account> {
    const account = new this.accountModel({ email });
    await account.save();
    await this.auditService.log(
      'CREATE_ACCOUNT',
      { email },
      'Account created',
    );
    return account;
  }

  async getAccount(email: string): Promise<Account | null> {
    return this.accountModel.findOne({ email }).exec();
  }
}