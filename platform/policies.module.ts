import { Module } from '@nestjs/common';
import { PoliciesController } from './policies.controller';
import { PoliciesService } from './policies.service';
import { AuditService } from './audit.service';
import { RefundsController } from './refunds.controller';

@Module({
  controllers: [PoliciesController, RefundsController],
  providers: [PoliciesService, AuditService]
})
export class PoliciesModule {}
