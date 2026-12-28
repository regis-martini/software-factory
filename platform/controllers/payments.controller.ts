import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { PaymentProviderService } from '../payment-provider.service';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentProvider: PaymentProviderService) {}

  @Post()
  async processPayment(
    @Body() body: { amountCents?: number; amount?: number; accountId: string; policyId: string },
  ) {
    const amountCents = body.amountCents ?? body.amount;
    if (amountCents === undefined) {
      throw new BadRequestException('amountCents (integer cents) is required');
    }
    const success = await this.paymentProvider.processPayment(
      amountCents,
      body.accountId,
      body.policyId,
    );
    return { amountCents, accountId: body.accountId, policyId: body.policyId, success };
  }
}
