# Plan

## Atomic Tasks

1. **Scaffold project structure** (parallel-safe)
   - Create monorepo with `policies`, `payments`, `audit`, `payment-provider` modules
   - Configure NestJS, TypeScript, MongoDB
   - Files: `tsconfig.json`, `jest.config.ts`, `ormconfig.json`
   - AC: AC-7 (cents), AC-8 (product config)

2. **Load product config** (parallel-safe)
   - Parse JSON config for `HOME_BASIC`/`HOME_COMFORT`
   - Extract `noticePeriodDays`, `cancellationFee`
   - Files: `products.json`
   - AC: AC-8

3. **Account creation**
   - Implement account mutation with audit trail
   - Validate account existence before policy creation
   - Files: `accounts.service.ts`
   - AC: AC-1 (policy active status)

4. **Quote generation**
   - Calculate annual premium: `max(sumInsured/1000 × ratePerThousand, minPremium)`
   - Round half-up to cents
   - Files: `quotes.service.ts`
   - AC: AC-7

5. **Policy creation**
   - Split annual premium into 12 installments
   - First installment includes remainder
   - Set `startDate`, `endDate`, `status: ACTIVE`
   - Files: `policies.service.ts`
   - AC: AC-3 (day count), AC-5 (installment adjustment)

6. **Cancellation validation**
   - Check policy is `ACTIVE` and date within term
   - Record reason in audit trail
   - Files: `cancellation.validator.ts`
   - AC: AC-1

7. **Effective date calculation**
   - Add `noticePeriodDays` to request date
   - Adjust if request date < notice period
   - Files: `date-utils.ts`
   - AC: AC-2

8. **Earned premium calculation**
   - Compute: `annualPremium × (daysCovered / daysInPolicyYear)`
   - Round half-up to cents
   - Files: `premium-calculator.ts`
   - AC: AC-3

9. **Refund calculation**
   - Compute: `totalPaid - earnedPremium - cancellationFee`
   - Apply refund rules (negate if <0)
   - Files: `refunds.service.ts`
   - AC: AC-4

10. **Status transition**
    - Set `status: PENDING_CANCELLATION` before effective date
    - Set `status: CANCELLED` on effective date
    - Files: `policy-updater.ts`
    - AC: AC-6

11. **Refund processing**
    - Send refund amount to mocked payment provider
    - Record success/failure in audit
    - Files: `refunds.controller.ts`
    - AC: AC-9

12. **Audit trail**
    - Append immutable audit records with hash chaining
    - Track all policy mutations
    - Files: `audit.service.ts`
    - AC: AC-7 (cents), AC-6 (status)

13. **OpenAPI contract**
    - Generate from implementation
    - Validate endpoints: `/policies/{id}/cancel`, `/refunds/{policyId}`
    - Files: `openapi.yaml`
    - AC: AC-1, AC-4

14. **One-command start**
    - Create `start.sh` to launch API and mocked provider
    - Files: `start.sh`
    - AC: AC-9 (payment provider)

## Dependencies

- Tasks 1-2 must precede all others
- Task 5 (policy creation) depends on 4 (quote)
- Task 11 (refund) depends on 9 (refund calc)

## Testable Outcomes

- All monetary values are integer cents (AC-7)
- Refund calculations match formula (AC-4)
- Status transitions are audited (AC-6)
- Mocked payment provider is testable (AC-9)

## Files

- `policies.module.ts`
- `products.json`
- `audit.service.ts`
- `refunds.controller.ts`
- `openapi.yaml`
- `start.sh`

