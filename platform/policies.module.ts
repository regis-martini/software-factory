import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PoliciesService } from './policies.service';
import { QuotesService } from './quotes.service';
import { ProductsService } from './products.service';
import { AuditService } from './audit.service';
import { HashingService } from './hashing.service';
import { Policy, PolicySchema } from './policies.schema';
import { Quote, QuoteSchema } from './quotes.schema';
import { AuditLog, AuditLogSchema } from './audit.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Policy.name, schema: PolicySchema },
      { name: Quote.name, schema: QuoteSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
    ]),
  ],
  providers: [
    PoliciesService,
    QuotesService,
    ProductsService,
    AuditService,
    HashingService,
  ],
  exports: [PoliciesService, QuotesService, ProductsService, AuditService],
})
export class PoliciesModule {}
