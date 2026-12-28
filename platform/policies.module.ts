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
import { CancellationService } from './cancellation.service';
import { PaymentProviderService } from './payment-provider.service';
import { QuotesController } from './controllers/quotes.controller';
import { PoliciesController } from './controllers/policies.controller';
import { AccountsController } from './controllers/accounts.controller';
import { PaymentsController } from './controllers/payments.controller';
import { RefundsController } from './controllers/refunds.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Policy.name, schema: PolicySchema },
      { name: Quote.name, schema: QuoteSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
    ]),
  ],
  controllers: [
    QuotesController,
    PoliciesController,
    AccountsController,
    PaymentsController,
    RefundsController,
  ],
  providers: [
    PoliciesService,
    QuotesService,
    ProductsService,
    AuditService,
    HashingService,
    CancellationService,
    PaymentProviderService,
  ],
  exports: [PoliciesService, QuotesService, ProductsService, AuditService],
})
export class PoliciesModule {}
