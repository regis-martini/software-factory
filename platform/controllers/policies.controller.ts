import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { PoliciesService } from '../policies.service';
import { CancellationService } from '../cancellation.service';

@Controller('policies')
export class PoliciesController {
  constructor(
    private readonly policiesService: PoliciesService,
    private readonly cancellationService: CancellationService,
  ) {}

  @Post()
  async createPolicy(@Body() body: { quoteId: string }) {
    return this.policiesService.createPolicyFromQuote(body.quoteId);
  }

  @Get(':id')
  async getPolicy(@Param('id') id: string) {
    return this.policiesService.getPolicyById(id);
  }

  /** IP-101: POST /policies/{policyId}/cancel {date?: YYYY-MM-DD, reason} */
  @Post(':id/cancel')
  async cancelPolicy(
    @Param('id') id: string,
    @Body() body: { date?: string; reason?: string },
  ) {
    const requestedDate = body?.date ? new Date(body.date) : undefined;
    return this.cancellationService.cancelPolicy(id, body?.reason ?? '', requestedDate);
  }
}
