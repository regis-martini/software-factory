import { Test, TestingModule } from '@nestjs/testing';
import { AuditService } from './audit.service';

describe('AuditService', () => {
  let service: AuditService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AuditService]
    }).compile();

    service = module.get<AuditService>(AuditService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create audit record', () => {
    const audit = service.createAudit({
      action: 'policy_created',
      entity: 'policy',
      entityId: '1',
      details: 'Policy created for account 1'
    });
    expect(audit).toEqual({
      id: '1',
      action: 'policy_created',
      entity: 'policy',
      entityId: '1',
      details: 'Policy created for account 1'
    });
  });

  it('should get audit records', () => {
    service.createAudit({ id: '1', action: 'policy_created' });
    service.createAudit({ id: '2', action: 'payment_processed' });
    expect(service.getAudits()).toEqual([
      { id: '1', action: 'policy_created' },
      { id: '2', action: 'payment_processed' }
    ]);
  });
});