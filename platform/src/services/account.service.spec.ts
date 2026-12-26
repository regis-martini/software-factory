// Account Service Tests
// Verifies account creation and audit logging

import { Test, TestingModule } from '@nestjs/testing';
import { AccountService } from './account.service';
import { AuditLogger } from './audit-logger';
import { ConfigService } from '@nestjs/config';

describe('AccountService', () => {
  let service: AccountService;
  let auditLogger: jest.SpyInstance;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountService,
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
            get: jest.fn().mockReturnValue({})
          }
        }
      ]
    }).compile();

    service = module.get(AccountService);
    auditLogger = module.get(AuditLogger);
  });

  it('should create an account and log the action', () => {
    const account = service.createAccount({
      name: 'Test User',
      email: 'test@example.com',
      password: 'securepassword123'
    });
    expect(account).toHaveProperty('id');
    expect(account).toHaveProperty('name', 'Test User');
    expect(account).toHaveProperty('email', 'test@example.com');
    expect(auditLogger.log).toHaveBeenCalledWith('account.created', expect.any(Object));
  });

  it('should return account details correctly', () => {
    const account = service.createAccount({
      name: 'Test User',
      email: 'test@example.com',
      password: 'securepassword123'
    });
    expect(account).toHaveProperty('id');
    expect(account).toHaveProperty('name');
    expect(account).toHaveProperty('email');
  });
});