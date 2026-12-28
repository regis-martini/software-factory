import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Policy, PolicyDocument } from './schemas/policy.schema';
import { ProductsService } from './products.service';
import { AuditService } from './audit.service';
import { PaymentProviderService } from './payment-provider.service';

export interface CancellationResult {
  policyId: string;
  status: string;
  effectiveDate: Date;
  adjusted: boolean;
  earnedPremiumCents: number;
  cancellationFeeCents: number;
  refundCents: number;
  finalInstallmentCents?: number;
}

/** Whole days between two dates (date-only, UTC). */
function diffDays(from: Date, to: Date): number {
  const d = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate());
  return Math.round((d(to) - d(from)) / 86400000);
}

/** Half-up integer division: floor((2*numerator + denominator) / (2*denominator)). */
function halfUpDiv(numerator: number, denominator: number): number {
  return Math.floor((2 * numerator + denominator) / (2 * denominator));
}

@Injectable()
export class CancellationService {
  constructor(
    @InjectModel(Policy.name) private readonly policyModel: Model<PolicyDocument>,
    private readonly productsService: ProductsService,
    private readonly auditService: AuditService,
    private readonly paymentProviderService: PaymentProviderService,
  ) {}

  /**
   * IP-101 mid-term cancellation.
   * - Requested date in the past or after the policy end date is rejected.
   * - Effective date = max(requested, today + noticePeriodDays); `adjusted`
   *   reports when the notice period moved it.
   * - Earned premium = annualPremium × days(start→effective) / days in policy
   *   year (actual term days, 365/366), integer half-up at the end.
   * - Refund = totalPaid − earned − cancellationFee. Negative ⇒ nothing
   *   refunded; abs(refund) (fee included) becomes a final installment due on
   *   the effective date.
   * - Status: PENDING_CANCELLATION until the effective date, then CANCELLED.
   * - Installments due on/after the effective date are not collected, so
   *   totalPaid sums only installments due before the effective date.
   */
  async cancelPolicy(
    policyId: string,
    reason: string,
    requestedDate?: Date,
  ): Promise<CancellationResult> {
    const policy = await this.policyModel.findById(policyId);
    if (!policy) {
      throw new NotFoundException(`Policy not found: ${policyId}`);
    }
    if (policy.status !== 'ACTIVE') {
      throw new BadRequestException(`Policy is not ACTIVE (status: ${policy.status})`);
    }

    const today = new Date();
    const requested = requestedDate ?? today;
    if (diffDays(today, requested) < 0) {
      throw new BadRequestException('Cancellation date cannot be in the past');
    }
    if (diffDays(policy.endDate, requested) > 0) {
      throw new BadRequestException('Cancellation date cannot be after the policy end date');
    }

    const productCode = policy.productId ?? policy.product ?? '';
    const noticeDays = await this.productsService.getNoticePeriod(productCode);
    const earliest = new Date(today);
    earliest.setDate(earliest.getDate() + noticeDays);
    const adjusted = diffDays(requested, earliest) > 0;
    const effectiveDate = adjusted ? earliest : requested;

    const flatInstallments: number[] = ((policy.installments ?? []) as any[]).flat();
    const annualPremiumCents =
      policy.annualPremiumCents ??
      flatInstallments.reduce((sum: number, n: number) => sum + n, 0);
    const daysCovered = diffDays(policy.startDate, effectiveDate);
    const daysInPolicyYear = diffDays(policy.startDate, policy.endDate);
    const earnedPremiumCents = halfUpDiv(annualPremiumCents * daysCovered, daysInPolicyYear);

    let totalPaidCents = 0;
    flatInstallments.forEach((amount, i) => {
      const due = new Date(policy.startDate);
      due.setMonth(due.getMonth() + i);
      if (diffDays(due, effectiveDate) > 0) {
        totalPaidCents += amount;
      }
    });

    const cancellationFeeCents = await this.productsService.getCancellationFee(productCode);
    const refundRaw = totalPaidCents - earnedPremiumCents - cancellationFeeCents;
    const refundCents = Math.max(0, refundRaw);
    const finalInstallmentCents = refundRaw < 0 ? -refundRaw : undefined;

    policy.effectiveDate = effectiveDate;
    policy.cancellationFee = cancellationFeeCents;
    policy.finalInstallment = finalInstallmentCents;
    policy.status = diffDays(today, effectiveDate) > 0 ? 'PENDING_CANCELLATION' : 'CANCELLED';
    await policy.save();

    await this.auditService.log(
      'CANCEL_POLICY',
      { policyId, reason, effectiveDate, adjusted, earnedPremiumCents, refundCents, finalInstallmentCents },
      `Cancellation requested: ${reason}`,
    );

    if (refundCents > 0) {
      await this.paymentProviderService.processRefund(
        refundCents,
        policy.accountId,
        policyId,
      );
    }

    return {
      policyId,
      status: policy.status,
      effectiveDate,
      adjusted,
      earnedPremiumCents,
      cancellationFeeCents,
      refundCents,
      finalInstallmentCents,
    };
  }
}
