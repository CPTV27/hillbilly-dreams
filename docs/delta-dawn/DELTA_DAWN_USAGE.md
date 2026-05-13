# Delta Dawn — Usage

**Status:** Operational manual for day-to-day use of the Delta Dawn Operator UI.
**Companion to:** `DELTA_DAWN_VISION.md` (why it exists), `DELTA_DAWN_AGENT_WORKBENCH.md` (future execution boundaries), `DELTA_DAWN_V0_README.md` (technical setup).
**Last revised:** 2026-05-13

This document explains how a human actually uses Delta Dawn day-to-day. Use it like an operational prep desk — not like ChatGPT, and not like a full autonomous agent. No grand language, no "AI copilot" framing.

---

## Open the Operator UI

```
http://localhost:3000/admin/delta-dawn
```

If the page won't load:

```bash
cd ~/hillbilly-dreams
pnpm dev
```

Wait for the server banner, then reload the URL.

---

## The workflow

### Step 1 — Describe the work

Type one messy operational intent into the textarea.

Examples:

```
Prep for the Tracy call: LLC name, Studio C clarification, stabilization-capital envelope.
```

```
Help me get ready for Friday's show.
```

```
Turn this Big Muddy Inn idea into an article draft and social package.
```

```
Need a follow-up plan after the Visit Natchez meeting.
```

Don't think in templates. Don't choose sources. Just describe what needs to move forward.

### Step 2 — Click "Propose workplan"

This is the important layer.

Delta Dawn will:

- classify the request,
- infer the work type,
- detect agenda items,
- propose draftable artifacts,
- pre-check the likely-needed outputs.

Examples of proposed artifacts:

- talking points,
- agendas,
- run-of-show,
- article drafts,
- social rollout,
- checklists,
- follow-up notes,
- settlement sheets,
- task-tracker copy.

At this stage:

- nothing is generated yet,
- nothing is sent,
- nothing is executed.

This is the approval gate.

### Step 3 — Select what you actually want

You decide:

- which outputs matter,
- which are unnecessary,
- what the system should draft.

Example:

- keep "30-minute agenda"
- uncheck "post-call follow-ups"
- keep "talking points"
- skip "task tracker copy"

That selection step is the load-bearing control surface.

### Step 4 — Click "Generate drafts"

**If Anthropic billing / key works:**

- Delta Dawn drafts the selected artifacts,
- packages them into one markdown file,
- saves the package to disk.

**If Anthropic fails:**

- the system fails honestly,
- tells you why,
- does not hallucinate drafts.

All generated packages write here:

```
docs/delta-dawn/packages/
```

---

## What it is good for

Right now, the strongest use cases are:

**Partner prep**

- Tracy calls
- Amy coordination
- Studio C meetings
- Investor / operator prep

**Event operations**

- Show-day prep
- Run of show
- Venue coordination
- Load-in checklists

**Editorial work**

- Article drafts
- Social packages
- Rollout planning
- Interview prep

**Operational coordination**

- Follow-ups
- Work breakdowns
- Decision prep
- Clarifying next actions

---

## What it is NOT

Not:

- a chatbot,
- an autonomous agent,
- a publishing system,
- a task manager,
- a CRM,
- an orchestration platform.

It prepares work. You approve outputs. Humans execute decisions.

That distinction is the reason the system currently feels sane instead of theatrical.

---

*Day-to-day usage doc. Updates when the workflow changes, not when feature ideas surface. Pair with VISION (why), AGENT_WORKBENCH (what it can act on), and V0_README (how to wire it up).*
