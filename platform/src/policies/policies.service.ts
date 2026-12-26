import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { formatDate } from './utils/format-date.utils';

@Injectable()
export class PoliciesService {
  calculateInstallments(annualPremium: number) {
    const monthlyBase = Math.floor(annualPremium / 12);
    const remainder = annualPremium % 12;
    
    const installments = [];
    for (let i = 1; i <= 12; i++) {
      const amount = i === 1 ? monthlyBase + remainder : monthlyBase;
      installments.push({
        number: i,
        amount: amount,
        dueDate: formatDate(new Date(Date.now() + (i-1)*30*24*60*60*1000))
      });
    }
    return installments;
  }
}