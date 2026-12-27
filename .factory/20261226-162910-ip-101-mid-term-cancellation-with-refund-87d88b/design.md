# Design

## Stack Choice: TypeScript/NestJS

Selected for rapid API development with NestJS's modular architecture, type safety, and integration with MongoDB. Go was excluded due to its complexity for this domain, and TypeScript provides better tooling for monetary precision (cents as integers) and audit trail immutability.

## Architecture

Monorepo with four modules:
1. `policies` - Core policy lifecycle (creation, cancellation, status transitions)
2. `payments` - Installment tracking and refund processing
3. `audit` - Append-only audit trail with hash chaining
4. `payment-provider` - Mocked payment gateway interface

## Data Model

### Policy
- `policyId` (UUID)
- `accountId` (string)
- `productId` (string)
- `startDate` (ISO 8601)
- `endDate` (ISO 8601)
- `annualPremium` (integer cents)
- `installments` (array of 12 integers)
- `status` (enum: ACTIVE/PENDING_CANCELLATION/CANCELLED)
- `auditTrail` (array of audit records)

### Audit Record
- `timestamp` (ISO 8601)
- `action` (string)
- `user` (string)
- `details` (JSON)

## API Contract

### Endpoints
1. `POST /policies/{id}/cancel`
   - Request: {"date": "2026-12-31", "reason": "moving out"}
   - Response: {"effectiveDate": "2026-12-31", "refund": 12345, "status": "CANCELLED"}

2. `GET /refunds/{policyId}`
   - Response: {"earnedPremium": 12345, "cancellationFee": 1500, "refund": 10845}

### Money Units
All monetary values are integer cents (e.g., 12345 = €123.45). Rounding is half-up at final calculation.

## Premium/Installment Rules

Annual premium = max(sumInsured/1000 × ratePerThousand, minimumAnnualPremium) (DOMAIN.md). Installments:
- Amount = floor(annualPremium / 12) cents
- Remaining cents added to first installment
- Installment n due on start + (n−1) months

## Mocked Payment Provider

Interface with configurable success/failure flag. Processes refunds via:
```typescript
interface PaymentProvider {
  refund(amount: number, policyId: string): Promise<{ success: boolean, transactionId: string }>
}
```

## Audit Trail Design

Every policy mutation writes an immutable audit record with:
- Timestamp
- User/agent identifier
- Pre/Post state
- Reason for change
- Hash chain for regulatory traceability

## ADR Decisions

### DEC-001: TypeScript Over Go
**Decision**: Use TypeScript/NestJS for API development
**Alternatives**: Go, Python
**Trade-offs**: Development speed vs. runtime performance
**Consequences**: Faster time-to-market for regulatory-compliant features

### DEC-002: Installment Remainder Handling
**Decision**: Add remaining cents to first installment (Part 2 spec)
**Alternatives**: Distribute evenly
**Trade-offs**: Complexity vs. spec fidelity
**Consequences**: Ensures 12 installments sum exactly to annual premium

## Open Questions

- How to handle leap years in day count (resolved: use actual term length in days)
- What if cancellation fee exceeds total paid (resolved: shortfall becomes final installment)
- Partial days in policy year (resolved: counted as whole days)

---
**Summary**: This design implements mid-term cancellation with refund processing, adhering to monetary precision, notice periods, and audit trail requirements. TypeScript/NestJS provides the necessary tooling for regulatory compliance and rapid development.