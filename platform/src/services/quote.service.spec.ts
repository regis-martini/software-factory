// Quote Service Tests
// Verifies quote generation and installment calculations

import { Test, TestingModule } from '@nestjs/testing';
import { QuoteService } from './quote.service';
import { AuditLogger } from './audit-logger';
import { ConfigService } from '@nestjs/config';

describe('QuoteService', () => {
  let service: QuoteService;
  let auditLogger: jest.SpyInstance;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuoteService,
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
              QUOTE_RATE_PER_THOUSAND: 15
            })
          }
        }
      ]
    }).compile();

    service = module.get(QuoteService);
    auditLogger = module.get(AuditLogger);
  });

  it('should generate a valid quote', () => {
    const quote = service.generateQuote(150000);
    expect(quote).toHaveProperty('sumInsured', 150000);
    expect(quote).toHaveProperty('annualPremium', 22500);
    expect(quote).toHaveProperty('installments');
    expect(quote.installments.length).toBe(12);
  });

  it('should calculate installments correctly', () => {
    const quote = service.generateQuote(150000);
    const firstInstallment = quote.installments[0];
    expect(firstInstallment.amount).toBe(1950);
    expect(firstInstallment.dueDate).toBeDefined();
    
    const secondInstallment = quote.installments[1];
    expect(secondInstallment.amount).toBe(1875);
    expect(secondInstallment.dueDate).toBeDefined();
  });

  it('should log quote generation', () => {
    service.generateQuote(150000);
    expect(auditLogger.log).toHaveBeenCalledWith('quote.generated', expect.any(Object));
  });
});