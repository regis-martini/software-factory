// platform/quotes.service.ts

import { Product } from '../products';

export interface Quote {
  id: string;
  sumInsured: number; // cents
  annualPremium: number; // cents
  startDate: Date;
  endDate: Date;
  status: 'ACTIVE';
}

export class QuoteService {
  constructor(private products: Product[]) {}

  generateQuote(sumInsured: number, ratePerThousand: number, minPremium: number): Quote {
    // Validate sum insured range (€10,000–€200,000)
    if (sumInsured < 1000000 || sumInsured > 20000000) {
      throw new Error('Sum insured must be between €10,000 and €200,000');
    }

    // Calculate premium
    const basePremium = Math.round((sumInsured / 1000) * ratePerThousand);
    const annualPremium = Math.max(basePremium, minPremium);

    // Set term dates (today to today + 90 days)
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 90);

    return {
      id: crypto.randomUUID(),
      sumInsured,
      annualPremium,
      startDate,
      endDate,
      status: 'ACTIVE'
    };
  }
}
