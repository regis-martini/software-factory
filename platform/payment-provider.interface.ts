export interface PaymentProvider {
  processRefund(policyId: string, amount: number): Promise<boolean>;
}