// Quote Service
// Generates insurance quotes based on product configuration
// Calculates annual premium and installments

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuditLogger } from './audit-logger';

@Injectable()
export class QuoteService {
  private config: any;

  constructor(
    private configService: ConfigService,
    private auditLogger: AuditLogger
  ) {
    this.config = this.configService.get('config');
  }

  generateQuote(sumInsured: number): any {
    // Validate sum insured range
    if (sumInsured < 10000 || sumInsured > 200000) {
      throw new Error('Sum insured must be between €10,000 and €200,000');
    }

    // Calculate annual premium using product rate
    const ratePerThousand = this.config.QUOTE_RATE_PER_THOUSAND;
    const annualPremium = Math.round(sumInsured * ratePerThousand);
    
    // Calculate installments
    const installments = this.calculateInstallments(annualPremium);
    
    // Log quote generation
    this.auditLogger.log('quote.generated', { sumInsured, annualPremium, installments });
    
    return {
      sumInsured,
      annualPremium,
      installments
    };
  }

  private calculateInstallments(annualPremium: number): any[] {
    const monthly = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    
    return [
      { 
        id: 1,
        amount: monthly + remainder,
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days from now
      },
      ...Array(11).fill(0).map((_, i) => ({
        id: i + 2,
        amount: monthly,
        dueDate: new Date(Date.now() + (7 + i) * 24 * 60 * 60 * 1000)
      }))
    ];
  }
}