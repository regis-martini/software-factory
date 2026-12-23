# Shared agent context template (injected by runner / retrieve.py)

Run: {{run_id}} · Stage: {{stage}} · Agent: {{agent}}
Context version: git {{git_sha}} · retrieved docs: {{retrieved}}

## Always-applied domain rules (AGENTS.md / DOMAIN.md excerpt)
- Money is integer cents; half-up rounding; installment remainder cents go to the first installment (Part 2 spec).
- Synthetic data only; no secrets; every change attributable in trail/.
- Spec/ticket values (premium formula, notice periods, earned premium) are given context — never invent.

## Retrieved context
{{retrieved_snippets}}

## This stage's inputs
{{inputs}}

## Required output artifact
{{outputs_path}} (+ audit record via traceability-recorder / runner)
