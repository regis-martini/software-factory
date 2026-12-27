import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Account } from './accounts.schema';
import { AuditService } from './audit.service';

@Injectable()
export class AccountsService {
  constructor(
    @InjectModel('Account') private readonly accountModel: Model<Account>,
    private readonly auditService: AuditService,
  ) {}

  async createAccount(email: string): Promise<Account> {
    const existingAccount = await this.accountModel.findOne({ email }).exec();
    if (existingAccount) {
      throw new Error('Account already exists');
    }

    const account = new this.accountModel({ email });
    await account.save();

    await this.auditService.log(
      'CREATE_ACCOUNT',
      { email },
      'Account created',
    );

    return account;
  }
}