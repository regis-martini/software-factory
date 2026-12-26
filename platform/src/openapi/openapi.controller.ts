import { Controller, Get } from '@nestjs/common';
import { OpenAPIObject } from '@nestjs/swagger';

@Controller('openapi')
export class OpenAPIController {
  @Get()
  getOpenAPI(): OpenAPIObject {
    return {
      openapi: '3.0.0',
      info: {
        title: 'Home Insurance API',
        version: '1.0.0'
      },
      servers: [{ url: 'http://localhost:3000' }],
      paths: {} // Paths will be populated by Swagger
    };
  }
}