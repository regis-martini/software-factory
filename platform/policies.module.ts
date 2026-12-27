import { PoliciesService } from './policies.service';
import { AuditService } from './audit.service';
import { Module } from '@nestjs/common';

@Module({
  providers: [PoliciesService, AuditService],
  exports: [PoliciesService],
})
export class PoliciesModule {}