// Payment Service Tests
// Verifies payment processing and audit logging

import { Test, TestingModule } from '@nestjs/testing';
import { PaymentService } from './payment.service';
import { AuditLogger } from './audit-logger';
import { ConfigService } from '@nestjs/config';

describe('PaymentService', () => {
  let service: PaymentService;
  let auditLogger: jest.SpyInstance;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: AuditLogger,
          useValue: {
            log: jest.fn(),
            getLogs: jest.fn()
          }
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue({
              PAYMENT_SUCCESS: true
            })
          }
        }
      ]
    }).compile();

    service = module.get(PaymentService);
    auditLogger = module.get(AuditLogger);
  });

  it('should process a successful payment', () => {
    const policyId = 123;
    const amount = 1950;
    const payment = service.processPayment(policyId, amount);
    expect(payment).toHaveProperty('status', 'success');
    expect(payment).toHaveProperty('amount', amount);
    expect(payment).toHaveProperty('policyId', policyId);
  });

  it('should log payment attempts', () => {
    service.processPayment(123, 1950);
    expect(auditLogger.log).toHaveBeenCalledWith('payment.processed', expect.any(Object));
  });

  it('should handle failed payments', () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PaymentService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue({
              PAYMENT_SUCCESS: false
            })
          }
        }
      ]
    }).compile();

    service = module.get(PaymentService);
    const payment = service.processPayment(123, 1950);
    expect(payment).toHaveProperty('status', 'failed');
  });
});