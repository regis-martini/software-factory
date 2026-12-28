# Requirements

## REQ-1: Policy Cancellation
- Policy must be in `ACTIVE` status to cancel
- Cancellation date must be between policy start and end dates
- Cancellation reason is recorded in audit trail

## REQ-2: Notice Period Enforcement
- Effective cancellation date is request date + noticePeriodDays (product-specific)
- If request date is earlier than notice period, effective date is adjusted
- Audited with reason: "Notice period applied"

## REQ-3: Earned Premium Calculation
- Earned premium = annualPremium × (days covered / days in policy year)
- Days in policy year = 365 unless leap year (DOMAIN.md)
- Rounded half-up to cents at end of calculation

## REQ-4: Refund Calculation
- Refund = totalPaid - earnedPremium - cancellationFee
- If refund < 0: negate to final installment due on effective date
- Rounded half-up to cents at end of calculation

## REQ-5: Installment Adjustment
- Installments due on or after effective date are waived
- Remaining cents from annualPremium are added to first installment (Part 2 spec)

## REQ-6: Status Transitions
- Policy status transitions to `PENDING_CANCELLATION` before effective date
- Status becomes `CANCELLED` on effective date
- Audit trail records all status changes

## REQ-7: Monetary Precision
- All amounts stored/processed in integer cents
- Rounding always uses half-up method unless spec states otherwise

## REQ-8: Product Configuration
- Use product-specific `noticePeriodDays` and `cancellationFee` values
- Products are loaded from JSON config (HOME_BASIC/HOME_COMFORT)

## REQ-9: Payment Provider
- Refund amounts are processed through mocked payment provider
- Refund success/failure is testable via provider interface

## Acceptance Criteria

### AC-1: Valid Cancellation Request
- Policy is ACTIVE
- Cancellation date is within policy term
- Reason is recorded in audit

### AC-2: Notice Period Adjustment
- Request date + noticePeriodDays becomes effective date
- Response indicates effective date adjustment

### AC-3: Earned Premium Calculation
- Earned premium matches formula with correct day count
- Rounded to nearest cent

### AC-4: Refund Calculation
- Refund matches totalPaid - earnedPremium - cancellationFee
- Negative refunds become final installments

### AC-5: Installment Waiver
- All installments due ≥ effective date are waived
- Final installment includes any remainder from annualPremium

### AC-6: Status Transitions
- Policy is PENDING_CANCELLATION until effective date
- Status becomes CANCELLED on effective date

### AC-7: Monetary Precision
- All monetary values are integer cents
- Rounding is half-up unless specified

### AC-8: Product Configuration
- Correct notice period and cancellation fee applied
- Products loaded from JSON config

### AC-9: Refund Processing
- Refund amount is sent to payment provider
- Provider success/failure is testable

## Ambiguities / questions for human
- How are "days in policy year" calculated (365/366)?
- What happens if cancellationFee exceeds totalPaid?
- Are partial days in the policy year rounded up/down?
- none

### Human answers (regis, 2026-12-26)
- Days in policy year = actual term length in days: days from policy start to
  start + 12 months (365, or 366 when the term spans a leap day) — same term
  definition as Part 2. Denominator of AC-4.
- If refund (AC-5: totalPaid − earnedPremium − cancellationFee) is negative —
  including when the cancellation fee is what drives it negative — nothing is
  refunded and the full shortfall (abs value, fee portion included) becomes a
  final installment due on the effective date (AC-6).
- Day counts are whole days: days covered = effectiveDate − startDate. No
  fractional-day or endpoint-inclusive counting. Money amounts are rounded
  half-up to the cent once at the end of each calculation (AC-9).