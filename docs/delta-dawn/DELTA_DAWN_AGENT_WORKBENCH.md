# Delta Dawn — Agent Workbench

**Status:** Doctrine extension. Defines the action model for Delta Dawn's next evolution.
**Extends:** `docs/delta-dawn/DELTA_DAWN_VISION.md` (committed `16aec169`)
**Last revised:** 2026-05-13

This document specifies what Delta Dawn is allowed to *do*, not just what it produces. It is the boundary between "Delta Dawn does the thinking" and "Delta Dawn does the doing." It is doctrine, not implementation — no action system is built off of this document yet, and none will be built until friction proves it is needed.

If anything here contradicts `OPERATING_DOCTRINE.md`, `AUTONOMY_RULES.md`, or `DELTA_DAWN_VISION.md`, those documents win.

---

## Operating principle

**Autonomous preparation, approval-gated execution.**

Delta Dawn increasingly does the thinking, drafting, organizing, and file preparation. It does not cross real-world boundaries — sends, publishes, money, partner-facing dispatch — without explicit per-action approval from Chase. The discipline that keeps "preparation" from leaking into "execution" is the action model below.

This extends rather than replaces `DELTA_DAWN_VISION.md`. The desk/packaging-engine framing still holds. The new layer is: when Delta Dawn produces an action proposal alongside a package, that proposal does not execute until Chase clicks.

---

## The three modes

These are operating shapes, not a hierarchy. Mode 1 is complete on its own. Mode 3 is not a "graduation" — it is an addition for specific scenarios where the work is best done with file-system-bounded execution after explicit approval.

### Mode 1 — Ask

- Read-only against the selected source documents.
- Returns answers grounded in those sources, with file-path citations.
- Writes nothing to disk except the optional saved Q&A package itself.
- This is what the Notebook (`/admin/delta-dawn`) does today.

### Mode 2 — Draft

- Produces markdown artifacts for Chase's review.
- Examples: partner-prep packages, article drafts, Asana-ready task text (as text, not filed), event briefs, partner memos, social rollout drafts.
- All output lands in `docs/delta-dawn/packages/` or a designated drafts directory.
- Every artifact is a draft — never sent, never published, never dispatched.
- This is what the Notebook also does today, plus future template additions.

### Mode 3 — Act with approval

- Delta Dawn proposes a discrete action (or sequence of actions).
- Each action is previewed before execution.
- Each action requires per-action approval from Chase before it runs.
- On approval, Delta Dawn executes within the allowed-action set below.
- Each executed action is logged.
- Doctrine conflict at any step blocks execution.

---

## Allowed actions (Mode 3, per-action approval required)

Bounded to filesystem and repo state. No real-world side effects.

1. **Write repo files** into:
   - `docs/delta-dawn/packages/` (generated packages)
   - `docs/delta-dawn/drafts/` (named drafts for later use)
   - `docs/partners/<scoped-subpath>/` (partner artifacts for Chase to review before sharing)
   - `docs/decision-briefs/<scoped-subpath>/` (decision-brief drafts)
2. **Generate packages** through the existing notebook pipeline (same path as Mode 1/2 produce).
3. **Update operational state files** as Tier 1 hygiene per `AUTONOMY_RULES.md`:
   - `docs/doctrine/THIS_WEEK.md` — material state changes only
   - `docs/doctrine/OPEN_LOOPS.md` — open/close loop entries
4. **Create draft Asana task text** as markdown files — never filed to Asana directly. Chase or Cos files them manually if approved.
5. **Read repo files** that Chase explicitly grants source access to (same gating as Mode 1/2 sources).
6. **Move or rename Delta Dawn-generated files** within `docs/delta-dawn/` (housekeeping only — never on Chase-authored files).

Anything not on this list is not allowed, even with approval.

---

## Forbidden actions (Tier 4 — never proposed, never executed)

These are not gated by approval. They are off the menu. If Delta Dawn proposes any of them, the proposal itself is a defect.

