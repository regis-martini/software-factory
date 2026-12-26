import { Injectable } from '@nestjs/common';
import { AuditLog } from './audit.log';

@Injectable()
export class AuditLogService {
  private readonly logFile = 'platform/src/audit/audit.log.ts';

  log(action: string, message: string, data: any): void {
    const entry = {
      timestamp: new Date().toISOString(),
      action,
      message,
      data
    };
    
    // Write to file
    const fs = require('fs');
    const content = `// Audit log entry
${JSON.stringify(entry, null, 2)}
`;
    
    fs.appendFileSync(this.logFile, content);
  }
}