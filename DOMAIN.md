# DOMAIN.md — domain rules injected as context (not code)

Source of truth for values is the incoming Platform Specification / ticket. This file
holds the cross-cutting rules the factory always applies:

- Money: integer cents (minor units) in storage, APIs and calculations. Display formatting only at edges.
- Rounding: half-up (0.5 rounds away from zero for positive amounts) unless spec says otherwise.
- Installments (Part 2, `specs/part2-platform-specification.md`): 12 monthly installments;
  amount = floor(annualPremium / 12) in cents, remaining cents added to the **first**
  installment; installment n due start + (n−1) months; payments via mocked provider that can
  succeed or fail; per-policy schedule + paid-vs-due-to-date balance. Cancellation tickets may
  later adjust/negate the final installment.
- Quotes/policies (Part 2): sum insured €10,000–€200,000; start today…+90 days; annual premium
  = max(sumInsured/1000 × ratePerThousand, minimumAnnualPremium) half-up; term start→start+12
  months (cover ends at start of end date; 365/366 days); status ACTIVE from issue. Products
  are the given JSON config in the spec (HOME_BASIC / HOME_COMFORT), loaded not hard-coded.
- Quotes/policies: product definitions come from JSON config supplied with the spec, not hard-coded tables.
- Cancellation (mid-term): refund = unearned premium from cancellation effective date
  (after notice period) to term end, rounded half-up; earned premium = premium − refund.
  Status transitions and notice-period date shifting are ticket-specific — follow the ticket.
- Payments: mocked provider, deterministic success/failure switch for tests; no real money, no card data.
- Audit: every account/policy/payment change and every factory gate decision is attributable
  (agent or human, timestamp, inputs/outputs) in trail/.
- Regulatory posture: regulated-insurer traceability — append-only, hash-chained trail; synthetic data only in dev/tests.
