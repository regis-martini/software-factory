# Trivial spec (dry-run smoke test)

Add a health-check style endpoint description: a `GET /health` operation that
returns status "ok" for a home-contents insurance backend skeleton.

## Acceptance criteria
- AC-1: GET /health returns 200 with {"status":"ok"}.
- AC-2: The response must not require authentication.
- AC-3: Money values, where present, are integer cents.
