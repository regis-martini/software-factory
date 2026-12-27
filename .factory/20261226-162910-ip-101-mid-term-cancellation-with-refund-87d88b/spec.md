# IP-101: Mid-term cancellation with refund

As a policyholder, I want to cancel my active policy before its end date, so that I stop
paying for cover I no longer need and get back what I paid for unused cover.

## Context

This ticket extends the existing platform (`platform/`, delivered by the Part 2 run
`20261226-012113-part2-platform-specification-d42810`). It builds on what already exists:

- Policies are `ACTIVE` from issue, with a start date, an end date (start + 12 months),
  an annual premium, and 12 monthly installments (amount = floor(annualPremium / 12),
  remaining cents on the first installment; installment n due start + (n−1) months).
- Product configuration is JSON-supplied and already carries the fields this ticket uses:
  `noticePeriodDays` (HOME_BASIC: 30, HOME_COMFORT: 0) and `cancellationFee`
  (HOME_BASIC: 0 cents, HOME_COMFORT: 1500 cents). All amounts are integer euro cents.
- Payments go through the mocked payment provider; monetary values are integer cents
  everywhere, rounded half-up to the cent unless stated otherwise (DOMAIN.md).

## Acceptance criteria

1. An ACTIVE policy can be cancelled with a requested cancellation date and a reason.
2. The requested date can't be in the past and can't be after the policy end date.
3. The product's notice period applies: the earliest allowed effective date is the day of
   the request + `noticePeriodDays`. If the requested date is earlier, the effective date
   moves to the earliest allowed date and the response says so.
4. Earned premium = annual premium × days covered from the start date until the effective
   date / days in the policy year.
5. Refund = total paid − earned premium − the product's cancellation fee.
6. If the refund is negative, nothing is refunded and the missing amount becomes a final
   installment due on the effective date.
7. Installments due on or after the effective date are no longer collected.
8. Before the effective date the policy is `PENDING_CANCELLATION`. From the effective date
   it's `CANCELLED`.
9. Amounts are rounded half-up to the cent at the end of each calculation.
