// Policy Service Tests
// Verifies policy creation, status transitions, and cancellation calculations

import { Test, TestingModule } from '@nestjs/testing';
import { PolicyService } from './policy.service';
import { AuditLogger } from './audit-logger';
import { ConfigService } from '@nestjs/config';

describe('PolicyService', () => {
  let service: PolicyService;
  let auditLogger: jest.SpyInstance;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PolicyService,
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
              NOTICE_PERIOD_DAYS: 14
            })
          }
        }
      ]
    }).compile();

    service = module.get(PolicyService);
    auditLogger = module.get(AuditLogger);
  });

  it('should create a policy with correct details', () => {
    const policy = service.createPolicy(1, {
      sumInsured: 150000,
      annualPremium: 22500,
      installments: [
        { id: 1, amount: 1950, dueDate: new Date('2023-01-07') },
        { id: 2, amount: 1875, dueDate: new Date('2023-01-14') },
        // ... other installments
      ]
    });
    expect(policy).toHaveProperty('id');
    expect(policy).toHaveProperty('sumInsured', 150000);
    expect(policy).toHaveProperty('annualPremium', 22500);
    expect(policy).toHaveProperty('status', 'active');
  });

  it('should calculate refund for cancelled policy', () => {
    const policy = service.createPolicy(1, {
      sumInsured: 150000,
      annualPremium: 22500,
      installments: [
        { id: 1, amount: 1950, dueDate: new Date('2023-01-07') },
        { id: 2, amount: 1875, dueDate: new Date('2023-01-14') },
        // ... other installments
      ]
    });

    const cancellationDate = new Date('2023-06-01');
    const cancelledPolicy = service.cancelPolicy(policy, cancellationDate);
    expect(cancelledPolicy.status).toBe('cancelled');
    expect(cancelledPolicy.refundAmount).toBe(15000);
    expect(cancelledPolicy.refundDate).toBeDefined();
  });

  it('should log policy actions', () => {
    service.createPolicy(1, {
      sumInsured: 150000,
      annualPremium: 22500,
      installments: [
        { id: 1, amount: 1950, dueDate: new Date('2023-01-07') },
        { id: 2, amount: 1875, dueDate: new Date('2023-01-14') },
        // ... other installments
      ]
    });
    expect(auditLogger.log).toHaveBeenCalledWith('policy.created', expect.any(Object));
  });
});