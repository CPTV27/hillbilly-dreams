# Delta Dawn v0 — README

**Status:** Prototype. Doctrine-aligned with `DELTA_DAWN_VISION.md`. Not production.
**Last revised:** 2026-05-12

This is the smallest believable Delta Dawn. It exists to prove the packaging loop — rough intent in, structured operational package out — without committing to any infrastructure, schema, dependency, or surface that the doctrine hasn't sanctioned.

---

## What v0 does

1. Read a freeform operational intent (CLI argument or stdin).
2. Classify it heuristically as one of three package types: `event`, `partner-prep`, or `general`.
3. Scan the intent for doctrine conflicts using a fixed pattern list.
4. For `partner-prep`, decompose the colon-introduced agenda list into per-item prep blocks.
5. Optionally call Claude to enrich the package with inferred slot content (off by default; opt in with `--llm`).
6. Write a structured markdown package to `docs/delta-dawn/packages/<timestamp>-<rand>-<type>.md`.

That is the entire scope.

---

## What v0 does not do

- Does not call any LLM by default. The `--llm` flag is opt-in; deterministic mode requires no network access and no API key.
- Does not import from `apps/web/lib/ai-models.ts` or any workspace package. Zero coupling to Next.js.
- Does not depend on the `@anthropic-ai/sdk` package — LLM calls use native Node `fetch`.
- Does not write to any database. Filesystem only.
- Does not dispatch any artifact (no email, no social, no Asana, no Sanity, no Squarespace).
- Does not run a server, daemon, watcher, or scheduled job.
- Does not touch the existing tactical Delta Dawn footprint (GChat webhook, Cloudbeds reader, Siri voice key in `docs/CANONICAL_INFRASTRUCTURE_2026-04-20.md` §4). Those are seed infrastructure for later, per `DELTA_DAWN_VISION.md`.

If any of the above is needed, v0 is not the right surface. Wait for the architecture pass after the 2026-05-15 A/B/C decision lands.

---

## How to invoke

From the repo root:

```bash
# Deterministic mode (default, no API call):
tsx scripts/delta-dawn/package-intent.ts "your messy intent text"

# Stdin form (better for multi-paragraph intent):
cat my-intent.txt | tsx scripts/delta-dawn/package-intent.ts
echo "your intent" | tsx scripts/delta-dawn/package-intent.ts

# LLM-enriched mode (requires ANTHROPIC_API_KEY in environment):
tsx scripts/delta-dawn/package-intent.ts --llm "your messy intent text"
```

Output: prints the path to the generated package file to stdout. The file lives at `docs/delta-dawn/packages/<ISO-timestamp>-<rand>-<type>.md`.

`tsx` is already in repo devDependencies. No additional install needed.

---

## LLM enrichment mode (`--llm`)

**Default behavior is deterministic.** The `--llm` flag is opt-in. When set, v0 calls Claude (default `claude-sonnet-4-6`) once per invocation to fill the empty slots in the package — particularly for `partner-prep`, where Section 4 (Prep notes by agenda item) and Section 2 (Call objective) benefit most from inferred content.

What the LLM does:

- Fills `decision_needed`, `context_to_bring`, `questions_to_ask`, `what_not_to_over_explain`, `likely_follow_up` for each detected agenda item.
- Suggests a single-sentence call objective (Section 2).
- May add a sensitivity note (Section 5) or a post-call action (Section 8) if it spots something specific to the call.
- Adds two new sections to every enriched package: **Section 9 (LLM notes)** and **Section 10 (Human review required)**.

What the LLM never does:

- Never replaces the deterministic classifier or template structure. The classifier's package-type choice is preserved.
- Never invents specific facts (dates, dollar amounts, attendee counts, names) that aren't in Chase's intent.
- Never claims an external action was completed.
- Never bypasses Tier 3 doctrine gates. Every partner-facing artifact, every public publish, every money spend still requires explicit Chase approval after the package is read.

Doctrine context the LLM gets (compressed into the system prompt):

- 3-partner lifestyle business; not a startup; no MBT framing.
- Tracy + Amy are equity partners — no advocacy voice in partner artifacts.
- Three-inputs-one-bet operating model.
- 40–150 person event ceiling; no generic festival drift.
- Chase's cognition is the scarcest resource.
- LLM enriches; never dispatches.

The full doctrine docs are referenced by path, not dumped into context — the LLM is asked to cite only the references it is confident apply.

### Environment variables

| Variable | Required for | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | `--llm` mode only | Authenticates the Claude Messages API call. Without it, `--llm` falls back to deterministic. |
| `DELTA_DAWN_MODEL` | Optional | Overrides the default model (`claude-sonnet-4-6`). Examples: `claude-haiku-4-5-20251001` (cheaper), `claude-opus-4-7` (heavier reasoning). |

Per `CLAUDE.md`: Bitwarden is the canonical credentials store. Pull `ANTHROPIC_API_KEY` from Bitwarden and export it to your shell:

