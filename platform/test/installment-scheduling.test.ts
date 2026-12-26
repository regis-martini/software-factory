import { Test, TestingModule } from '@nestjs/testing';
import { InstallmentService } from '../src/installment.service';
import { Policy } from '../src/policy.model';

describe('InstallmentService', () => {
  let service: InstallmentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstallmentService,
      ],
    }).compile();

    service = module.get<InstallmentService>(InstallmentService);
  });

  it('should split annual premium into installments', () => {
    const policy: Policy = {
      id: 'POL123',
      annualPremium: 150000, // €1500
      startDate: new Date('2026-12-26'),
    };

    const installments = service.splitIntoInstallments(policy);

    expect(installments.length).toBe(12);
    expect(installments[0].amount).toBe(12500);
    expect(installments.slice(1).map(i => i.amount)).toEqual(
      Array(11).fill(12500)
    );
  });

  it('should handle remainder in installments', () => {
    const policy: Policy = {
      id: 'POL456',
      annualPremium: 150001, // €1500.01
      startDate: new Date('2026-12-26'),
    };

    const installments = service.splitIntoInstallments(policy);

    expect(installments.length).toBe(12);
    expect(installments[0].amount).toBe(12501);
    expect(installments.slice(1).map(i => i.amount)).toEqual(
      Array(11).fill(12500)
    );
  });
});