- **Send any email, SMS, or partner-facing message.** Not via Resend, not via Gmail, not via Slack, not via any channel.
- **Publish to any public-facing surface.** No Squarespace, no Vercel deploy, no Sanity write, no social post, no Beehiiv send.
- **Spend money.** No SaaS sign-up, no vendor payment, no ad spend, no domain purchase, no API key minting that incurs cost.
- **Modify DNS.** No Cloudflare changes, no domain pointing, no certificate work.
- **Push to `origin/main`** or any other remote branch.
- **Modify `docs/doctrine/`** beyond the explicit Tier 1 hygiene allowance for `THIS_WEEK.md` and `OPEN_LOOPS.md`. `OPERATING_DOCTRINE.md`, `DECISIONS.md`, `AUTONOMY_RULES.md`, `ENERGY_RULES.md`, `SYSTEM_HIERARCHY.md`, `OPTIMIZATION_ANTI_GOALS.md` are read-only to Delta Dawn.
- **Append to `DECISIONS.md`.** Decisions land manually; Delta Dawn may draft the entry as a Mode 2 artifact, but the append itself is Chase's hand.
- **Touch a partner-assigned Asana task.** Per `AUTONOMY_RULES.md` Tier 3 — partner-assigned items require Chase coordination.
- **Call external APIs other than Claude.** No Asana writes, no Sanity writes, no Cloudbeds writes, no GChat sends. Read-only integrations only, and even those stay deferred until a separate doctrine review.
- **Reach beyond the repo or beyond Chase's machine.** Filesystem operations stay inside the repo. Process spawns stay inside the repo's own tooling.

If Chase explicitly requests one of these, it triggers a Tier 3 conversation about whether the boundary is being overridden — not silent execution.

---

## Approval gates

**Per action, not per session.** A single approval does not extend across multiple proposed actions. Each one requires its own explicit signal.

- **Signal:** explicit click on a labeled approval control with the action's name visible. "Approve action 1 of 3" or similar — never a global "Approve all" without per-item review.
- **Wording rule:** "Sounds good," "ok," and ambient assent in chat are not approval signals, matching `AUTONOMY_RULES.md` Tier 3.
- **Expiry:** approval expires when the workbench tab is closed or refreshed. No persistent grant across sessions.
- **Reversibility check:** before approval, Delta Dawn surfaces whether the action is reversible (e.g., a new file write is reversible; an append to `THIS_WEEK.md` is reversible with a diff; renaming a Delta Dawn-generated file is reversible). Anything Delta Dawn cannot reverse with one more action is not allowed to begin with.

---

## Action preview

Before approval, Delta Dawn shows the user:

- **Action type** — e.g., "Write file", "Update OPEN_LOOPS.md", "Move file".
- **Target path** — exact filesystem destination.
- **Content diff** — for file writes: the full content. For updates to existing files: a before/after diff with line numbers.
- **Doctrine references cited** — every doctrine doc the action draws on. If zero references, the proposal itself is suspect.
- **Reversibility note** — how this is undone (e.g., "delete the file", "revert the diff").
- **Doctrine-scan result** — output of the doctrine scanner run against the proposed content.

The preview can be **edited inline before approval** — Chase can adjust the content, the target, or both.
The preview can be **discarded** with no execution and no log entry.

---

## Action log

Append-only markdown files, one per UTC date, under `docs/delta-dawn/action-log/`:

```
docs/delta-dawn/action-log/2026-05-13.md
docs/delta-dawn/action-log/2026-05-14.md
...
```

Each executed action gets an entry:

- **Timestamp** (ISO-8601, UTC + local)
- **Action type**
- **Target path**
- **Content hash** (SHA-256 of the written content, for tamper-detection if Chase ever wants to verify a log)
- **Doctrine references cited** at proposal time
- **Approval timestamp** + the literal approval string Chase clicked
- **Reversibility note** as proposed

The log is **not a database**. No queries, no indexing, no search beyond `grep`. The discipline is "every action leaves a trail that grep can find."

Deletion from the log is forbidden. Editing entries is forbidden. If a log entry is wrong, Delta Dawn appends a correction entry referencing the earlier one — same pattern as `DECISIONS.md` supersession.

---

## Doctrine-conflict halt

Before any Mode 3 action executes, Delta Dawn runs the proposed action and its target content through the doctrine scanner:

- Scanner is the same pattern set as `scripts/delta-dawn/package-intent.ts` (no MBT/Glass Engine framing, no advocacy in partner artifacts, no 150+ event scale, no Bearsville Y1, no photography-time cannibalization without economic justification, no HDI framing, no JP Houston as partner/programmer, etc.) — extended with action-specific rules (e.g., no write to `docs/doctrine/` files outside the Tier 1 set).
- **If any rule fires:** action is blocked, regardless of approval status.
- User sees the conflict + the doctrine citation + the option to revise the action.
- Chase may issue a Tier 3 doctrine override — same path as the no-UI override at `1303c46f`, with explicit "override this rule, with this scope" framing — and the action then proceeds. The override gets a log entry alongside the action.

