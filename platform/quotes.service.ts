import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Quote } from './quotes.schema';
import { AuditService } from './audit.service';
import { ProductsService } from './products.service';

@Injectable()
export class QuotesService {
  constructor(
    @InjectModel('Quote') private readonly quoteModel: Model<Quote>,
    private readonly productsService: ProductsService,
    private readonly auditService: AuditService,
  ) {}

  async getQuoteById(quoteId: string): Promise<Quote> {
    const quote = await this.quoteModel.findById(quoteId).exec();
    if (!quote) {
      throw new Error(`Quote not found: ${quoteId}`);
    }
    return quote;
  }

  async generateQuote(sumInsured: number, product: string): Promise<Quote> {
    const productConfig = await this.productsService.getProductConfig(product);
    const ratePerThousand = productConfig.ratePerThousand;
    const minimumAnnualPremium = productConfig.minimumAnnualPremium;

    // Calculate annual premium
    const annualPremium = Math.max(
      Math.round((sumInsured / 1000) * ratePerThousand),
      minimumAnnualPremium
    );

    // Create quote with 12-month term
    const quote = new this.quoteModel({
      sumInsured,
      product,
      annualPremium,
      termStart: new Date(),
      termEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      status: 'ACTIVE',
    });

    await quote.save();

    await this.auditService.log(
      'CREATE_QUOTE',
      { sumInsured, product, annualPremium },
      'Quote generated with calculated premium'
    );

    return quote;
  }
}