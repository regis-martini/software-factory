import { Controller, Post, Body, Param, HttpException, HttpStatus } from '@nestjs/common';
import { PolicyService } from './policy.service';
import { PolicyModel } from './policy.model';
import { InstallmentModel } from './installment.model';

@Controller('policies')
export class PolicyController {
  constructor(private readonly policyService: PolicyService) {}

  @Post()
  async createPolicy(@Body() policyData: PolicyModel): Promise<PolicyModel> {
    try {
      const policy = await this.policyService.createPolicy(policyData);
      return policy;
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.BAD_REQUEST);
    }
  }

  @Post('installments/:id/pay')
  async processPayment(
    @Param('id') installmentId: string,
    @Body() paymentData: { amountCents: number }
  ): Promise<void> {
    try {
      await this.policyService.processPayment(installmentId);
    } catch (error) {
      throw new HttpException(error.message, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}