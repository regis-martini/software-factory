# TEAM.md — Leading the team that runs the factory

## Operating model

**The factory never owns a change; a named engineer does.** Agents draft. The engineer
who approves at the human gate is the change owner, accountable when it fails in
production — the trail names them, so ownership is never ambiguous.

**"Reviewed" means:** (1) the diff is against the run branch's merge-base, not `HEAD`
after the coder's commits — our Part 2 review once "passed" a 5-line tooling diff while
the real code sat already-committed beneath it; (2) checks relevant to the change class
actually ran — a `SKIP` on tests for a money change is a failed review, not a pass (our
gates have passed vacuously with tests never executed); (3) reviewer-agent confidence is
visible and **low confidence blocks approval** until a human re-derives the risky part;
(4) a second human confirms 1–3 against the gate packet. Approval records actor,
timestamp, rationale, and hashes of the exact artifacts approved.

**Accountability:** the change owner leads the postmortem; the approver owns "what
evidence did you see?" Postmortem output is a factory/gate change in the trail, not just
a code fix. **Trail visibility:** `state.json`, `gate-packet.md`, `quality-gate.json`,
agent logs, human decisions, hash-chained audit already exist per run. I add: merge
commits carry `Run: <run-id>` (one hop from production change to gate packet), and gate
latency is audited — an approval minutes after packet creation is itself a finding.

**The manager is a quality gate on the team's work — of the gates themselves.** Not
another per-change approver (that recreates the bottleneck), but a weekly auditor: I
review the six metrics below, sample 2–3 gate packets end-to-end, and hunt gaps *early* —
`SKIP`ped checks creeping back, low-confidence overrides, approval-latency spikes,
rewrite reasons not converting into factory fixes, verification loops repeating the same
failure. Findings become factory/process fixes assigned that week, before they become
customer incidents. If the gate system is healthy, my gate is quiet; if it degrades, I
am the first human who sees it.

**Risks — our clearest current gap.** Today no agent reviews for security,infrastructure
or monitoring proposes fixes: our gates check money rules and allowlists, and the reviewer
checks domain conventions. A secrets leak, a missing authorization check on a new
endpoint, or a vulnerable dependency would sail to the pre-merge gate unnoticed. The
**first opportunity to catch this is at verification, before release**: I will add a
read-only security-reviewer agent to that stage — secrets/credentials scan, authn/authz
on every new endpoint, injection and unsafe-deserialization patterns, dependency CVEs,
PII in logs. High findings block merge; medium findings may merge only with the change
owner's written acceptance in the trail. The security agent proposes fixes as a
follow-up task (it never edits code); until it exists, I sample for these issues in my
weekly gate audit and treat their absence as an open risk, not a clean bill of health.

## The three people

**1. The sceptic** (senior, fewest defects, half the output). *First two weeks:* keep
rewriting, but log every rewrite reason; pair with them on a live run where they call
out factory failures as they happen. *Opening:* "Your code has the fewest defects here,
and I believe you the factory isn't good enough yet. Show me the three rewrites that
saved us a defect — let's turn each into a gate rule so the factory stops needing them."
*Change:* they own factory quality rules (gates, reviewer prompts, model choices) with a
deputy senior. Scepticism becomes a legitimate channel with authority; hand-rewrites are
time-boxed and their log is reviewed fortnightly as *factory* defects. Our float-money
gate exists because a domain rule was encoded after the fact — this is that, systematised.

**2. The fast approver** (rounding error reached a customer invoice). *First two weeks:*
money-path approvals need a second approver; I sit in on two gate reviews with them,
line by line. No sanction first time — the system allowed a 90-second approval over a
low-confidence flag, and that is my bug. *Opening:* "Walk me through the incident from
the trail — your approval timestamp, the reviewer's low-confidence flag ninety seconds
before it. I don't think you're careless; I think the gate made the wrong thing easy.
What would have made you stop?" *Change:* (a) low-confidence output **cannot be
approved** — it routes to request-changes or a second reviewer who re-derives the
calculation; (b) approval requires a one-line rationale citing specific gate evidence;
(c) approvals <5 minutes after packet creation are flagged in audit, reviewed weekly.
The incident's exact schedule becomes a permanent regression test.

**3. The agent-native junior** (ships fast, can't explain or debug). *First two weeks:*
pair them with the sceptic on-call — strongest debugger meets fastest shipper. Introduce
**explain-it-back**: to merge, the author explains the diff, its failure modes, and how
they'd debug it, in their own words in the PR. One half-day weekly is no-agent work.
*Opening:* "Your throughput is our best, and I want to protect it. The gap to close:
when the factory gets stuck — it does, ask the trail — nobody can debug it. That's an
exposure problem, not a talent problem, and here's the plan." *Change:* PR template
requires human-written "what this does / what can go wrong / how I'd check"; juniors
rotate onto incidents as second pair; promotion requires debugging an unfamiliar failure
unaided.

## The expectation

**Product manager: no, not double.** A demo shows generation speed; delivery speed is
set by gates, verification loops, and recovery. From our runs: a 9-AC ticket (IP-101)
took *two* runs — the first "completed" vacuously with zero implementation; the second
needed 3 verification loops (a `parseFloat` money bug the gate caught), 2 OOM kills, one
99-minute runaway generation killed by hand, ~6 human interventions. Doubling the
roadmap doubles arrivals at those bottlenecks. My commitment: hold throughput, spend
the quarter making tests execute in the gate and reviews diff-aware, then re-commit
with cycle-time data.

**Management, second product, same six? Not yet.** It means a second rule-set encoded
as gates, a second on-call surface, more arrivals at the same gates — with our strongest
engineer a single point of failure precisely because they work *around* the system.
Preconditions: non-vacuous gate evidence; sceptic's knowledge in gates *with a deputy*;
escape rate near zero for a quarter. Then same-domain is a sound stretch; a different
domain is a hire.

## Measurement

**(1) Escape rate** — customer-visible defects per merged run (lagging, decisive).
**(2) Gate integrity** — % approvals with relevant checks not `SKIP`; low-confidence
overrides; approval latency; security findings by severity, and escapes. **(3) First-pass yield** — % runs reaching
merge without escalation; retries per run. **(4) Lead time split** — ticket→merge,
agent time vs waiting-on-human time. **(5) Factory-defect closure** — rewrite reasons
logged per run; % converted to gate/agent fixes within a month. **(6) Explainability** —
incident MTTR; % incidents where the responder could explain the change unaided.

**Refused: "% of code written by AI" / factory acceptance rate.** It rewards the fast
approver, punishes the sceptic, and gives the junior no reason to understand the code.
We succeed when a defect *doesn't* ship; authorship share optimises for the opposite.

## Growth

**Junior→mid:** owns a change end-to-end — specifies, reads diffs critically, explains
and debugs them, approves gates with evidence. **Mid→senior:** owns a *class* of
correctness — encodes domain rules as gates/tests, handles low-confidence escalations.
**Senior→factory owner:** owns the system (models, gates, trail) and mentors.

**Hire for:** debugging fundamentals over framework fluency; domain curiosity ("derive
the rounding rule, don't just apply it"); evidence-based scepticism — "show me in the
trail"; and writing, now a core engineering act. **The role shifts** from producing code
to producing verified outcomes — framing, verification, incident judgment, teaching the
factory. Hand-coding stays essential: for debugging, for the rules that keep the factory
honest, and for knowing good when the agent hands it to you.
