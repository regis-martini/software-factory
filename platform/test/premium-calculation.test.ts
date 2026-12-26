import { Test, TestingModule } from '@nestjs/testing';
import { PremiumService } from '../src/premium.service';
import { ProductConfig } from '../src/config.model';

describe('PremiumService', () => {
  let service: PremiumService;
  const mockConfig: ProductConfig = {
    name: 'HOME_BASIC',
    ratePerThousand: 150,
    minimumAnnualPremium: 600000, // €6000
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: 'PRODUCT_CONFIG',
          useValue: mockConfig,
        },
        PremiumService,
      ],
    }).compile();

    service = module.get<PremiumService>(PremiumService);
  });

  it('should calculate premium for HOME_BASIC', () => {
    const result = service.calculatePremium({
      sumInsured: 150000, // €1500
      product: mockConfig,
    });

    expect(result).toBe(600000);
    expect(result).toBeGreaterThan(150000 / 1000 * 150);
  });

  it('should calculate premium for HOME_COMFORT', () => {
    const mockConfigComfort: ProductConfig = {
      name: 'HOME_COMFORT',
      ratePerThousand: 220,
      minimumAnnualPremium: 900000, // €9000
    };

    const result = service.calculatePremium({
      sumInsured: 200000, // €2000
      product: mockConfigComfort,
    });

    expect(result).toBe(900000);
    expect(result).toBeGreaterThan(200000 / 1000 * 220);
  });
});
