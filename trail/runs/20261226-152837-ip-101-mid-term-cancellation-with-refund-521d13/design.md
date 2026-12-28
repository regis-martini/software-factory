# Design — 20261226-152837-ip-101-mid-term-cancellation-with-refund-521d13

Spec mentions domain areas: policies.

## Architecture
See plan; platform/ generated in implementation stage.
## Decisions (ADR-style)
- ADR-1: integer-cent money, half-up rounding, installment remainder cents added to the first installment (Part 2 spec).
- ADR-2: mocked payment provider behind an interface; audit record per payment/policy change.
