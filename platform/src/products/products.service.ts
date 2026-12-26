import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class ProductsService {
  private products = [];

  constructor(private configService: ConfigService) {}

  loadProducts() {
    // Load product config from environment variables
    const homeBasic = {
      id: 'HOME_BASIC',
      name: 'Home Basic',
      ratePerThousand: 150,
      minPremium: 6000,
      optionalCoverages: [{
        id: 'BICYCLE_THEFT',
        name: 'Bicycle Theft',
        price: 3600
      }]
    };

    const homeComfort = {
      id: 'HOME_COMFORT',
      name: 'Home Comfort',
      ratePerThousand: 220,
      minPremium: 9000,
      optionalCoverages: [{
        id: 'BICYCLE_THEFT',
        name: 'Bicycle Theft',
        price: 3600
      }, {
        id: 'GLASS_BREAKAGE',
        name: 'Glass Breakage',
        price: 2400
      }]
    };

    this.products = [homeBasic, homeComfort];
    return this.products;
  }

  getProductById(id: string) {
    return this.products.find(p => p.id === id);
  }
}