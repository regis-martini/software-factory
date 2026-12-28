## Design

### Stack Choice: TypeScript/NestJS

Selected TypeScript with NestJS for its modern, scalable architecture and strong typing. NestJS provides:
- Modular microservices for decoupled account/policy/payment logic
- Built-in support for REST/GraphQL APIs
- Dependency injection for testability
- TypeScript's type safety for financial calculations

Go was considered for performance, but NestJS's ecosystem better supports the required:
- Complex financial calculations (cents precision)
- Audit trail persistence
- Mocked payment provider integration

### Architecture

**Microservices with API Gateway**:
1. **Account Service** (CRUD for accounts)
2. **Product Service** (configuration as JSON config)
3. **Quote Service** (premium calculation)
4. **Policy Service** (policy lifecycle management)
5. **Payment Service** (installment scheduling)
6. **Audit Service** (append-only audit trail)

**Communication**:
- REST/GraphQL for API endpoints
- Kafka for async audit trail events
- Redis for caching and session management

**Database**: PostgreSQL (ACID compliance for financial transactions)

### Data Model

**Entities**:
- `Account` (id, firstName, lastName, email, dob, address)
- `Product` (code, name, ratePerThousand, minPremium, noticeDays, cancellationFee, optionalCoverages)
- `Quote` (id, accountId, productId, sumInsured, startDate, annualPremium, status)
- `Policy` (id, quoteId, startDate, endDate, annualPremium, installments[12], status)
- `Payment` (id, policyId, installmentNumber, amountCents, status (PAID/PENDING/FAILED), timestamp)
- `Audit` (id, timestamp, userId, action (CREATE/UPDATE/DELETE), entityType, entityId, oldValue, newValue)

**Money**: All monetary values stored as integer cents (e.g., €10,000 → 1000000 cents)

### API Contract

**Endpoints**:
- `POST /api/accounts` (create account)
- `GET /api/accounts/{id}` (read account)
- `PUT /api/accounts/{id}` (update account)
- `POST /api/quotes` (generate quote)
- `POST /api/quotes/{quoteId}/issue` (issue policy)
- `GET /api/policies/{id}/installments` (payment schedule)
- `POST /api/payments` (process installment)
- `GET /api/audit` (audit trail)

**Request/Response**:
- All monetary values in cents (e.g., 1000000 for €10,000)
- Status codes: 200 for success, 400/404/500 for errors

### Premium/Installment Rules

**Annual Premium**:
- `max(ceil(sumInsured/1000 × ratePerThousand), minimumAnnualPremium)`
- Rounded half-up to nearest cent

**Installments**:
- 12 monthly payments: `floor(annualPremium / 12)` cents each
- Remainder added to first installment
- Installment n due on start date + (n−1) months
- Payments tracked via mocked provider (success/failure toggle)

### Mocked Payment Provider

**Design**:
- Simple REST endpoint `/api/payments` with:
  - `policyId` (required)
  - `installmentNumber` (1-12)
  - `amountCents` (auto-calculated)
  - `success` flag (configurable for testing)
- Returns:
  - `paymentId` (UUID)
  - `status` (PAID/PENDING/FAILED)
  - `timestamp`

### Audit Trail

**Design**:
- Append-only JSON log with:
  - `timestamp` (ISO 8601)
  - `userId` (agent/human identifier)
  - `entityType` (ACCOUNT/POLICY/PAYMENT)
  - `entityId`
  - `action` (CREATE/UPDATE/DELETE)
  - `oldValue` (pre-change data)
  - `newValue` (post-change data)
- Stored in PostgreSQL with immutable timestamps

### ADR-Style Decisions

**DECISION**: Use TypeScript/NestJS over Go
- **Rationale**: Better tooling for financial calculations, modular architecture
- **Alternatives**: Go with custom framework
- **Trade-offs**: Slightly higher runtime vs. Go's speed
- **Consequences**: Easier to maintain complex business rules

**DECISION**: Store all money in cents
- **Rationale**: Avoid floating-point errors, simplify rounding
- **Alternatives**: Store as floats with toFixed(2)
- **Trade-offs**: More verbose JSON
- **Consequences**: Ensures precise financial calculations

**DECISION**: Use PostgreSQL for audit trail
- **Rationale**: ACID compliance for regulatory traceability
- **Alternatives**: Redis for simplicity
- **Trade-offs**: Higher write latency
- **Consequences**: Ensures immutable audit records

### Open Questions
1. How to handle partial refunds for cancelled policies (e.g., mid-term cancellation)?
2. What retry logic for failed installments (e.g., auto-retry after 7 days)?
3. How to handle overlapping optional coverages (e.g., multiple BICYCLE_THEFT selections)?
4. Should policies be renewed automatically or require re-quoting?