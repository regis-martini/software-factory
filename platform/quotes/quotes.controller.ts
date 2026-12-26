// platform/quotes/quotes.controller.ts
import { Controller, Post, Body, UsePipes, ValidationPipe } from '@nestjs/common';
import { QuoteService } from '../quote-service';
import { Quote } from '../quote-service';

@Controller('api/quotes')
export class QuotesController {
  constructor(private readonly quoteService: QuoteService) {}

  @Post()
  @UsePipes(new ValidationPipe())
  generateQuote(@Body() body: { sumInsured: number; startDate: string }) {
    const startDate = new Date(body.startDate);
    const quote = this.quoteService.generateQuote(body.sumInsured, startDate);
    return {
      quoteId: quote.id,
      annualPremium: quote.annualPremium,
      installments: quote.installments,
    };
  }
}
