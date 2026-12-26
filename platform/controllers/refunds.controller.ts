import { Controller, Post, Body, Param, UseGuards } from '@nestjs/common';
import { RefundCalculator } from '../services/refund-calculator';
import { PoliciesService } from '../services/policies.service';
import { JwtAuthGuard } from '../guards/jwt-auth.guard';
import { Policy } from '../models/policy.model';

@Controller('refunds')
export class RefundsController {
  constructor(
    private policiesService: PoliciesService,
    private refundCalculator: RefundCalculator,
  ) {}

  @Post(':policyId')
  @UseGuards(JwtAuthGuard)
  async processRefund(@Param('policyId') policyId: string): Promise<void> {
    const policy = await this.policiesService.findById(policyId);
    if (!policy || policy.status !== 'CANCELLED') {
      throw new Error('Invalid refund request');
    }

    // Calculate final installment (AC-5)
    const finalInstallment = this.refundCalculator.calculateFinalInstallment(
      policy.annualPremiumCents,
      policy.installments.length - 1 // Waived installments
    );

    // Send refund to payment provider (AC-9)
    // In production, this would interface with a payment gateway
    console.log(`Processing refund of ${finalInstallment} cents for policy ${policyId}`);

    // Update policy status
    policy.status = 'REFUNDED';
    await policy.save();
  }

  async findById(id: string): Promise<Policy> {
    return await Policy.findById(id).exec();
  }
}