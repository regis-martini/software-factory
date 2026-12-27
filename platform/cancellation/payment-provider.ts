// payment-provider.ts
export interface PaymentProvider {
    processPayment(amountCents: number): Promise<{ success: boolean, transactionId: string }>
}

export class MockPaymentProvider implements PaymentProvider {
    async processPayment(amountCents: number): Promise<{ success: boolean, transactionId: string }> {
        // Simulate 95% success rate for testing
        const success = Math.random() < 0.95;
        const transactionId = `TP${Date.now()}-${Math.random().toString(36).substr(2, 9)}
        return {
            success,
            transactionId
        };
    }
}