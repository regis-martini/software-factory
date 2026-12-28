import { Schema, Prop, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type PolicyDocument = Document & {
  accountId: string;
  productId?: string;
  product?: string;
  startDate: Date;
  endDate: Date;
  sumInsuredCents: number;
  annualPremiumCents: number;
  installments: number[];
  status: 'ACTIVE' | 'CANCELLED' | 'PENDING_CANCELLATION';
  effectiveDate?: Date;
  finalInstallment?: number;
  cancellationFee?: number;
};

@Schema()
export class Policy {
  @Prop({ required: true })
  accountId: string;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ required: true })
  sumInsuredCents: number;

  @Prop({ required: true })
  annualPremiumCents: number;

  @Prop({ type: [Number], required: true })
  installments: number[];

  @Prop({ enum: ['ACTIVE', 'CANCELLED', 'PENDING_CANCELLATION'], default: 'ACTIVE' })
  status: 'ACTIVE' | 'CANCELLED' | 'PENDING_CANCELLATION';

  @Prop()
  productId?: string;

  @Prop()
  product?: string;

  @Prop()
  effectiveDate?: Date;

  @Prop()
  cancellationFee?: number;

  @Prop()
  finalInstallment?: number;
}

export const PolicySchema = SchemaFactory.createForClass(Policy);