# DOMAIN.md — domain rules injected as context (not code)

Source of truth for values is the incoming Platform Specification / ticket. This file
holds the cross-cutting rules the factory always applies:

- Money: integer cents (minor units) in storage, APIs and calculations. Display formatting only at edges.
- Rounding: half-up (0.5 rounds away from zero for positive amounts) unless spec says otherwise.
- Installments: monthly schedule for a 12-month term unless spec differs; split premium in
  integer cents, remainder to the final installment; negative final installment allowed on cancellation refund.
- Quotes/policies: product definitions come from JSON config supplied with the spec, not hard-coded tables.
- Cancellation (mid-term): refund = unearned premium from cancellation effective date
  (after notice period) to term end, rounded half-up; earned premium = premium − refund.
  Status transitions and notice-period date shifting are ticket-specific — follow the ticket.
- Payments: mocked provider, deterministic success/failure switch for tests; no real money, no card data.
- Audit: every account/policy/payment change and every factory gate decision is attributable
  (agent or human, timestamp, inputs/outputs) in trail/.
- Regulatory posture: regulated-insurer traceability — append-only, hash-chained trail; synthetic data only in dev/tests.
