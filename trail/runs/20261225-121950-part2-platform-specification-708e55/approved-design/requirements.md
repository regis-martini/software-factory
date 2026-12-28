# Requirements

## REQ-1: Account representation
- Account must contain first name, last name, email, date of birth, postal address
- Accounts can hold multiple policies

## AC-1: Account creation
- Create account with all required fields (first name, last name, email, date of birth, postal address)

## AC-2: Policy association
- Verify account has multiple policies

## REQ-2: Product configuration
- Platform sells two products: HOME_BASIC and HOME_COMFORT
- Products have ratePerThousand, minimumAnnualPremium, noticePeriodDays, cancellationFee, and optionalCoverages

## AC-2: Product validation
- Validate product structure matches JSON config

## REQ-3: Quote parameters
- Quote requires account, product, sum insured (€10,000–€200,000), and start date (today or within 90 days)

## AC-3: Quote generation
- Generate quote with valid parameters (sum insured within range, start date within 90 days)

## REQ-4: Annual premium calculation
- Annual premium = max(sumInsured/1000 × ratePerThousand, minimumAnnualPremium), rounded half-up to cents

## AC-4: Premium calculation
- Calculate annual premium with correct rounding (e.g. €15,000 sum insured for HOME_BASIC = 150*15 = €2,250)

## REQ-5: Policy duration
- Policy covers 12 months: end date = start date + 12 months, cover ends at start of end date
- Days in policy year = end date − start date (365 or 366 days)

## AC-5: Policy date calculation
- Verify policy end date is start date + 12 months

## REQ-6: Policy status
- Policy status is ACTIVE from issue date

## AC-6: Status verification
- Confirm policy status is ACTIVE after issuance

## REQ-7: Payment installments
- Premium paid as 12 monthly installments: amount = floor(annualPremium/12), remaining cents added to first installment
- Installment n due on start date + (n−1) months

## AC-7: Installment calculation
- Calculate installments with correct rounding (e.g. €2,250 annual premium → €187.50 → €187 + €188)

## REQ-8: Payment processing
- Payments use mocked provider with configurable success/failure
- Show payment schedule, installment status, and paid-vs-due balance

## AC-8: Payment simulation
- Simulate successful and failed payment outcomes

## REQ-9: Audit trail
- Record all account/policy/payment changes with who/what/when/why

## AC-9: Audit verification
- Confirm audit trail entries for all mutations

## REQ-10: OpenAPI documentation
- Document API with OpenAPI specification

## AC-10: API documentation
- Verify OpenAPI contract is generated

## REQ-11: Local development
- Platform starts locally with one command

## AC-11: Local startup
- Confirm platform runs with `make`/script in platform/

## REQ-12: Configuration
- No secrets in code; use environment variables for configuration

## AC-12: Env config
- Verify configuration comes from environment variables

## Ambiguities / questions for human
- How are optional coverages selected/priced? (e.g. BICYCLE_THEFT pricing logic)
No optional coverages for now
- What API units are used for sum-insured? (euros or cents)
The monetery currency is euros and cents must be displayed in the sum
- What are installment status/retry semantics? (e.g. failed payment retry rules)
No retries, moment a payment isn't leave it as unpaid and charge the customer following installments normally as time goes by

