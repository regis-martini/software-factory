import { Controller, Post, Body, Param, UseGuards } from '@nestjs/common';
import { PoliciesService } from './policies.service';
import { RefundsService } from './refunds.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('refunds')
export class RefundsController {
  constructor(private readonly refundsService: RefundsService) {}

  @Post(':policyId')
  async processRefund(@Param('policyId') policyId: string, @Body() body: any) {
    return this.refundsService.calculateRefund(policyId, body.cancellationDate);
  }
}
