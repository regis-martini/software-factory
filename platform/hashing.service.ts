import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class HashingService {
  async calculateHash(data: any): Promise<string> {
    // Serialize data to JSON string
    const dataString = JSON.stringify(data);

    // Create SHA-256 hash
    const hash = crypto.createHash('sha256');
    hash.update(dataString);
    return hash.digest('hex');
  }
}