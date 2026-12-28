# Design — test-escalation-reset

Spec mentions domain areas: .

## Architecture
See plan; platform/ generated in implementation stage.
## Decisions (ADR-style)
- ADR-1: integer-cent money, half-up rounding, installment remainder cents added to the first installment (Part 2 spec).
- ADR-2: mocked payment provider behind an interface; audit record per payment/policy change.
