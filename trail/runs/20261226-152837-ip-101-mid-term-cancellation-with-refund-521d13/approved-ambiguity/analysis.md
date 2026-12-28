# Analysis — 20261226-152837-ip-101-mid-term-cancellation-with-refund-521d13

## Ambiguities
- How are days in policy year calculated (exact days vs calendar days)?
- What happens if cancellation request is made during a payment grace period?
- How are optional coverages handled in refund calculations?
- Are there any exceptions to the notice period rules for special cases?

## Domain constraints (from DOMAIN.md)
- Money integer cents, half-up rounding.
- Synthetic data only; every change attributable in trail.
- No float money anywhere in platform/.
