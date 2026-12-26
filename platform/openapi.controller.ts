import { Controller, Get, Post, Body, Param, Delete, Patch } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { PoliciesService } from './policies.service';
import { PaymentsService } from './payments.service';
import { AuditService } from './audit.service';
import { PoliciesController } from './policies.controller';
import { PaymentsController } from './payments.controller';
import { AuditController } from './audit.controller';
import { OpenAPIController } from './openapi.controller';

@ApiTags('api')
@Controller()
export class OpenAPIController {
  constructor(
    private readonly policiesService: PoliciesService,
    private readonly paymentsService: PaymentsService,
    private readonly auditService: AuditService
  ) {}

  @Get('docs')
  @ApiOperation({ summary: 'Get OpenAPI spec' })
  @ApiResponse({ status: 200, description: 'OpenAPI spec' })
  getOpenAPI() {
    return {
      openapi: '3.0.0',
      info: {
        title: 'Home Contents Insurance API',
        version: '1.0.0'
      },
      paths: {
        '/api/policies': {
          post: {
            summary: 'Create policy',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      accountId: { type: 'string' },
                      productId: { type: 'string' },
                      sumInsured: { type: 'integer' },
                      start: { type: 'string', format: 'date' }
                    }
                  }
                }
              }
            },
            responses: {
              201: {
                description: 'Policy created',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        accountId: { type: 'string' },
                        productId: { type: 'string' },
                        sumInsured: { type: 'integer' },
                        start: { type: 'string', format: 'date' },
                        term: { type: 'integer' },
                        status: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        '/api/policies/:id': {
          get: {
            summary: 'Get policy',
            responses: {
              200: {
                description: 'Policy details',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        accountId: { type: 'string' },
                        productId: { type: 'string' },
                        sumInsured: { type: 'integer' },
                        start: { type: 'string', format: 'date' },
                        term: { type: 'integer' },
                        status: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          },
          patch: {
            summary: 'Update policy',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      status: { type: 'string' }
                    }
                  }
                }
              }
            },
            responses: {
              200: {
                description: 'Policy updated',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        accountId: { type: 'string' },
                        productId: { type: 'string' },
                        sumInsured: { type: 'integer' },
                        start: { type: 'string', format: 'date' },
                        term: { type: 'integer' },
                        status: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          },
          delete: {
            summary: 'Delete policy',
            responses: {
              204: {
                description: 'Policy deleted'
              }
            }
          }
        },
        '/api/payments/:policyId': {
          post: {
            summary: 'Process payment',
            requestBody: {
              required: true,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      amount: { type: 'integer' },
                      method: { type: 'string' }
                    }
                  }
                }
              }
            },
            responses: {
              200: {
                description: 'Payment processed',
                content: {
                  'application/json': {
                    schema: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        policyId: { type: 'string' },
                        amount: { type: 'integer' },
                        method: { type: 'string' },
                        status: { type: 'string' }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        '/api/audit': {
          get: {
            summary: 'Get audit logs',
            responses: {
              200: {
                description: 'Audit logs',
                content: {
                  'application/json': {
                    schema: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          action: { type: 'string' },
                          entity: { type: 'string' },
                          entityId: { type: 'string' },
                          details: { type: 'string' }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    };
  }
}
