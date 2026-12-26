import { Injectable } from '@nestjs/common';
import { AuditService } from '../audit/audit.service';
import { Policy } from '../policies/policy.entity';
import { PolicyService } from '../policies/policy.service';
import { Product } from '../products/product.entity';
import { ProductsService } from '../products/products.service';

dateUtils = {
  calculateEffectiveDate(requestDate: Date, policy: Policy, product: Product): Date {
    const noticePeriodDays = product.noticePeriodDays;
    let effectiveDate = new Date(requestDate);

    // REQ-2: Effective date is request date + noticePeriodDays
    effectiveDate.setDate(effectiveDate.getDate() + noticePeriodDays);

    // REQ-2: If request date is earlier than notice period, adjust effective date
    if (requestDate < policy.startDate) {
      effectiveDate = policy.startDate;
      // Audit reason: "Notice period applied"
    }

    return effectiveDate;
  },

  // REQ-2: Audited with reason: "Notice period applied"
  logNoticePeriodAdjustment(policyId: string, requestDate: Date, product: Product): void {
    const auditService = new AuditService();
    auditService.createAuditEntry({
      action: 'NOTICE_PERIOD_APPLIED',
      entityId: policyId,
      oldValue: { status: 'ACTIVE' },
      newValue: { status: 'PENDING_CANCELLATION' },
      timestamp: new Date(),
      reason: 'Cancellation request date was earlier than notice period',
    });
  }
};
