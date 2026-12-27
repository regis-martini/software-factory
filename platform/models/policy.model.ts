import { Schema, Document } from 'mongoose';
import { DateUtils } from './date-utils';

export interface PolicyDocument extends Document {
  accountId: string;
  startDate: Date;
  endDate: Date;
  sumInsuredCents: number;
  annualPremiumCents: number;
  installments: number[];
  status: 'ACTIVE' | 'CANCELLED' | 'PENDING_CANCELLATION';
  finalInstallment?: number;
}

export const PolicySchema = new Schema({
  accountId: { type: String, required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  sumInsuredCents: { type: Number, required: true },
  annualPremiumCents: { type: Number, required: true },
  installments: { type: [Number], required: true },
  status: { type: String, enum: ['ACTIVE', 'CANCELLED', 'PENDING_CANCELLATION'], default: 'ACTIVE' },
  finalInstallment: { type: Number },
}, {
  timestamps: true,
});

PolicySchema.pre('save', async function (next) {
  // Validate installments sum matches annual premium
  const total = this.installments.reduce((sum, amt) => sum + amt, 0);
  if (Math.abs(total - this.annualPremiumCents) > 1) {
    throw new Error('Installments total must match annual premium');
  }
  next();
});