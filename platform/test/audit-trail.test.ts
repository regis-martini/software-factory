import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from '../src/audit.service';
import { AuditEntry } from '../src/audit.model';

describe('AuditService', () => {
  let service: AuditService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: 'AUDIT_REPOSITORY',
          useValue: {
            create: jest.fn(),
          },
        },
        AuditService,
      ],
    }).compile();

    service = module.get<AuditService>(AuditService);
  });

  it('should log account creation', () => {
    const entry: AuditEntry = {
      action: 'CREATE',
      entity: 'ACCOUNT',
      entityId: 'ACC123',
      details: { email: 'user@example.com' },
      timestamp: new Date().toISOString(),
    };

    service.logAccountCreation('ACC123', { email: 'user@example.com' });
    expect(AuditService.prototype.logAccountCreation).toHaveBeenCalledWith('ACC123', { email: 'user@example.com' });
  });

  it('should log policy issuance', () => {
    const entry: AuditEntry = {
      action: 'CREATE',
      entity: 'POLICY',
      entityId: 'POL123',
      details: { sumInsured: 150000, startDate: '2026-12-26' },
      timestamp: new Date().toISOString(),
    };

    service.logPolicyIssuance('POL123', { sumInsured: 150000, startDate: '2026-12-26' });
    expect(AuditService.prototype.logPolicyIssuance).toHaveBeenCalledWith('POL123', { sumInsured: 150000, startDate: '2026-12-26' });
  });

  it('should log payment processing', () => {
    const entry: AuditEntry = {
      action: 'PROCESS_PAYMENT',
      entity: 'INSTALLMENT',
      entityId: 'INST123',
      details: { policyId: 'POL123', amount: 150000, status: 'PAID' },
      timestamp: new Date().toISOString(),
    };

    service.logPaymentProcessing('INST123', { policyId: 'POL123', amount: 150000, status: 'PAID' });
    expect(AuditService.prototype.logPaymentProcessing).toHaveBeenCalledWith('INST123', { policyId: 'POL123', amount: 150000, status: 'PAID' });
  });
});
