import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema()
export class AuditLog extends Document {
  @Prop({ required: true })
  action: string;

  @Prop({ type: Object, required: true })
  payload: any;

  @Prop({ required: true })
  description: string;

  @Prop({ type: Date, default: Date.now })
  timestamp: Date;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  previousHash: string;

  @Prop({ required: true })
  currentHash: string;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);