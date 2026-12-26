// cancellation-service.ts
import { calculateEffectiveDate } from './date-utils';
import { calculateEarnedPremium } from './premium-calculator';
import { calculateRefund } from './refund-calculator';
import { logAuditEntry } from './audit-log';
import { MockPaymentProvider } from './payment-provider';
import products from './products';

export async function handleCancellation(policyId: string, requestDate: Date): Promise<{ success: boolean, refund: number, finalInstallment: number }> {
    // 1. Calculate effective cancellation date
    const effectiveDate = calculateEffectiveDate(requestDate, products[policyId].noticePeriodDays);

    // 2. Calculate earned premium (based on days in policy year)
    const daysInPolicyYear = 365; // Simplified for this example
    const daysCovered = Math.ceil((effectiveDate.getTime() - new Date('2023-01-01').getTime()) / (1000 * 60 * 60 * 24));
    const earnedPremium = calculateEarnedPremium(100000, daysCovered, daysInPolicyYear);

    // 3. Calculate refund
    const { refund, isFinalInstallment } = calculateRefund(50000, earnedPremium, products[policyId].cancellationFee);

    // 4. Process payment
    const paymentProvider = new MockPaymentProvider();
    const paymentResult = await paymentProvider.processPayment(refund);

    // 5. Log audit entry
    logAuditEntry('cancelPolicy', 'agent123', { policyId, requestDate, effectiveDate }, { refund, isFinalInstallment, paymentSuccess: paymentResult.success }, 'policy');

    return {
        success: paymentResult.success,
        refund,
        finalInstallment: isFinalInstallment ? refund : 0
    };
}