import { Test, TestingModule } from '@nestjs/testing';
import { QuotesService } from './quotes.service';

describe('QuotesService', () => {
  let service: QuotesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [QuotesService]
    }).compile();

    service = module.get<QuotesService>(QuotesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should calculate premium', () => {
    const premium = service.calculatePremium(15000, 20, 1000);
    expect(premium).toBe(3000);
  });

  it('should validate quote', () => {
    expect(() => service.validateQuote(15000, new Date())).not.toThrow();
    expect(() => service.validateQuote(5000, new Date())).toThrow();
    expect(() => service.validateQuote(250000, new Date())).toThrow();
    expect(() => service.validateQuote(15000, new Date(Date.now() - 100000000))).toThrow();
  });
});