# AGENTS.md — factory-wide instructions (loaded for every run)

## Domain (see DOMAIN.md for detail)
- Home-contents insurance backend: accounts, products (JSON config), quotes, policies, payments.
- **Money is integer cents everywhere.** Never float/Decimal/`toFixed` for money.
- Rounding: half-up to the nearest cent unless a spec explicitly states otherwise.
- Monthly installments (Part 2 spec): amount = annual premium / 12 rounded **down**;
  any remaining cents are added to the **first** installment so the 12 sum exactly to the
  premium; installment n due start + (n−1) months. (Later cancellation tickets may adjust the
  final installment, incl. negative where a refund exceeds installments already paid.)
- Premium formula, notice periods, earned-premium and cancellation rules come from the
  incoming spec/ticket — treat spec values as given context, never hard-code IP-101 values.

## Conventions for generated platform code
- One mocked payment provider (configurable success/failure), behind an interface.
- Every account/policy/payment mutation writes an audit record (who/what/when/why).
- OpenAPI contract generated from the implementation; one-command local start (`make`/script in platform/).
- Synthetic data only. No secrets in code — environment variables only.
- Tests derived from acceptance criteria; every AC-n maps to test evidence.

## Factory rules
- platform/ is generated only (coder/test-engineer, inside a run). Humans never hand-write it.
- Reviewer & quality-gatekeeper are read-only; they never fix code.
- Ambiguity stops the run at a human gate with a written question — never guess.
- Every run records context version (git SHA + retrieved doc hashes) in trail/audit.jsonl.