The scanner does not pretend to enforce the whole doctrine. It catches the highest-confidence drift patterns and reads documents against the citation list. Chase still reads every package before approving anything that ships beyond the repo.

---

## Operating principle restated

**Autonomous preparation, approval-gated execution.**

- Delta Dawn does the cognition-fragmentation absorption work.
- Delta Dawn prepares files, drafts, plans, structured task lists, summaries, partner briefs.
- Chase decides what crosses real-world boundaries.
- The action log is the discipline that prevents drift from "I approved this once" to "I approve everything." Every action is its own decision, every decision is reviewable later, the trail is searchable.

This is not a step toward an autonomous agent. It is the design that **delays** the autonomous-agent question by making approval-gated execution operationally sufficient.

---

## What this document does not specify

Out of scope, deferred to a later doctrine pass:

- **Implementation details** — UI shape, component breakdown, API surface, state management. Implementation waits on Mode 3 friction emerging.
- **Action queue / scheduling.** Forbidden — no queue. Actions are synchronous: propose → preview → approve → execute → log → next.
- **Async or background execution.** Forbidden — every action happens with Chase watching.
- **Multi-user workflows.** Forbidden — single-user, single-principal.
- **Permission system / RBAC.** Forbidden — Chase is the only principal. The doctrine is the permission system.
- **Batch approval.** Forbidden — per-action, every time.
- **Cross-session action chains.** Forbidden — approval expires on tab close.

If the v0 Notebook reveals operational friction that points to Mode 3 being needed, the first implementation pass starts here with this doctrine and these constraints — not a fresh design conversation.

---

## Reopen / kill conditions

Mode 3 ships under the same kill-trigger discipline as v0 (per `DELTA_DAWN_VISION.md`):

- **If Chase rejects three consecutive Mode 3 proposals as wrong-shape**, pause Mode 3 entirely and revisit the proposal templates before any further actions are generated.
- **If any action ever executes without explicit per-action approval — including a single occurrence**, kill Mode 3 immediately. That is a doctrine breach, not a UX bug.
- **If the action log shows more than 2 hrs/wk of Chase reviewing actions** (the `ENERGY_RULES.md` ceiling for recurring cost), the design is misshapen — pause and redesign.
- **If output drifts from doctrine voice in three consecutive Mode 3 packages**, pause and re-anchor the prompts and templates before generating more.

Mode 3 is paused, not deleted, when these triggers fire. The action log captures everything that ran. Resumption is a deliberate decision, not a default.

---

## Doctrine stack relationship

Agent Workbench sits inside the doctrine stack at the same level as `DELTA_DAWN_VISION.md` — both are Delta Dawn-specific extensions of the core doctrine. The base doctrine wins where any contradiction would arise.

| Doctrine layer | File | Role for Mode 3 |
|---|---|---|
| Constitution | `OPERATING_DOCTRINE.md` | Hard prohibitions Mode 3 enforces in every action proposal. |
| Settled decisions | `DECISIONS.md` | Facts Mode 3 never reopens; read-only target for proposals to cite. |
| Anti-goals | `OPTIMIZATION_ANTI_GOALS.md` | Patterns that Mode 3 will not propose, regardless of approval availability. |
| Energy budget | `ENERGY_RULES.md` | Mode 3's own review-time stays under the recurring-task ceiling. |
| Authority tiers | `AUTONOMY_RULES.md` | The Tier 1 / Tier 3 / Tier 4 map *is* the action-class boundary. |
| Hierarchy | `SYSTEM_HIERARCHY.md` | Which layer's work gets Mode 3 attention first (Inn / Photography first, then Touring, then Magazine; Records and Radio rarely). |
| Vision | `DELTA_DAWN_VISION.md` | Desk-not-character, filesystem-first, no-new-maintenance-burden carry forward unchanged. |
| Operational state | `THIS_WEEK.md` / `OPEN_LOOPS.md` | The only doctrine surfaces Mode 3 may write to, under Tier 1 hygiene rules. |

If Mode 3 ever would produce a proposal that contradicts any layer above, the doctrine wins and the proposal does not surface to Chase as approvable.

---

*This document is constitutional for Delta Dawn's action model. Changes rarely. If a Mode 3 implementation later proves these rules wrong in practice, the rules change here first — not in code.*
