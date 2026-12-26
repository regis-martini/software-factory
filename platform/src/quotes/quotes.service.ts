import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class QuotesService {
  constructor(private configService: ConfigService) {}

  calculatePremium(sumInsured: number, ratePerThousand: number, minPremium: number) {
    const basePremium = Math.ceil(sumInsured / 1000 * ratePerThousand);
    return Math.max(basePremium, minPremium);
  }

  validateQuote(sumInsured: number, startDate: Date) {
    if (sumInsured < 10000 || sumInsured > 200000) {
      throw new Error('Sum insured must be between €10,000 and €200,000');
    }
    if (startDate < new Date()) {
      throw new Error('Start date must be today or within 90 days');
    }
    return true;
  }
}