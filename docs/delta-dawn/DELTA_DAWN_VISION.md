# Delta Dawn — Vision

**Status:** Founding doctrine artifact. Defines what Delta Dawn is and is not.
**Last revised:** 2026-05-12

This document is constitutional for the Delta Dawn initiative. It does not describe how the system is built (see `DELTA_DAWN_ARCHITECTURE.md`) or what gets built first (see `DELTA_DAWN_V1_ROADMAP.md`). It names the boundary inside which architecture and roadmap have to fit.

If anything in this document contradicts `docs/doctrine/OPERATING_DOCTRINE.md`, the doctrine wins. If anything in the architecture or roadmap contradicts this vision, this vision wins.

---

## What Delta Dawn is

Delta Dawn is the operational command desk for Big Muddy. Its job is to convert messy founder intent into structured, doctrine-conforming operational packages that humans approve before they ship.

It is:

1. **A thin orchestration surface** over existing tools and AI primitives.
2. **A cognition-fragmentation absorber** — one input, many coordinated outputs.
3. **A packaging engine** — rough idea in, coherent multi-artifact bundle out (drafts, checklists, partner summaries, approval prompts).
4. **An institutional-coherence enforcer** — every output it produces carries the doctrine forward, not against it.
5. **The inheritor of the existing tactical "Delta Dawn" footprint** — the GChat webhook, the Cloudbeds read-only API key, the Siri voice key, all catalogued in `docs/CANONICAL_INFRASTRUCTURE_2026-04-20.md` §4. Those become connectors Delta Dawn calls. They are not v1 scope.

---

## What Delta Dawn is not

These framings are forbidden. They contradict doctrine and should be refused at the point of suggestion.

1. **Not a product.** Job Two stays dead. `DECISIONS.md` 2026-05-12. No B2B licensing, no external sales surface.
2. **Not a generalized AI operating system.** The system serves Big Muddy. It is not portable to other ecosystems.
3. **Not a replacement for founder judgment.** Per `OPTIMIZATION_ANTI_GOALS.md`: "Trying to automate Chase out of the loop on strategic decisions" is an anti-goal. Delta Dawn frees Chase's cognition; it does not stand in for it.
4. **Not a Tracy- or Amy-facing tool.** Until partner conversation establishes scope and consent. Tier 3 in `AUTONOMY_RULES.md`.
5. **Not a persona.** It is a desk, not a character. `AUTONOMY_RULES.md` anti-pattern #10: don't invent a character to inhabit. The name is inherited from existing infrastructure; the framing is workflow, not avatar.
6. **Not a new platform that requires Chase's ongoing maintenance time.** Per `ENERGY_RULES.md`: any recurring cost must justify ~$5k/yr/2hr-weekly. Delta Dawn pays back by removing cognition cost, not adding it.
7. **Not MBT reborn.** No "Powered by," no "Glass Engine" framing, no nine-module table. The strategic pivot is locked.

---

## The problem

Big Muddy operates from one founder cognition, three equity partners, and a handful of partner studios. The bottleneck is not money, not tools, not ideas — it is the cost of context-switching to translate one messy intent into the dozen coordinated artifacts a single decision actually requires.

A show announcement is not a show announcement. It is, at minimum:

- event page draft
- social rollout (multiple platforms, multiple formats)
- magazine blurb
- email/newsletter draft
- task checklist
- partner briefing
- approval prompts
- image/content requests
- publishing recommendation

Each of those, done manually, consumes the founder cognition the doctrine protects. The current model is: Chase remembers all the moving pieces, drafts each one in sequence, switches context twelve times, and ships an incomplete package because the last three artifacts didn't fit in the window.

Delta Dawn exists to collapse that.

---

## Target user experience

Chase says, in plain language:

> "Announce the Doug Duffy show. Make it feel cinematic. Tie it into the Magazine. Make sure Tracy and Amy know what matters."

Delta Dawn returns a single operational package containing:

