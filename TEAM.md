# TEAM.md — Leading the team that runs the factory

## Operating model

**The factory never owns a change. A named engineer does.** Agents draft; the engineer
who approves at the human gate is the change owner, accountable to the customer when it
fails — the trail will show their name, so ownership is never ambiguous. The coder/reviewer
agents that produced the change are tools in that story, not co-owners.

**"Reviewed" means four things, all evidenced before approval is possible:**
1. The diff reviewed is against the merge-base of the run branch — not `HEAD` after the
   coder's commits (our Part 2 review once "passed" a 5-line tooling diff while the real
   platform code sat already-committed underneath it).
2. The quality gate ran the checks that matter for this change class (money path ⇒
   float-money scan + executed tests). A `SKIP` on a relevant check is a failed review,
   not a passed one — our gates have "passed" vacuously with tests never executed.
3. Reviewer-agent confidence is shown, and **low confidence blocks approval** until a
   human has re-derived the risky part themselves (see §2).
4. A second human — never the change owner — confirms items 1–3 fit the sentence in the
   gate packet. Approval records actor, timestamp, rationale, and hashes of the exact
   artifacts approved (`human-decision.json`).

**Accountability when a change fails in production:** the change owner leads the incident
postmortem; the approver who waved it through owns the answer "what evidence did you see?"
The postmortem's output is a factory or gate change entered in the trail (a new gate
check, a clarified agent rule), not just a code fix. Blame the evidence process, fix the
process, keep the name attached.

**Visibility in the trail:** every run already records `state.json`, `gate-packet.md`,
`quality-gate.json`, `agent-*.log`, human decisions with actor + artifact hashes, and a
hash-chained audit. I add two rules: merge commits carry `Run: <run-id>` so any production
change can be traced to its gate packet in one hop; and gate *latency* is audited — an
approval recorded within minutes of packet generation is itself a finding.

## The three people

### 1. The sceptic (senior, fewest defects, half the output)
**First two weeks:** no argument about trust. I ask them to keep rewriting — but to log
every rewrite reason weekly, and I pair with them on one live run where they watch the
factory work and call out failures in real time.
**Opening the conversation:** *"Your output has the fewest defects on the team, and I
believe you that the factory isn't good enough yet. Help me make it earn your trust:
show me the three rewrites this month that saved us a defect, and let's turn each into a
gate rule or an agent instruction so the factory stops needing them."* Their scepticism is
the cheapest source of factory defects we have — our float-money gate exists precisely
because a domain rule was encoded after the fact.
**Change:** the sceptic becomes owner of factory quality rules (gates, reviewer prompts,
model/pin choices) with a second senior as deputy — scepticism gets a legitimate, visible
channel with authority, instead of private hand-rewrites. Hand-rewrites continue but are
time-boxed and logged; the log is reviewed fortnightly as *factory* defects, not engineer
attitude.

### 2. The fast approver (rounding error reached a customer invoice)
**First two weeks:** approvals on money-affecting changes require a second approver; I
personally sit in on two gate reviews with them and we walk a gate packet line by line.
No sanction first time — the system *allowed* a 90-second approval on a low-confidence
flag, and that is my bug to fix.
**Opening the conversation:** *"Walk me through the invoice incident from the trail —
here's your approval timestamp, here's the reviewer's low-confidence flag ninety seconds
earlier. I don't think you're careless; I think the gate made the wrong thing easy. What
would have made you stop?"*
**Change:** three hard rules — (a) low-confidence reviewer output **cannot be approved**;
it routes to "request-changes" or a named second reviewer who re-derives the calculation;
(b) approval requires a one-line rationale referencing specific gate evidence, recorded in
`human-decision.json`; (c) approvals under 5 minutes after packet creation are flagged in
the audit and reviewed weekly. The rounding incident becomes a regression test: the exact
schedule is now in the test suite permanently.

