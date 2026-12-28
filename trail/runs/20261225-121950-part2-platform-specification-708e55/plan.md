# Plan

## Scaffolding
1. Initialize project structure with `platform/` directory
- Depends: None
- AC: AC-12
- Outcome: Folder structure created with no errors

## Config Loading
2. Load product config from JSON environment variable
- Depends: Scaffolding
- AC: AC-2
- Outcome: Validated product structure with ratePerThousand/minAnnualPremium

## Accounts
3. Implement account creation with required fields
- Depends: Config Loading
- AC: AC-1
- Outcome: Account object created with first/last name, email, DOB, address
4. Add policy association verification
- Depends: Account Creation
- AC: AC-2
- Outcome: Account shows multiple policies

## Quotes
5. Generate quote with account, product, sum insured, and start date
- Depends: Accounts
- AC: AC-3
- Outcome: Quote object with valid parameters (€10k-€200k, ≤90 days from today)

## Premium Math
6. Calculate annual premium with max() and half-up rounding
- Depends: Quotes
- AC: AC-4
- Outcome: Correct premium calculation (e.g. €15k ×15 = €2,250)
7. Split into 12 installments with remainder in first
- Depends: Premium Math
- AC: AC-7
- Outcome: Installment array with correct rounding (e.g. €187 + €188)

## Policies
8. Create policy with start date, duration, and status
- Depends: Premium Math
- AC: AC-5, AC-6
- Outcome: Policy object with 12-month duration and ACTIVE status

## Payments
9. Simulate payment processing with mocked provider
- Depends: Policies
- AC: AC-8
- Outcome: Payment schedule with success/failure toggles
10. Track installment status and balance
- Depends: Payments
- AC: AC-8
- Outcome: Paid-vs-due balance calculation

## Audit
11. Record audit trail for all mutations
- Depends: All previous
- AC: AC-9
- Outcome: Audit log with who/what/when/why entries

## OpenAPI
12. Generate OpenAPI contract from implementation
- Depends: Audit
- AC: AC-10
- Outcome: Valid OpenAPI spec file

## Local Start
13. Create one-command local startup script
- Depends: OpenAPI
- AC: AC-11
- Outcome: `make`/script runs platform/

## Tests
14. Derive tests from acceptance criteria
- Depends: Local Start
- AC: All AC-
- Outcome: Test suite covering all requirements

