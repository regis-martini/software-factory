import { Test, TestingModule } from '@nestjs/testing';
import { OpenApiService } from '../src/openapi.service';
import { OpenAPIObject } from '@nestjs/swagger';

describe('OpenApiService', () => {
  let service: OpenApiService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OpenApiService,
      ],
    }).compile();

    service = module.get<OpenApiService>(OpenApiService);
  });

  it('should generate valid OpenAPI contract', () => {
    const spec: OpenAPIObject = {
      openapi: '3.0.0',
      info: {
        title: 'Home Contents Insurance API',
        version: '1.0.0',
      },
      servers: [{ url: 'https://api.example.com' }],
      paths: {
        '/accounts': {
          post: {
            summary: 'Create account',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      email: { type: 'string', format: 'email' },
                      password: { type: 'string', minLength: 8 },
                    },
                    required: ['email', 'password'],
                  },
                },
              },
            },
            responses: {
              201: {
                description: 'Account created',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        email: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        '/policies': {
          post: {
            summary: 'Issue policy',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      accountId: { type: 'string' },
                      sumInsured: { type: 'integer', minimum: 10000 },
                      product: { type: 'string', enum: ['HOME_BASIC', 'HOME_COMFORT'] },
                    },
                    required: ['accountId', 'sumInsured', 'product'],
                  },
                },
              },
            },
            responses: {
              201: {
                description: 'Policy issued',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        sumInsured: { type: 'integer' },
                        startDate: { type: 'string', format: 'date' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        '/installments': {
          post: {
            summary: 'Process installment',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      policyId: { type: 'string' },
                      installmentNumber: { type: 'integer', minimum: 1, maximum: 12 },
                      amount: { type: 'integer' },
                      status: { type: 'string', enum: ['PAID', 'PENDING'] },
                    },
                    required: ['policyId', 'installmentNumber', 'amount', 'status'],
                  },
                },
              },
            },
            responses: {
              200: {
                description: 'Installment processed',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        policyId: { type: 'string' },
                        amount: { type: 'integer' },
                        status: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    };

    const generatedSpec = service.generateOpenApiSpec();
    expect(generatedSpec).toEqual(spec);
  });
});
