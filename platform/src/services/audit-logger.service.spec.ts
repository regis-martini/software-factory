// Audit Logger Tests
// Verifies logging of account, policy, and payment actions

import { Test, TestingModule } from '@nestjs/testing';
import { AuditLogger } from './audit-logger';
import { ConfigService } from '@nestjs/config';

describe('AuditLogger', () => {
  let logger: jest.SpyInstance;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuditLogger,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue({})
          }
        }
      ]
    }).compile();

    logger = module.get(AuditLogger);
  });

  it('should log account creation', () => {
    const account = {
      id: 1,
      name: 'Test User',
      email: 'test@example.com'
    };
    logger.log('account.created', account);
    expect(logger).toHaveBeenCalledWith('account.created', account);
  });

  it('should log policy updates', () => {
    const policy = {
      id: 1,
      status: 'cancelled',
      refundAmount: 15000
    };
    logger.log('policy.cancelled', policy);
    expect(logger).toHaveBeenCalledWith('policy.cancelled', policy);
  });

  it('should log payment processing', () => {
    const payment = {
      policyId: 123,
      amount: 1950,
      status: 'success'
    };
    logger.log('payment.processed', payment);
    expect(logger).toHaveBeenCalledWith('payment.processed', payment);
  });

  it('should retrieve audit logs', () => {
    const logs = logger.getLogs();
    expect(logs).toBeInstanceOf(Array);
  });
});