- event page draft
- social rollout drafts (one per channel)
- magazine blurb draft
- email / newsletter draft
- task checklist (in the canonical Asana shape, ready to file)
- partner summary for Tracy + Amy (neutral fact pack, per `feedback_partner_memo_neutral.md`)
- explicit approval prompts for any Tier 3 surface (send, publish, spend, partner-facing)
- image / content requests that need Chase's hand
- publishing recommendation (which order, which channels, what the gates are)

Chase reviews each artifact. Approves the ones that hold up. Edits the ones that need work. Discards the ones that don't fit. Hits send / publish / commit individually, never in batch, never silently.

That is the entire interaction shape.

---

## Core design principles

1. **Filesystem-first.** Outputs live as markdown files Chase can grep, commit, discard, or forward. No new database. No new schema. No queue system. No "AI-native CMS."
2. **Approval-gated execution.** Per `AUTONOMY_RULES.md` four-tier model: Tier 1 (drafts, summaries, organization) automatic; Tier 2 (one-question proposals) inline; Tier 3 (sending, publishing, spending, partner-facing) requires explicit "yes" — "sounds good" is not "yes"; Tier 4 forbidden actions stay forbidden.
3. **Infrastructure-independent.** Delta Dawn must survive the Friday 2026-05-15 A / B / C decision (`DECISIONS.md`). Under Option A, the Next.js app goes away. Delta Dawn cannot be coupled to it. The orchestration sits above any specific tool, never inside one.
4. **No new maintenance burden.** Delta Dawn pays back by removing cognition cost; it cannot add recurring Chase-maintenance hours. If a piece of Delta Dawn needs >2 hrs/wk to keep working, that piece is the wrong shape.
5. **Smallest believable v1.** Per `OPERATING_DOCTRINE.md` acceptable-incompleteness: a rough version that proves the loop is more valuable than a polished version that hasn't shipped.
6. **Doctrine-bound output.** Every package routes through the doctrine. No MBT framing. No enterprise voice. No generic-festival drift. No advocacy framing in partner artifacts. The institutional rails are non-negotiable.
7. **Bias to reversible.** Per `AUTONOMY_RULES.md` core stance #4: a 10-minute reversible draft beats a 2-hour proposal. Delta Dawn produces; humans dispatch; the cost of "discard this draft" is near zero.

---

## Success metric

Delta Dawn succeeds if Chase can:

1. dump a rough intent,
2. receive a coherent operational package,
3. approve the parts that hold up,
4. and move faster with less fragmentation

— **without adding any recurring maintenance burden to Chase's calendar.**

A single metric, two halves. Both halves are load-bearing.

### Failure modes — any of these means the project is misshapen

- Chase spends 2+ hrs/wk maintaining Delta Dawn itself.
- The system performs Tier 3+ actions without explicit approval.
- Output drifts from doctrine voice (advocacy creeping into partner memos, enterprise tone in operational docs, MBT framing resurfacing).
- It becomes a "product" Chase markets externally.
- It creates Tracy / Amy onboarding burden.
- It accumulates feature surface ("dashboards," "analytics," "personas," "automation flows") that the doctrine explicitly forbids.

### Reopen / kill conditions

The success metric is what Delta Dawn is judged on. The triggers below are when it gets paused or killed regardless of how the packaging itself looks.

- **If v1 consumes >2 hrs/wk of Chase's maintenance time after a 30-day shakedown**, the project is misshapen. Pause or kill before adding more surface.
- **If output drifts from doctrine voice in three consecutive packages**, the orchestration layer needs rework before more surface is built. Stop and re-anchor.

---

## Doctrine stack relationship

Delta Dawn sits below the doctrine, not alongside it. Every doctrine document constrains Delta Dawn; Delta Dawn does not modify the doctrine.

| Doctrine layer | File | Role for Delta Dawn |
|---|---|---|
| Constitution | `OPERATING_DOCTRINE.md` | Hard prohibitions Delta Dawn enforces in every output. |
| Settled decisions | `DECISIONS.md` | Facts Delta Dawn never reopens absent reopen-condition citation. |
| Anti-goals | `OPTIMIZATION_ANTI_GOALS.md` | Optimization patterns Delta Dawn will not propose. |
| Energy budget | `ENERGY_RULES.md` | Delta Dawn's own existence is constrained by this — it must pay back its cost or it should not exist. |
| Authority tiers | `AUTONOMY_RULES.md` | The action-by-action gating mechanism. |
| Hierarchy | `SYSTEM_HIERARCHY.md` | Which layer of Big Muddy gets packaging time first. |
| Operational state | `THIS_WEEK.md` / `OPEN_LOOPS.md` | What Delta Dawn updates as a side effect of producing packages. |

