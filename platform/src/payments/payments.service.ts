import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class PaymentsService {
  private paymentSuccess = true;

  setPaymentSuccess(success: boolean) {
    this.paymentSuccess = success;
  }

  processPayment(installment: any) {
    if (this.paymentSuccess) {
      return { status: 'PAID', amount: installment.amount };
    }
    return { status: 'FAILED', amount: installment.amount };
  }
}