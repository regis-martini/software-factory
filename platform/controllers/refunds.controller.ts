import { Controller, Get, Param } from '@nestjs/common';
import { PoliciesService } from '../policies.service';

@Controller('refunds')
export class RefundsController {
  constructor(private readonly policiesService: PoliciesService) {}

  /** IP-101: GET /refunds/{policyId} — cancellation/refund outcome for a policy. */
  @Get(':policyId')
  async getRefundDetails(@Param('policyId') policyId: string) {
    const policy: any = await this.policiesService.getPolicyById(policyId);
    return {
      policyId,
      status: policy.status,
      effectiveDate: policy.effectiveDate ?? null,
      cancellationFeeCents: policy.cancellationFee ?? null,
      finalInstallmentCents: policy.finalInstallment ?? null,
    };
  }
}
