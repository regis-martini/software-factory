import { Injectable } from '@nestjs/common';
import { Product } from '../products/product.entity';
import { ProductsService } from '../products/products.service';
import { Policy } from '../policies/policy.entity';
import { PolicyService } from '../policies/policy.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class QuoteCalculator {
  constructor(
    private readonly productsService: ProductsService,
    private readonly policyService: PolicyService,
    private readonly auditService: AuditService,
  ) {}

  async calculateQuote(sumInsured: number, product: Product): Promise<number> {
    // REQ-3: Annual premium = max(sumInsured/1000 × ratePerThousand, minimumAnnualPremium)
    const ratePerThousand = product.ratePerThousand;
    const minimumAnnualPremium = product.minimumAnnualPremium;
    
    // Calculate base premium
    const basePremium = Math.max(
      Math.round((sumInsured / 1000) * ratePerThousand),
      minimumAnnualPremium
    );

    // REQ-3: Round to nearest cent using half-up
    const annualPremium = Math.round(basePremium);

    // Audit trail for quote calculation
    await this.auditService.createAuditEntry({
      action: 'QUOTE_CALCULATED',
      entityId: product.id,
      oldValue: { ratePerThousand: ratePerThousand },
      newValue: { annualPremium: annualPremium },
      timestamp: new Date(),
      reason: 'Quote calculated based on sum insured and product rate',
    });

    return annualPremium;
  }

  async createPolicy(sumInsured: number, product: Product): Promise<Policy> {
    const annualPremium = await this.calculateQuote(sumInsured, product);
    
    // REQ-3: Term is 12 months from today
    const startDate = new Date();
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 12);

    // Create policy entity
    const policy: Policy = {
      id: `POLICY_${Date.now()}`,
      productId: product.id,
      sumInsured: sumInsured,
      annualPremium: annualPremium,
      startDate: startDate,
      endDate: endDate,
      status: 'ACTIVE',
    };

    // Audit trail for policy creation
    await this.auditService.createAuditEntry({
      action: 'POLICY_CREATED',
      entityId: policy.id,
      oldValue: { status: 'PENDING' },
      newValue: { status: 'ACTIVE' },
      timestamp: new Date(),
      reason: 'Policy created with calculated quote',
    });

    return policy;
  }
}
