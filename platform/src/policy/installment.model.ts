import { Entity, Column, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { Policy } from '../policy/policy.model';

@Entity()
export class Installment {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'integer' })
  policyId: number;

  @Column({ type: 'integer' })
  index: number;

  @Column({ type: 'integer' })
  amount: number;

  @Column()
  dueDate: Date;

  @Column({ type: 'enum', enum: ['PAID', 'PENDING', 'FAILED'] })
  status: 'PAID' | 'PENDING' | 'FAILED';

  @ManyToOne(() => Policy, policy => policy.installments)
  @JoinColumn({ name: 'policyId' })
  policy: Policy;
}