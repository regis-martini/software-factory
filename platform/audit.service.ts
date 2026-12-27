import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AuditDocument } from './audit.model';

@Injectable()
export class AuditService {
  constructor(@InjectModel('Audit') private readonly auditModel: Model<AuditDocument>) {}

  async logAuditEntry(action: string, entity: string, oldData: any, newData: any, user: string): Promise<AuditDocument> {
    const auditEntry = new this.auditModel({
      action,
      entity,
      oldData,
      newData,
      user,
      timestamp: new Date()
    });
    return await auditEntry.save();
  }
}
