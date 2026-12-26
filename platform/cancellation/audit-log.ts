// audit-log.ts
export function logAuditEntry(action: string, userId: string, input: any, output: any, entityType: 'account' | 'policy' | 'payment') {
    const timestamp = new Date().toISOString();
    
    // In a real system, this would persist to a database or file
    console.log(`AUDIT: ${timestamp} - User ${userId} performed ${action} on ${entityType}:
Input: ${JSON.stringify(input)}
Output: ${JSON.stringify(output)}`);
}

// Example usage:
// logAuditEntry('cancelPolicy', 'agent123', { policyId: 'POL123' }, { status: 'cancelled' }, 'policy');