### 3. The agent-native junior (ships fast, can't explain or debug)
**First two weeks:** pair the junior with the sceptic for on-call (deliberately: strongest
debugger meets fastest shipper). Introduce the **explain-it-back rule**: to merge, the
author explains the diff, its failure modes, and how they'd debug it — in the PR, in their
own words. One half-day per week is no-agent work: read code, trace a bug by hand.
**Opening the conversation:** *"Your throughput is the team's best, and I want to protect
it. The gap I need us to close: when the factory gets stuck — and it does, ask the
trail — nobody can debug it. That's not a talent problem, it's an exposure problem.
Here's how we'll fix it without slowing you down."*
**Change:** PR template requires a human-written "what this does / what can go wrong /
how I'd check" section; juniors rotate onto incident response as second pair; promotion
criteria explicitly include debugging an unfamiliar failure unaided (see Growth).

## The expectation

**To the product manager: no, not double.** A demo shows generation speed; delivery speed
is set by our slowest evidenced step — human gates, verification loops, and incident
recovery. From our own runs: one 9-AC ticket (IP-101) took *two* full runs — the first
"completed" vacuously with zero implementation because a skip-logic bug let every task
pass as already-done; the second needed 3 verification loops (a `parseFloat` money bug
the gate caught, allowlist violations), 2 kernel OOM kills of the model server, one
99-minute runaway generation I had to kill by hand, and ~6 human interventions (3 ambiguity
answers, design approval, 2 escalations, pre-merge). Doubling the roadmap commitment
doubles arrivals at exactly those human gates and loops. The honest commitment: hold
throughput, spend next quarter making tests actually execute in the gate and reviews
diff-aware — measurable cycle-time gains, then re-commit with data.

**To management on a second product with the same six:** not yet, and not by default.
A second product is not just more tickets: it's a second domain rule-set to encode as
gates, a second on-call surface, and more arrivals at the same six people's gates — with
one key person (the sceptic) currently a single point of failure by working *around* the
system. Preconditions before I say yes: (1) gate evidence is non-vacuous (tests execute,
review diffs against base); (2) the sceptic's knowledge is encoded in gates with a deputy;
(3) escape-defect rate at or near zero for a quarter. If those hold, a second product in
the *same* insurance domain is a sound stretch; a different domain is a hire.

## Measurement

Steer by: **(1) Escape rate** — defects reaching customers per merged run (lagging, the
one that matters). **(2) Gate integrity** — % of approvals with relevant checks not
`SKIP`, % overriding low-confidence flags, approval-latency distribution. **(3) First-pass
yield** — % of runs reaching merge without escalation, and retries per run. **(4) Lead
time & queue** — ticket→merge wall time split into agent time vs waiting-on-human time.
**(5) Factory defect closure** — hand-rewrite reasons logged per run and % converted into
gate/agent fixes within a month. **(6) Explainability** — incident MTTR and % of incidents
where the responder could explain the failing change unaided.

**Refused metric: "% of code written by AI" (or its cousin, factory acceptance rate).**
It rewards exactly the failure modes above — rubber-stamp approvals raise it, the fast
approver looks great, the sceptic looks "unproductive," and the junior has no reason to
understand the code. We succeeded when a customer-visible defect *doesn't* ship; authorship
share optimizes for the opposite.

## Growth

**Junior → mid:** owns a change end-to-end — specifies well, reads the diff critically,
explains and debugs it, approves others' gates with evidence. **Mid → senior:** owns a
*class* of correctness — encodes domain rules as gates/tests so the factory can't violate
them, reviews low-confidence escalations, improves the factory itself. **Senior → staff/
factory owner:** owns the system (models, gates, trail integrity) and mentors across levels.

**Hiring for:** debugging fundamentals over framework fluency; domain curiosity (can they
derive the rounding rule, not just apply it?); evidence-based scepticism — "show me in the
trail"; and writing, since specification and gate rationale are now core engineering acts.
**The role shifts** from producing code to producing *verified outcomes*: the scarce skills
become problem framing, verification, incident judgment, and teaching the factory — coding
by hand remains essential, for debugging, for the rules that keep the factory honest, and
for knowing what "good" looks like when the agent hands it to you.
