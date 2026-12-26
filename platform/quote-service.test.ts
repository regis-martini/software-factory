// platform/quote-service.test.ts
import { QuoteService } from './quote-service';
import { Product } from './config/products';

describe('QuoteService', () => {
  let service: QuoteService;
  let products: Product[];

  beforeEach(() => {
    products = [{
      name: 'HOME_BASIC',
      ratePerThousand: 150,
      minAnnualPremium: 600000,
      noticePeriod: 30,
      cancellationFee: 0
    }];
    service = new QuoteService(products);
  });

  it('should calculate annual premium correctly', () => {
    const quote = service.generateQuote(1000000, new Date('2026-12-31'));
    expect(quote.annualPremium).toBe(150000);
  });

  it('should create installments with remainder in first payment', () => {
    const quote = service.generateQuote(1000000, new Date('2026-12-31'));
    expect(quote.installments[0].amount).toBe(150000);
    expect(quote.installments[1].amount).toBe(125000);
  });

  it('should validate sum insured range', () => {
    expect(() => service.generateQuote(500000, new Date('2026-12-31'))).toThrow();
    expect(() => service.generateQuote(30000000, new Date('2026-12-31'))).toThrow();
  });

  it('should validate start date within 90 days', () => {
    const today = new Date();
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + 90);
    expect(() => service.generateQuote(1000000, futureDate)).toThrow();
  });
});
