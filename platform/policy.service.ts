import { Injectable } from '@nestjs/common';
import { Policy } from './policy.model';
import { ProductsService } from './products.service';

@Injectable()
export class PolicyService {
  constructor(private readonly productsService: ProductsService) {}

  createPolicy(accountId: string, sumInsured: number): Policy {
    // Validate sumInsured range
    if (sumInsured < 10000 || sumInsured > 200000) {
      throw new Error('Sum insured must be between €10,000 and €200,000');
    }

    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setMonth(startDate.getMonth() + 12);

    // Calculate annual premium based on product configuration
    const product = this.productsService.getProduct();
    const annualPremium = Math.max(
      Math.floor(sumInsured / 1000) * product.ratePerThousand,
      product.minimumAnnualPremium
    );

    // Split into installments
    const baseAmount = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    const firstInstallment = baseAmount + remainder;
    const otherInstallments = baseAmount;

    // Create installments array
    const installments = [firstInstallment, ...Array(11).fill(otherInstallments)];

    return {
      id: Date.now().toString(),
      accountId,
      startDate,
      endDate,
      status: 'ACTIVE',
      installments,
    };
  }
}