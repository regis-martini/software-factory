import { Test, TestingModule } from '@nestjs/testing';
import { PaymentProviderService } from '../src/payment-provider.service';
import { MockPaymentProvider } from './mocks/payment-provider.mock';

describe('PaymentProviderService', () => {
  let service: PaymentProviderService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: 'PAYMENT_PROVIDER',
          useClass: MockPaymentProvider,
        },
        PaymentProviderService,
      ],
    }).compile();

    service = module.get<PaymentProviderService>(PaymentProviderService);
  });

  it('should process successful payment', async () => {
    const result = await service.processPayment({
      policyId: 'POL123',
      installmentNumber: 1,
      amount: 150000, // €1,500
      currency: 'EUR',
    });

    expect(result).toBe(true);
    expect(MockPaymentProvider.process).toHaveBeenCalledWith({
      policyId: 'POL123',
      installmentNumber: 1,
      amount: 150000,
      currency: 'EUR',
    });
  });

  it('should handle failed payment', async () => {
    MockPaymentProvider.success = false;
    const result = await service.processPayment({
      policyId: 'POL123',
      installmentNumber: 2,
      amount: 150000,
      currency: 'EUR',
    });

    expect(result).toBe(false);
    expect(MockPaymentProvider.process).toHaveBeenCalledWith({
      policyId: 'POL123',
      installmentNumber: 2,
      amount: 150000,
      currency: 'EUR',
    });
  });
});
