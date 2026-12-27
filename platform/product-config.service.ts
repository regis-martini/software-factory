import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ProductConfigService {
  private readonly products: Record<string, { noticePeriodDays: number; cancellationFee: number }>;

  constructor() {
    this.products = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'products.json'), 'utf-8'));
  }

  getNoticePeriodDays(product: string): number {
    return this.products[product].noticePeriodDays;
  }

  getCancellationFee(product: string): number {
    return this.products[product].cancellationFee;
  }
}