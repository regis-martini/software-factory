import { Injectable, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export interface ProductConfig {
  id: string;
  code: string;
  name?: string;
  ratePerThousand: number;
  minimumAnnualPremium: number;
  noticePeriodDays: number;
  cancellationFee: number;
}

/**
 * Loads product configuration from products.json (repo-root of platform/).
 * Normalises the committed file shape ({minAnnualPremium}) and the Part 2 spec
 * shape ({minimumAnnualPremium}) to one interface.
 */
@Injectable()
export class ProductsService {
  private readonly products: ProductConfig[] = [];

  constructor() {
    // Works from both ts-node (platform/) and compiled output (platform/dist/).
    const candidates = [
      path.join(__dirname, 'products.json'),
      path.join(__dirname, '..', 'products.json'),
    ];
    const file = candidates.find((c) => fs.existsSync(c)) ?? candidates[1];
    const raw = JSON.parse(fs.readFileSync(file, 'utf-8'));
    const list: any[] = Array.isArray(raw) ? raw : raw.products ?? Object.values(raw);
    for (const p of list) {
      this.products.push({
        id: p.id ?? p.code,
        code: p.code ?? p.id,
        name: p.name,
        ratePerThousand: p.ratePerThousand,
        minimumAnnualPremium: p.minimumAnnualPremium ?? p.minAnnualPremium,
        noticePeriodDays: p.noticePeriodDays ?? 0,
        cancellationFee: p.cancellationFee ?? 0,
      });
    }
  }

  async getProductConfig(code: string): Promise<ProductConfig> {
    const product = this.products.find((p) => p.id === code || p.code === code);
    if (!product) {
      throw new NotFoundException(`Unknown product: ${code}`);
    }
    return product;
  }

  async listProducts(): Promise<ProductConfig[]> {
    return this.products;
  }

  async getNoticePeriod(code: string): Promise<number> {
    return (await this.getProductConfig(code)).noticePeriodDays;
  }

  async getCancellationFee(code: string): Promise<number> {
    return (await this.getProductConfig(code)).cancellationFee;
  }
}
