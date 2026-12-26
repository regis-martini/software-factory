import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Account } from '../account/account.model';
import { Quote } from '../quote/quote.model';
import { AuditLog } from '../audit/audit.log';

@Entity()
export class Policy {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  accountId: string;

  @Column()
  quoteId: string;

  @Column()
  status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED';

  @Column()
  termStart: Date;

  @Column()
  termEnd: Date;

  @Column({ type: 'integer' })
  annualPremium: number;

  @Column({ type: 'integer' })
  totalPremium: number;

  @Column({ type: 'integer' })
  paidPremium: number;

  @OneToMany(() => Installment, installment => installment.policy)
  installments: { amount: number, dueDate: Date, status: 'PAID' | 'PENDING' | 'FAILED' }[];

  @ManyToOne(() => Account, account => account.policies)
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @ManyToOne(() => Quote, quote => quote.policies)
  @JoinColumn({ name: 'quoteId' })
  quote: Quote;

  @OneToMany(() => AuditLog, audit => audit.entityId)
  auditLogs: AuditLog[];
}