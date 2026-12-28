# Requirements

## REQ-1: Policy cancellation

- Policyholders can cancel ACTIVE policies before end date
- Cancellation request must include effective date and reason
- Policy status transitions to PENDING_CANCELLATION before effective date

## REQ-2: Cancellation date constraints

- Requested cancellation date cannot be in past
- Requested date cannot exceed policy end date
- Effective date must be ≥ request date + noticePeriodDays

## REQ-3: Notice period enforcement

- If requested date < earliest allowed date, effective date moves to earliest allowed date
- System must indicate date adjustment in response

## REQ-4: Earned premium calculation

- Earned premium = annual premium × (days covered from start to effective date) / days in policy year
- Days in policy year = 365 or 366 depending on start date

## REQ-5: Refund calculation

- Refund = total paid − earned premium − cancellation fee
- Refund rounded half-up to nearest cent
- If refund < 0, missing amount becomes final installment due on effective date

## REQ-6: Installment adjustments

- Installments due on or after effective date are no longer collected
- Final installment may be adjusted for refunds or cancellations

## REQ-7: Monetary precision

- All monetary values stored/processed as integer cents
- Rounding occurs at end of each calculation (half-up)

## Acceptance criteria

### AC-1: Cancel active policy
- Verify cancellation request creates PENDING_CANCELLATION status
- Confirm policy remains ACTIVE until effective date

### AC-2: Date validation
- Reject cancellation requests with dates in past
- Reject dates after policy end date

### AC-3: Notice period adjustment
- Validate effective date moves to earliest allowed date when requested date is too early
- Ensure system reports date adjustment

### AC-4: Earned premium calculation
- Verify earned premium is calculated using days covered from start to effective date
- Confirm days in policy year are 365/366 as appropriate

### AC-5: Refund calculation
- Confirm refund = total paid − earned premium − cancellation fee
- Validate rounding to nearest cent
- Ensure negative refunds become final installments

### AC-6: Installment adjustments
- Verify installments due on or after effective date are marked as unpaid
- Confirm final installment may be adjusted for refunds/cancellations

### AC-7: Monetary precision
- Validate all monetary values are integer cents
- Confirm rounding occurs at end of each calculation

## Ambiguities / questions for human

- How are days in policy year calculated (exact days vs calendar days)?
let's make exact days

- What happens if cancellation request is made during a payment grace period?
the current installment is charged but the future one are cancelled because of the grace period.
- How are optional coverages handled in refund calculations?
They must considered separated we don't refund all we refund per coverage.
- Are there any exceptions to the notice period rules for special cases?
no exceptions 
- none
