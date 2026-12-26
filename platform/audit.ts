// platform/audit.ts
export function audit(action: string, payload: Record<string, any>) {
  const now = new Date();
  console.log(`[AUDIT] ${now.toISOString()} - ${action}`, payload);
  // In production, this would write to a database or file
}
