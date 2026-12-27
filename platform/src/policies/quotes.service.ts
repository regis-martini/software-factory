import { Injectable } from '@nestjs/common';
import { ProductConfig } from '../config/product-config';

@Injectable()
export class QuotesService {
  constructor(private readonly productConfig: ProductConfig) {}

  calculateAnnualPremium(sumInsured: number, ratePerThousand: number): number {
    // Convert sumInsured from dollars to cents
    const sumInsuredCents = sumInsured * 100;
    
    // Calculate base premium in dollars
    const basePremiumDollars = (sumInsuredCents / 1000) * ratePerThousand;
    
    // Round to nearest cent using half-up rounding
    const basePremiumCents = Math.round(basePremiumDollars * 100);
    
    // Convert minPremium from product config (dollars) to cents
    const minPremiumCents = this.productConfig.minPremium * 100;
    
    // Return the maximum of the two values
    return Math.max(basePremiumCents, minPremiumCents);
  }
}
