# Requirements

## REQ-1: Account Management
- Create account with first name, last name, email, date of birth, postal address
- Read account details
- Update account information
- Synthetic data only

## REQ-2: Product Configuration
- Support HOME_BASIC (€150/1000, €6000 min) and HOME_COMFORT (€220/1000, €9000 min)
- Optional coverages: BICYCLE_THEFT (€3600/year) for HOME_BASIC; BICYCLE_THEFT (€3600), GLASS_BREAKAGE (€2400) for HOME_COMFORT
- Notice periods: 30 days for HOME_BASIC, 0 days for HOME_COMFORT
- Cancellation fees: 0 for HOME_BASIC, €1500 for HOME_COMFORT

## REQ-3: Quote Generation
- Calculate annual premium: max(ceil(sumInsured/1000 × ratePerThousand), minimumAnnualPremium)
- Sum insured: €10,000–€200,000
- Start date: today or within 90 days
- Policy term: 12 months (cover ends at start of end date)
- Days in year: 365 or 366 based on end date

## REQ-4: Payment Installments
- 12 monthly installments: floor(annualPremium/12) cents, remainder added to first installment
- Installment n due on start date + (n−1) months
- Mocked payment provider with configurable success/failure
- Track payment schedule, installment status, and paid-vs-due balance

## REQ-5: Non-functional Requirements
- All money stored/calculated as integer cents
- Audit trail for all account/policy/payment changes
- OpenAPI documentation
- Automated tests for business rules
- Local start command with one make/script
- No secrets in code; configuration via environment variables

## Ambiguities / questions for human
- How are optional coverages selected/priced when multiple are requested?
sum all values and have a total sum of coverages field.
- What are the API units for sum-insured (e.g., is €10,000 represented as 10000 or 1000000 cents)?
present values like 10,000.00 
- What defines installment status (e.g., overdue, pending, failed) and retry semantics?
Mark payments failed and charge following installments and displayed owed value includeing missing payments  xx
- None
