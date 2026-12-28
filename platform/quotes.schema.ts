import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema()
export class Quote extends Document {
  @Prop({ required: true })
  sumInsured: number;

  @Prop({ required: true })
  product: string;

  @Prop({ required: true })
  annualPremium: number;

  @Prop({ required: true })
  termStart: Date;

  @Prop({ required: true })
  termEnd: Date;

  @Prop({ default: 'ACTIVE' })
  status: string;
}

export const QuoteSchema = SchemaFactory.createForClass(Quote);
