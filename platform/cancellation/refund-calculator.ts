// refund-calculator.ts
export function calculateRefund(totalPaidCents: number, earnedPremiumCents: number, cancellationFeeCents: number): { refund: number, isFinalInstallment: boolean } {
    const refund = totalPaidCents - earnedPremiumCents - cancellationFeeCents;
    
    if (refund < 0) {
        // If refund is negative, apply as final installment
        return {
            refund: Math.abs(refund),
            isFinalInstallment: true
        };
    }
    
    return {
        refund: Math.round(refund),
        isFinalInstallment: false
    };
}