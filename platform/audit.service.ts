import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditLog } from './audit.schema';
import { HashingService } from './hashing.service';

@Injectable()
export class AuditService {
  constructor(
    @InjectModel('AuditLog') private readonly auditModel: Model<AuditLog>,
    private readonly hashingService: HashingService,
  ) {}

  /** Alias used by PoliciesService/QuotesService call sites. */
  async log(
    action: string,
    payload: any,
    description: string,
    userId?: string
  ): Promise<AuditLog> {
    return this.logEvent(action, payload, description, userId);
  }

  async logEvent(
    action: string,
    payload: any,
    description: string,
    userId?: string
  ): Promise<AuditLog> {
    const auditLog: Partial<AuditLog> = {
      action,
      payload,
      description,
      timestamp: new Date(),
      userId: userId ?? 'system',
      previousHash: await this.getLastHash(),
    };

    // Calculate hash for this entry
    auditLog.currentHash = await this.hashingService.calculateHash(auditLog);

    // Store in database
    const savedLog = new this.auditModel(auditLog);
    await savedLog.save();

    return savedLog;
  }

  private async getLastHash(): Promise<string> {
    const lastLog = await this.auditModel.findOne().sort({ timestamp: -1 }).exec();
    return lastLog?.currentHash || '0';
  }
}