```bash
export ANTHROPIC_API_KEY="sk-ant-..."          # session-scoped
export DELTA_DAWN_MODEL="claude-haiku-4-5-20251001"   # optional, cheaper runs
# or add to your shell profile (~/.zshrc or ~/.bash_profile) for persistence
```

**No secrets in the repo.** `ANTHROPIC_API_KEY` is never committed, never embedded in tracked files, never logged. Do not put it in any `.env*` file inside the repo unless that file is already in `.gitignore`. The script reads only from `process.env` and writes nothing back.

### Graceful fallback

If `--llm` is set but no key is found in the environment, v0 prints a warning to stderr, generates the deterministic package, and adds a top-of-file note explaining that LLM enrichment was requested but unavailable. The package is still produced.

If the API call itself fails (network, rate limit, model error, malformed JSON in the response), the same fallback applies: stderr warning, deterministic package, top-of-file note explaining the failure.

This means `--llm` is always safe to set — it never blocks package generation.

### Cost posture

One enrichment call ≈ ~1,000 input tokens + up to 2,048 output tokens. Per Chase's expected usage (a few packages per day at most), running cost is negligible. If costs ever matter, set `DELTA_DAWN_MODEL=claude-haiku-4-5-20251001` for ~5x cheaper runs.

---

## Output shape

Every package contains eight sections, in order, matching `DELTA_DAWN_VISION.md` §"Target user experience":

1. **Intent summary** — the input verbatim as a blockquote.
2. **Recommended package type** — `event` or `general`, plus how to override.
3. **Draft artifacts needed** — checklist of artifacts Chase needs to draft separately.
4. **Partner approvals needed** — Tier 3 items requiring Tracy / Amy / Sean / counsel sign-off.
5. **Publishing checklist** — sequencing + doctrine-conformance gates.
6. **Doctrine conflicts / warnings** — anything the doctrine scanner flagged.
7. **Next actions** — explicit "what to do with this file."
8. **Human approval gates** — Tier 3 gates from `docs/doctrine/AUTONOMY_RULES.md`.

The package is a **draft**, not a dispatched action. Nothing in v0 publishes, sends, or commits anything.

---

## Doctrine scanner — what it catches

v0's `scanDoctrine` function is a fixed pattern list. It catches:

- MBT / Glass Engine / "Powered by" language → flagged against `DECISIONS.md` 2026-05-12.
- Event scale claims > 150 people → flagged against `OPERATING_DOCTRINE.md` core truth #10.
- Bearsville Y1 activation language → flagged against `DECISIONS.md` 2026-05-12.
- HDI / "Hillbilly Dreams Inc" framing → flagged against `CLAUDE.md` dead-language rule.
- "Festival" language → flagged for confirmation against no-generic-festival doctrine.
- JP Houston framed as partner / programmer → flagged against `CLAUDE.md` 2026-04-30.
- Platform / productization language (SaaS, license, tenant) paired with scale verbs → flagged against Job Two doctrine.
- Automation / dashboard / CRM language → flagged against `OPTIMIZATION_ANTI_GOALS.md`.

This is not exhaustive. The scanner exists to catch the highest-confidence drift patterns, not to enforce the entire doctrine. A package with zero flags is not guaranteed doctrine-clean — read it.

---

## Maintenance posture

v0 is single-file, single-purpose, zero-dependency. Maintenance budget per `ENERGY_RULES.md`: zero recurring hours per week. If v0 ever needs more than a one-off edit to add a doctrine pattern or fix a typo, that is the signal to redesign — not patch.

Per `DELTA_DAWN_VISION.md` reopen / kill conditions:

- If v1 consumes >2 hrs/wk of Chase's maintenance time after a 30-day shakedown, pause or kill before adding more surface.
- If output drifts from doctrine voice in three consecutive packages, the orchestration layer needs rework before more surface is built.

v0 is well under both thresholds by construction (zero deps, zero scheduling, zero state).

---

## What's deliberately deferred

Out of scope for v0; revisit only after the 2026-05-15 A/B/C decision and after v0 has produced enough packages to surface concrete patterns:

- More package types (editorial, partner-update, weekly-planning, sponsor-outreach, venue-update, artist-profile).
- LLM-backed intent classification or summary.
- LLM-backed artifact drafting.
- Connectors to the existing tactical Delta Dawn footprint (GChat / Cloudbeds / Siri).
- Any UI beyond CLI.
- Any state persistence beyond filesystem.
- Any package-to-package memory.

The instinct to add any of the above before friction proves it is needed is the exact "let me build a system for that" anti-pattern in `docs/doctrine/AUTONOMY_RULES.md`. Resist.

---

## Files

- `scripts/delta-dawn/package-intent.ts` — the script.
- `docs/delta-dawn/DELTA_DAWN_VISION.md` — the doctrine artifact this implements.
- `docs/delta-dawn/packages/` — generated package output directory (created on first run).
- `docs/delta-dawn/DELTA_DAWN_V0_README.md` — this file.

---

*v0 succeeds if Chase pastes a messy intent, reads the resulting package, and finds the operational map is roughly correct. v0 fails if the file is ignored, or if it produces output that contradicts the doctrine.*
