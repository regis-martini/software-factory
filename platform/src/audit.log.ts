export class AuditLog {
  private static logs: { timestamp: Date; action: string; details: string }[] = [];

  static log(action: string, details: string): void {
    this.logs.push({
      timestamp: new Date(),
      action,
      details
    });
  }

  static getLogs(): { timestamp: Date; action: string; details: string }[] {
    return [...this.logs];
  }
}