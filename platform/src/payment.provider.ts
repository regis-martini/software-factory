import { Injectable } from '@nestjs/common';
import { PaymentProviderConfig } from './payment.provider.config';

@Injectable()
export class PaymentProvider {
  private success: boolean;

  constructor(private readonly config: PaymentProviderConfig) {
    this.success = config.success;
  }

  async processPayment(amountCents: number): Promise<boolean> {
    // Simulate payment processing
    const success = this.success;
    
    if (!success) {
      throw new Error('Payment failed');
    }
    
    return success;
  }
}