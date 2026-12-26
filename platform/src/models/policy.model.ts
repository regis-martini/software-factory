// policy.model.ts
export interface Policy {
  id: string;
  accountId: string;
  quoteId: string;
  startDate: Date;
  installments: {
    amountCents: number;
    dueDate: Date;
    status: 'PENDING' | 'PAID' | 'FAILED';
  }[];
  status: 'ACTIVE' | 'CANCELLED';
  createdAt: Date;
}
