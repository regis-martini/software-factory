# Analysis — 20261226-012113-part2-platform-specification-d42810

## Ambiguities
- How are optional coverages selected/priced when multiple are requested?
- What are the API units for sum-insured (e.g., is €10,000 represented as 10000 or 1000000 cents)?
- What defines installment status (e.g., overdue, pending, failed) and retry semantics?
- None
- Live spec-analyst produced no acceptance criteria — human must review requirements.md.

## Domain constraints (from DOMAIN.md)
- Money integer cents, half-up rounding.
- Synthetic data only; every change attributable in trail.
- No float money anywhere in platform/.
