# Analysis — 20261225-121950-part2-platform-specification-708e55

## Ambiguities
- How are optional coverages selected/priced? (e.g. BICYCLE_THEFT pricing logic)
- What API units are used for sum-insured? (euros or cents)
- What are installment status/retry semantics? (e.g. failed payment retry rules)

## Domain constraints (from DOMAIN.md)
- Money integer cents, half-up rounding.
- Synthetic data only; every change attributable in trail.
- No float money anywhere in platform/.
