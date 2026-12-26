// platform/quotes.service.ts
import { ProductConfig } from './products';

export interface Quote {
  id: string;
  sumInsured: number; // cents
  annualPremium: number; // cents
  startDate: Date;
  endDate: Date;
  status: 'ACTIVE';
}

export class QuoteService {
  constructor(private readonly products: ProductConfig[]) {}

  generateQuote(sumInsuredEuros: number, startDate: Date, endDate: Date): Quote {
    // Convert euros to cents
    const sumInsuredCents = sumInsuredEuros * 100;

    // Find applicable product config
    const product = this.products.find(p => 
      p.startDate <= startDate && p.endDate >= endDate
    );

    if (!product) {
      throw new Error('No matching product configuration');
    }

    // Calculate premium using domain rules
    const ratePerThousand = product.ratePerThousand;
    const calculatedPremium = Math.max(
      Math.round((sumInsuredCents / 1000) * ratePerThousand),
      product.minAnnualPremium
    );

    // Ensure monetary precision (AC-7)
    const annualPremium = Math.round(calculatedPremium);

    return {
      id: `quote-${Date.now()}`,
      sumInsured: sumInsuredCents,
      annualPremium: annualPremium,
      startDate,
      endDate,
      status: 'ACTIVE'
    };
  }
}
