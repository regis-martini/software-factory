# Part 2: Platform specification

Build a backend platform for home contents insurance that manages accounts, policies and
payments. No UI is needed. An API is enough.

The platform will be developed and run by several teams over time.

## Stack

Go or TypeScript with NestJS. Everything else (architecture, number of services, repository
layout, database, communication between components) is your decision, and we want to hear
why you made it.

## Accounts

- An account represents a policyholder: first name, last name, email, date of birth, postal address.
- One account can hold several policies.
- Accounts can be created, read and updated.
- Use synthetic data only.

## Products

The platform sells two products. Treat this configuration as given:

```json
[
  {
    "code": "HOME_BASIC",
    "name": "Home Contents Basic",
    "ratePerThousand": 150,
    "minimumAnnualPremium": 6000,
    "noticePeriodDays": 30,
    "cancellationFee": 0,
    "optionalCoverages": [
      { "code": "BICYCLE_THEFT", "name": "Bicycle theft", "annualPremium": 3600 }
    ]
  },
  {
    "code": "HOME_COMFORT",
    "name": "Home Contents Comfort",
    "ratePerThousand": 220,
    "minimumAnnualPremium": 9000,
    "noticePeriodDays": 0,
    "cancellationFee": 1500,
    "optionalCoverages": [
      { "code": "BICYCLE_THEFT", "name": "Bicycle theft", "annualPremium": 3600 },
      { "code": "GLASS_BREAKAGE", "name": "Glass breakage", "annualPremium": 2400 }
    ]
  }
]
```

All amounts are in euro cents. `ratePerThousand` is in cents per €1,000 of sum insured per year.

## Quotes and policies

- A quote is requested for an account, a product, a sum insured (€10,000 to €200,000) and a
  start date (today or later, at most 90 days ahead).
- Annual premium = max(sumInsured / 1000 × ratePerThousand, minimumAnnualPremium),
  rounded half-up to the cent.
- A quote can be issued as a policy. A policy covers 12 months: the end date is the start date
  + 12 months, and cover ends at the start of the end date.
- Days in the policy year = end date − start date (365 or 366).
- Policy status: ACTIVE from issue. Other statuses are up to you and to the tickets that follow.
- A policy can be read with its account, product, sum insured, dates, annual premium and status.

## Payments

- The premium is calculated yearly and paid monthly: 12 installments.
- Installment amount = annual premium / 12, rounded down to the cent. Any remaining cents are
  added to the **first** installment, so the 12 installments add up exactly to the annual premium.
- Installment _n_ is due on the start date + (n − 1) months.
- Payments go through a mocked payment provider. Paying an installment can succeed or fail,
  and the mock has to support both outcomes.
- For each policy, the platform shows the payment schedule, the status of each installment and
  the balance (paid vs. due to date).

## Non-functional requirements

- All money is stored and calculated as integer cents.
- Every change to an account, policy or payment is recorded in an audit trail
  (what changed, when, and by whom or what).
- The API is documented (for example OpenAPI).
- Calculations and business rules are covered by automated tests.
- The whole platform starts locally with one command.
- No secrets in the code. Configuration comes from the environment.

## Bonus (optional)

- Multi-tenancy: several insurers run on the same platform and must never see each other's data.
