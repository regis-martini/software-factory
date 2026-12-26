import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Quote, QuoteDocument } from './schemas/quote.schema';
import { ProductsService } from './products.service';

@Injectable()
export class QuotesService {
  constructor(
    @InjectModel(Quote.name) private quoteModel: Model<QuoteDocument>,
    private productsService: ProductsService,
  ) {}

  async generateQuote(sumInsured: number, productId: string): Promise<Quote> {
    const product = await this.productsService.getProduct(productId);
    const ratePerThousand = product.ratePerThousand;
    const minPremium = product.minPremium;
    
    // Calculate annual premium
    const basePremium = Math.floor(sumInsured / 1000 * ratePerThousand);
    const annualPremium = Math.max(basePremium, minPremium);
    
    // Round to nearest cent (already integer cents)
    const quote = new this.quoteModel({
      sumInsured,
      productId,
      annualPremium,
      startDate: new Date(),
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    });
    await quote.save();
    return quote;
  }
}