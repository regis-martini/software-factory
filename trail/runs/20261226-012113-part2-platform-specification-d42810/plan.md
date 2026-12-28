## Plan

### Atomic Tasks

1. **Scaffold Project Structure** (no deps)
   - Create `src/` with services, config, tests, and OpenAPI specs
   - Initialize NestJS project with TypeScript
   - Test: Verify directory structure matches `src/` template
   - AC: REQ-5 (one-command start, no secrets)

2. **Load Product Config** (depends_on: 1)
   - Parse JSON config for HOME_BASIC/HOME_COMFORT
   - Validate required fields (ratePerThousand, minPremium)
   - Test: Confirm config is injected into services
   - AC: REQ-2 (product definitions), REQ-5 (config via env vars)

3. **Account Service** (depends_on: 1)
   - Implement CRUD with synthetic data
   - Add audit logging for account changes
   - Test: Verify account creation/read/update/delete
   - AC: REQ-1 (account management), REQ-5 (audit trail)

4. **Quote Service** (depends_on: 2,3)
   - Calculate annual premium with ceil(sumInsured/1000 × ratePerThousand)
   - Validate sum insured (€10k–€200k) and start date
   - Test: Confirm premium math matches REQ-3
   - AC: REQ-3 (quote generation), REQ-5 (OpenAPI)

5. **Policy Service** (depends_on: 4)
   - Issue policy with 12-month term and start date
   - Calculate installments (floor(annual/12) + remainder to first)
   - Test: Verify installment schedule matches REQ-4
   - AC: REQ-4 (installments), REQ-5 (OpenAPI)

6. **Mocked Payment Provider** (depends_on: 5)
   - Create `/api/payments` endpoint with success/failure toggle
   - Track installment status (PAID/PENDING/FAILED)
   - Test: Confirm payment processing logic
   - AC: REQ-4 (mocked payments), REQ-5 (OpenAPI)

7. **Audit Trail** (depends_on: 3,4,5,6)
   - Log all account/policy/payment changes with immutable timestamps
   - Store in PostgreSQL with append-only design
   - Test: Verify audit records match trail requirements
   - AC: REQ-5 (audit trail), DOMAIN.md (regulatory traceability)

8. **OpenAPI Contract** (depends_on: 7)
   - Generate spec from implementation
   - Validate endpoints match REQ-1 to REQ-5
   - Test: Confirm OpenAPI document is correct
   - AC: REQ-5 (OpenAPI), DOMAIN.md (contract generation)

9. **One-Command Start** (depends_on: 8)
   - Create `make start` script for local development
   - Test: Verify server runs with `make start`
   - AC: REQ-5 (one-command start)

10. **Automated Tests** (depends_on: 9)
    - Write unit tests for premium math, installments, audit
    - Test: All business rules pass with 100% coverage
    - AC: REQ-5 (automated tests), DOMAIN.md (test evidence)

### Parallel-Safe Tasks
- Tasks 1, 2, 9 can run in parallel
- Tasks 3-8 require sequential dependency resolution

### Testable Outcomes
- Each task must pass unit/integration tests
- All ACs must be verifiable via test evidence
- No floating-point money calculations
- Audit trail is append-only and immutable
