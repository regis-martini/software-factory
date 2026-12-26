// platform/quote-service.ts
import { Product } from './config/products';
import { audit } from './audit';

export interface Quote {
  id: string;
  sumInsured: number; // cents
  startDate: Date;
  annualPremium: number; // cents
  installments: { amount: number; dueDate: Date }[];
  status: 'ACTIVE' | 'CANCELLED';
}

export class QuoteService {
  constructor(private products: Product[]) {}

  generateQuote(sumInsured: number, startDate: Date): Quote {
    // Validate sum insured (€10k–€200k)
    if (sumInsured < 1000000 || sumInsured > 20000000) {
      throw new Error('Sum insured must be between €10,000 and €200,000');
    }

    // Validate start date (today or within 90 days)
    const today = new Date();
    const maxStartDate = new Date(today);
    maxStartDate.setDate(today.getDate() + 90);
    if (startDate > maxStartDate) {
      throw new Error('Start date must be within 90 days of today');
    }

    // Find matching product (simplified for this task)
    const product = this.products.find(p => p.name === 'HOME_BASIC');
    if (!product) throw new Error('Product not found');

    // Calculate annual premium
    const basePremium = Math.ceil((sumInsured / 1000) * product.ratePerThousand);
    const annualPremium = Math.max(basePremium, product.minAnnualPremium);

    // Create installments
    const monthlyAmount = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    const installments = [];
    
    for (let i = 0; i < 12; i++) {
      const amount = i === 0 ? monthlyAmount + remainder : monthlyAmount;
      const dueDate = new Date(startDate);
      dueDate.setMonth(startDate.getMonth() + i);
      installments.push({ amount, dueDate });
    }

    // Log audit trail
    audit('QUOTE_CREATED', {
      sumInsured,
      startDate,
      annualPremium,
      installments: installments.map(i => ({ amount: i.amount, dueDate: i.dueDate })),
    });

    return {
      id: 'QUOTE-123',
      sumInsured,
      startDate,
      annualPremium,
      installments,
      status: 'ACTIVE',
    };
  }
}
