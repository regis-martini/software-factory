import { Test, TestingModule } from '@nestjs/testing';
import { PaymentsService } from './payments.service';

describe('PaymentsService', () => {
  let service: PaymentsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PaymentsService]
    }).compile();

    service = module.get<PaymentsService>(PaymentsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should process payment', () => {
    const payment = service.processPayment({
      policyId: '1',
      amount: 250,
      method: 'credit_card'
    });
    expect(payment).toEqual({
      id: '1',
      policyId: '1',
      amount: 250,
      method: 'credit_card',
      status: 'SUCCESS'
    });
  });

  it('should fail payment', () => {
    const payment = service.processPayment({
      policyId: '1',
      amount: 250,
      method: 'credit_card'
    });
    expect(payment).toEqual({
      id: '1',
      policyId: '1',
      amount: 250,
      method: 'credit_card',
      status: 'FAILURE'
    });
  });

  it('should log audit', () => {
    const audit = service.logAudit({
      action: 'payment_processed',
      entity: 'policy',
      entityId: '1',
      details: 'Payment of 250 processed'
    });
    expect(audit).toEqual({
      id: '1',
      action: 'payment_processed',
      entity: 'policy',
      entityId: '1',
      details: 'Payment of 250 processed'
    });
  });
});