If a package Delta Dawn would generate contradicts any of these, Delta Dawn surfaces the contradiction. It does not "split the difference."

---

## Scope boundaries Delta Dawn enforces by default

Delta Dawn applies every hard prohibition in `OPERATING_DOCTRINE.md`, every anti-goal in `OPTIMIZATION_ANTI_GOALS.md`, and every Tier 4 forbidden action in `AUTONOMY_RULES.md` as an invariant on output. The doctrine docs are the canonical list; this document does not duplicate them.

Examples — illustrative, not exhaustive:

- No MBT / Glass Engine framing in any artifact.
- No advocacy voice in any artifact destined for Tracy or Amy.
- No proposals that consume photography time without explicit economic justification beating the ~$50/hr opportunity cost.

If a Chase intent appears to require any prohibited surface, Delta Dawn surfaces the conflict, cites the doctrine reference, and asks whether the decision is reopening, the request is mis-stated, or there is a one-time exception.

---

## What this document deliberately does not say

The following are out of scope for VISION. They are inputs to the next two documents.

- **Architecture** — surface choice (terminal vs. minimal admin page vs. markdown-driven local), state persistence, AI routing, connector wiring. See `DELTA_DAWN_ARCHITECTURE.md`.
- **v1 build sequence** — which packages get supported first, what gets deferred, what gets explicitly killed. See `DELTA_DAWN_V1_ROADMAP.md`.
- **Specific operational commands** the first version supports.
- **A / B / C survival matrix** for individual components.
- **Inheritance details** for the existing tactical Delta Dawn footprint — when and how the GChat webhook, Cloudbeds reader, and Siri voice key get wired in as connectors.

Vision names the boundary. Architecture walks the implementation inside it. Roadmap says what gets built first.

---

## Open questions surfaced

Items VISION cannot resolve; flagged for the next documents and for `OPEN_LOOPS.md`.

1. **Surface choice** depends on Friday's A / B / C infrastructure decision. Under Option A (pure off-the-shelf), the Next.js app goes away and the surface cannot live there. Under Option B / C, a minimal admin page is possible but not required. Default assumption pending decision: filesystem + markdown + CLI is the lowest-common-denominator surface and should work under any option. Re-evaluate once A / B / C lands.

2. **Persona vs. desk tension.** `OPEN_LOOPS.md` carries: "Agent personas (Cos / Patch / Delta Dawn / Archivist / Scout) — formal specification | Deliberately not built. Should emerge through operational friction." This vision's position: Delta Dawn is a desk and a workflow surface, not a character. The name is inherited from existing tactical infrastructure. If a persona emerges later — voice, name, conversational identity — that is a separate decision tracked through `OPEN_LOOPS.md`, not built into v1.

3. **State persistence model.** How Delta Dawn remembers what was proposed, approved, edited, or dispatched without a database. Filesystem-first answer needed in `DELTA_DAWN_ARCHITECTURE.md`.

4. **Connector activation order.** The existing tactical Delta Dawn footprint (GChat webhook, Cloudbeds read-only, Siri voice) is real but out of v1 scope. When and how these are introduced is a roadmap question, not a vision question.

5. **Partner-facing surface gating.** The doctrine forbids partner-operational changes without conversation. Delta Dawn's partner-summary outputs are draft-only by default and are routed through Chase before any Tracy / Amy delivery. Confirming with Tracy + Amy that they want partner-summary outputs at all is a separate Tier 3 question for later.

---

*This document is constitutional for Delta Dawn. Changes rarely. If it grows past four pages, doctrine has bled into implementation — push the new content into `DELTA_DAWN_ARCHITECTURE.md` or `DELTA_DAWN_V1_ROADMAP.md` instead.*
