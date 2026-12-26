import { Injectable } from '@nestjs/common';

@Injectable()
export class ConfigService {
  get(key: string): string {
    // In a real app, this would fetch from environment variables
    return process.env[key] || 'default';
  }
}