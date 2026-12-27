import { Controller, Post, Body, Param, UsePipes, ValidationPipe } from '@nestjs/common';
import { RefundDto } from './dto/refund.dto';
import { PaymentProvider } from './payment-provider.interface';
import { AuditService } from './audit.service';
import { RefundService } from './refunds.service';

@Controller('refunds')
export class RefundsController {
  constructor(
    private readonly refundService: RefundService,
    private readonly paymentProvider: PaymentProvider,
    private readonly auditService: AuditService
  ) {}

  @Post(':policyId')
  @UsePipes(new ValidationPipe())
  async processRefund(
    @Param('policyId') policyId: string,
    @Body() refundDto: RefundDto
  ) {
    const refundAmount = refundDto.amount;
    const success = await this.paymentProvider.processRefund(policyId, refundAmount);
    
    // Record audit trail
    await this.auditService.logAudit(
      'REFUND_PROCESSING',
      `Refund of ${refundAmount} cents processed for policy ${policyId}`,
      success ? 'SUCCESS' : 'FAILURE'
    );

    return {
      policyId,
      amount: refundAmount,
      success
    };
  }
}