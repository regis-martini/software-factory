import { Test, TestingModule } from '@nestjs/testing';
import { PoliciesService } from './policies.service';

describe('PoliciesService', () => {
  let service: PoliciesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PoliciesService]
    }).compile();

    service = module.get<PoliciesService>(PoliciesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create policy', () => {
    const policy = service.createPolicy({
      id: '1',
      accountId: '1',
      productId: 'HOME_BASIC',
      sumInsured: 15000,
      start: new Date(),
      term: 12
    });
    expect(policy).toEqual({
      id: '1',
      accountId: '1',
      productId: 'HOME_BASIC',
      sumInsured: 15000,
      start: new Date(),
      term: 12,
      status: 'ACTIVE'
    });
  });

  it('should calculate installments', () => {
    const policy = service.createPolicy({
      id: '1',
      accountId: '1',
      productId: 'HOME_BASIC',
      sumInsured: 15000,
      start: new Date(),
      term: 12
    });
    const installments = service.calculateInstallments(policy);
    expect(installments.length).toBe(12);
    expect(installments[0].amount).toBe(250);
    expect(installments[1].amount).toBe(250);
    expect(installments[11].amount).toBe(250);
  });

  it('should update policy', () => {
    const policy = service.createPolicy({
      id: '1',
      accountId: '1',
      productId: 'HOME_BASIC',
      sumInsured: 15000,
      start: new Date(),
      term: 12
    });
    const updated = service.updatePolicy('1', { status: 'CANCELLED' });
    expect(updated).toEqual({
      id: '1',
      accountId: '1',
      productId: 'HOME_BASIC',
      sumInsured: 15000,
      start: new Date(),
      term: 12,
      status: 'CANCELLED'
    });
  });

  it('should delete policy', () => {
    const policy = service.createPolicy({
      id: '1',
      accountId: '1',
      productId: 'HOME_BASIC',
      sumInsured: 15000,
      start: new Date(),
      term: 12
    });
    expect(service.deletePolicy('1')).toBe(true);
    expect(service.getPolicy('1')).toBeNull();
  });
});