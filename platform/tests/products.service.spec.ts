import { Test, TestingModule } from '@nestjs/testing';
import { ProductsService } from './products.service';

describe('ProductsService', () => {
  let service: ProductsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ProductsService]
    }).compile();

    service = module.get<ProductsService>(ProductsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should load products', () => {
    const products = service.loadProducts();
    expect(products).toHaveLength(2);
    expect(products[0].id).toBe('HOME_BASIC');
    expect(products[1].id).toBe('HOME_COMFORT');
  });

  it('should get product by ID', () => {
    const product = service.getProductById('HOME_BASIC');
    expect(product).toBeDefined();
    expect(product.id).toBe('HOME_BASIC');
  });
});