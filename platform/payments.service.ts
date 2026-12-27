import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Payment } from './payments.schema';
import { AuditService } from './audit.service';
import { PoliciesService } from './policies.service';
import { PaymentProvider } from './payment-provider.interface';
import { PaymentProviderMock } from './payment-provider.mock';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectModel('Payment') private readonly paymentModel: Model<Payment>,
    private readonly policiesService: PoliciesService,
    private readonly auditService: AuditService,
    private readonly paymentProvider: PaymentProvider = new PaymentProviderMock(),
  ) {}

  async processPayment(policyId: string, installmentNumber: number): Promise<Payment> {
    const policy = await this.policiesService.getPolicyById(policyId);
    const installment = policy.installments[installmentNumber - 1];

    // Process payment through mocked provider
    const paymentSuccess = await this.paymentProvider.processPayment(installment);

    if (!paymentSuccess) {
      throw new Error('Payment failed');
    }

    // Update policy with paid installment
    const updatedPolicy = await this.policiesService.updatePolicyPayment(
      policyId,
      installmentNumber,
    );

    // Create payment record
    const payment = new this.paymentModel({
      policyId,
      installmentNumber,
      amount: installment,
      status: 'PAID',
      timestamp: new Date(),
    });

    await payment.save();

    await this.auditService.log(
      'PROCESS_PAYMENT',
      { policyId, installmentNumber, amount: installment },
      'Payment processed successfully'
    );

    return payment;
  }

  async updatePolicyPayment(policyId: string, installmentNumber: number): Promise<any> {
    return this.policiesService.updateOne(
      { _id: policyId },
      { $set: { [`installments.${installmentNumber - 1}`]: null } }
    );
  }
}