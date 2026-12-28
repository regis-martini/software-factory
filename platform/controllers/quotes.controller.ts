import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { QuotesService } from '../quotes.service';

@Controller('quotes')
export class QuotesController {
  constructor(private readonly quotesService: QuotesService) {}

  @Post()
  async createQuote(@Body() body: { sumInsured: number; product: string }) {
    return this.quotesService.generateQuote(body.sumInsured, body.product);
  }

  @Get(':id')
  async getQuote(@Param('id') id: string) {
    return this.quotesService.getQuoteById(id);
  }
}
