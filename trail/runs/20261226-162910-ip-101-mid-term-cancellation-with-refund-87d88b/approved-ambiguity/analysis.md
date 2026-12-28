# Analysis — 20261226-162910-ip-101-mid-term-cancellation-with-refund-87d88b

## Ambiguities
- How are "days in policy year" calculated (365/366)?
- What happens if cancellationFee exceeds totalPaid?
- Are partial days in the policy year rounded up/down?

## Domain constraints (from DOMAIN.md)
- Money integer cents, half-up rounding.
- Synthetic data only; every change attributable in trail.
- No float money anywhere in platform/.
