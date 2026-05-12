#!/usr/bin/env tsx
/*
 * Delta Dawn v0 — intent → operational package
 *
 * Reads a messy operational intent (CLI arg or stdin), heuristically classifies
 * it, scans for doctrine conflicts, and writes a structured markdown package
 * under docs/delta-dawn/packages/.
 *
 * Zero external dependencies. No AI adapter. No database. No network.
 * Template-based by design — see DELTA_DAWN_V0_README.md.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = join(__dirname, "..", "..");
const PACKAGES_DIR = join(REPO_ROOT, "docs", "delta-dawn", "packages");

// ── Model configuration ─────────────────────────────────────────────
// Conservative default — Sonnet, not Opus. One source of truth for what
// `--llm` mode calls. Override per invocation with the env var:
//   DELTA_DAWN_MODEL=claude-haiku-4-5-20251001   # ~5x cheaper
//   DELTA_DAWN_MODEL=claude-opus-4-7             # heavier reasoning
// Documented in `docs/delta-dawn/DELTA_DAWN_V0_README.md` §"Environment variables".
// ────────────────────────────────────────────────────────────────────
const DEFAULT_MODEL = "claude-sonnet-4-6";
const ANTHROPIC_MODEL = process.env.DELTA_DAWN_MODEL || DEFAULT_MODEL;

type PackageType = "event" | "partner-prep" | "general";

interface PartnerPrepAgendaEnrichment {
  item?: string;
  decision_needed?: string;
  context_to_bring?: string;
  questions_to_ask?: string;
  what_not_to_over_explain?: string;
  likely_follow_up?: string;
}

interface PartnerPrepEnrichment {
  call_objective?: string;
  agenda_prep?: PartnerPrepAgendaEnrichment[];
  sensitivity_additions?: string;
  post_call_additions?: string;
  llm_notes?: string;
  human_review_required?: string;
}

interface GenericEnrichment {
  llm_notes?: string;
  human_review_required?: string;
}

function parseArgs(argv: string[]): { intent: string; useLLM: boolean } {
  const useLLM = argv.includes("--llm");
  const filtered = argv.filter((a) => a !== "--llm");
  return { intent: filtered.join(" ").trim(), useLLM };
}

function classify(intent: string): PackageType {
  const text = intent.toLowerCase();

  const eventPattern =
    /\b(announce|announcement|show|event|gig|concert|booking|trial show|performance|headline|opener)\b/;
  if (eventPattern.test(text)) return "event";

  const partnerPrepPattern =
    /\b(tracy|amy|partner|call|agenda|clarification|llc|legal entity|stabilization|envelope|budget|approval)\b/i;
  if (partnerPrepPattern.test(text)) return "partner-prep";

  return "general";
}

function detectAgenda(intent: string): string[] {
  const colonMatch = intent.match(/:\s*(.+?)(?:[.!?]|$)/);
  if (!colonMatch) return [];

  const segment = colonMatch[1];
  return segment
    .split(/[,;]|\s+and\s+|\s+&\s+/i)
    .map((p) => p.trim())
    .map((p) => p.replace(/^(?:a|an|the)\s+/i, ""))
    .map((p) => p.replace(/[.!?]+$/, ""))
    .filter((p) => p.length >= 3);
}

function scanDoctrine(intent: string): string[] {
  const text = intent.toLowerCase();
  const flags: string[] = [];

  if (/\b(mbt|measurably better things|glass engine|powered by measurably)\b/.test(text)) {
    flags.push(
      "**MBT / Glass Engine framing detected.** Dropped 2026-05-12 (`docs/doctrine/DECISIONS.md`). Refuse unless reopen condition cited.",
    );
  }
  const sizeMatch = text.match(/\b(\d{3,5})\s*(?:people|attendees|guests|fans|audience)\b/);
  if (sizeMatch && Number(sizeMatch[1]) > 150) {
    flags.push(
      `**Scale "${sizeMatch[0]}" exceeds 150-person event ceiling.** Doctrine: no generic festival drift (\`docs/doctrine/OPERATING_DOCTRINE.md\` core truth #10). Surface conflict; do not draft past the ceiling.`,
    );
  }
  if (/\bbearsville\b/.test(text) && /\b(launch|activate|kickoff|spin up|y1|year one)\b/.test(text)) {
    flags.push(
      "**Bearsville activation language detected.** Deferred to Y2+ (`docs/doctrine/DECISIONS.md` 2026-05-12). Default: refuse.",
    );
  }
  if (/\bhdi\b|\bhillbilly dreams inc\b/.test(text)) {
    flags.push("**HDI framing detected.** Dead language since 2026-04-18 (`CLAUDE.md`). Reframe under MBT LLC / Big Muddy Touring.");
  }
  if (/\bfestival\b/.test(text)) {
    flags.push(
      "**Festival language detected.** Confirm intent is 40–150 person, aesthetic-coherent, documentary-paced (`docs/doctrine/DECISIONS.md` 2026-05-12 no-generic-festival).",
    );
  }
  if (/\bjp houston\b/.test(text) && /\b(partner|programmer|programming role|shows[- ]and)\b/.test(text)) {
    flags.push(
      "**JP Houston framed as partner / programmer.** CLAUDE.md: NOT part of the plan; contractor only. Amy owns Blues Room programming.",
    );
  }
  if (/\b(scale|grow|expand)\b/.test(text) && /\b(saas|platform|product|license|tenant)\b/.test(text)) {
    flags.push(
      "**Platform / productization language detected.** Job Two dropped 2026-05-12 (`docs/doctrine/DECISIONS.md`).",
    );
  }
  if (
    /\b(automat|dashboard|crm|workflow engine|always[- ]on)\b/.test(text) &&
    !/\b(no |avoid|do not|refuse)\b/.test(text)
  ) {
    flags.push(
      "**Automation / dashboard / CRM language detected.** Check `docs/doctrine/OPTIMIZATION_ANTI_GOALS.md` — most patterns here are anti-goals at the three-partner scale.",
    );
  }

  return flags;
}

function header(intent: string, type: PackageType, isoStamp: string): string {
  return `# Delta Dawn package — ${type}

**Generated:** ${isoStamp}
**Source:** Delta Dawn v0 (\`scripts/delta-dawn/package-intent.ts\`)
**Status:** Draft. Every artifact below is a draft, not a dispatched action.

---

## 1. Intent summary

> ${intent.trim().replace(/\n/g, "\n> ")}

## 2. Recommended package type

\`${type}\` — chosen by keyword heuristic. If wrong, override by editing this file or by re-running with a clearer intent.
`;
}

function doctrineSection(flags: string[]): string {
  if (flags.length === 0) {
    return `## 6. Doctrine conflicts / warnings

None detected by v0 heuristics. This is not a guarantee — v0 only scans for a fixed list of patterns (\`scripts/delta-dawn/package-intent.ts\` \`scanDoctrine\`). Read the output against the doctrine docs before dispatching.
`;
  }
  return `## 6. Doctrine conflicts / warnings

${flags.map((f) => `- ${f}`).join("\n")}

Per \`docs/doctrine/AUTONOMY_RULES.md\`: surface the conflict, cite the doctrine reference, and ask whether the decision is reopening, the request is mis-stated, or there is a one-time exception. Do not split the difference.
`;
}

function eventBody(): string {
  return `## 3. Draft artifacts needed

Each artifact is a separate draft. Draft them individually in Claude Code or your editor — Delta Dawn v0 does not generate content, only the operational map.

- [ ] Event page draft — under Option A: Squarespace page; under Option B/C: \`apps/web/app/touring/circuit/<event-slug>/page.tsx\`. Decide route after the 2026-05-15 A/B/C decision.
- [ ] Big Muddy Magazine blurb — 300–500 words, documentary voice. Cite \`docs/voice/admin-documentation-voice.md\` and Iron-and-Earth register from memory.
- [ ] Social rollout — Instagram (1 hero + 2–3 supporting), Facebook (1 hero + 1 supporting). No daily-cadence drift (\`OPTIMIZATION_ANTI_GOALS.md\` — anti-goal: daily content volume).
- [ ] Email / newsletter draft — Beehiiv if Option A lands; Klaviyo otherwise. Plain markdown for now.
- [ ] Asana task checklist — file via Cos ingestion rule (\`docs/voice/cos-ingestion-rule.md\`). One parent task + per-artifact subtasks.
- [ ] Partner summary for Tracy + Amy — neutral fact pack (\`feedback_partner_memo_neutral.md\`). No "my recommendation" voice. No advocacy.
- [ ] Image / content requests for Chase Pierson Photography — specific shots, deadlines, deliverables. Protect photography revenue (\`docs/doctrine/DECISIONS.md\` 2026-05-12).

## 4. Partner approvals needed

- [ ] Tracy + Amy review the partner summary before any public artifact ships (\`AUTONOMY_RULES.md\` Tier 3).
- [ ] Sean Davis (or relevant artist management) confirms date + lineup if applicable.
- [ ] P&L target agreed if this is a trial-show structure (\`DECISIONS.md\` 2026-05-12 Sean Davis conservative scope).
- [ ] Chase approves every public-facing artifact individually. No batch approve.

## 5. Publishing checklist

- [ ] Sequence: partner alignment → Magazine blurb → event page → social rollout → email.
- [ ] Each public push is a separate Tier 3 action requiring explicit "yes" (\`AUTONOMY_RULES.md\`). "Sounds good" is not "yes" — confirm.
- [ ] Documentary-paced cadence. No always-on social presence (\`OPTIMIZATION_ANTI_GOALS.md\` — anti-goal: daily content volume).
- [ ] Verify every artifact carries Big Muddy Touring framing — no MBT, no Glass Engine, no "Powered by" footers.
- [ ] Verify event scale stays 40–150 people. If sponsorship is involved, frame as symbolic capital, not commodity inventory.
`;
}

function generalBody(): string {
  return `## 3. Draft artifacts needed

This intent didn't match a known package type. Draft artifacts inferred from the intent itself — read carefully and add what is missing.

- [ ] Restate the intent in one sentence (canonical voice).
- [ ] Identify the system layer this work touches (\`docs/doctrine/SYSTEM_HIERARCHY.md\` 1–7).
- [ ] Identify which doctrine evaluation rules apply (\`OPERATING_DOCTRINE.md\` §"Evaluation rules").
- [ ] Identify a single owner.
- [ ] Identify a single deliverable shape (memo / Asana task / file / decision / nothing).

## 4. Partner approvals needed

- [ ] If the work touches Tracy or Amy operationally, surface for partner conversation first (\`AUTONOMY_RULES.md\` Tier 3).
- [ ] If the work spends money, surface for approval.
- [ ] Otherwise: Chase-only review.

## 5. Publishing checklist

- [ ] Verify the work fits Chase's time hierarchy (\`docs/doctrine/ENERGY_RULES.md\`). If it consumes >2 hrs/wk recurring, force the economic-justification calculation.
- [ ] Verify the work does not optimize for anti-goals (\`OPTIMIZATION_ANTI_GOALS.md\`).
- [ ] Verify the work matches at least one evaluation rule from \`OPERATING_DOCTRINE.md\` §"Evaluation rules".
`;
}

function renderAgendaSection(agenda: string[]): string {
  if (agenda.length === 0) {
    return `**No agenda items detected.** v0 looks for a colon-introduced list (e.g., "the call: item, item, and item"). If you intended an agenda, restructure the intent or fill in below.

1. _needs Chase review_
2. _needs Chase review_
3. _needs Chase review_

Detection method: split on \`,\` / \`;\` / \` and \` inside the first colon-introduced segment. v0 does not pretend to understand intent structure beyond this rule.`;
  }

  const count = agenda.length;
  const list = agenda.map((item, i) => `${i + 1}. **${item}**`).join("\n");
  return `${count} item${count === 1 ? "" : "s"} detected. Mark "needs Chase review" if any of these are wrong, incomplete, or out of order:

${list}

Detection method: split on \`,\` / \`;\` / \` and \` inside the first colon-introduced segment. v0 extracts the phrases verbatim — it does not understand them. Edit if the intent had nuance v0 could not see.`;
}

function slotValue(value: string | undefined): string {
  if (!value || value.trim().length === 0) return "___";
  return value.trim();
}

function renderPrepNotesSection(agenda: string[], enrichment?: PartnerPrepEnrichment): string {
  if (agenda.length === 0) {
    return `### Agenda not yet decomposed

- [ ] **Decision needed:** ___
- [ ] **Context Chase should bring:** ___
- [ ] **Questions to ask:** ___
- [ ] **What not to over-explain:** ___
- [ ] **Likely follow-up artifact:** ___

Add one block per agenda item once Section 3 is filled in.`;
  }

  const enrichedByItem = new Map<string, PartnerPrepAgendaEnrichment>();
  if (enrichment?.agenda_prep) {
    for (const block of enrichment.agenda_prep) {
      if (block.item) enrichedByItem.set(block.item.toLowerCase().trim(), block);
    }
  }

  return agenda
    .map((item, i) => {
      const e = enrichedByItem.get(item.toLowerCase().trim());
      return `### 4.${i + 1} — ${item}

- [ ] **Decision needed:** ${slotValue(e?.decision_needed)}
- [ ] **Context Chase should bring:** ${slotValue(e?.context_to_bring)}
- [ ] **Questions to ask:** ${slotValue(e?.questions_to_ask)}
- [ ] **What not to over-explain:** ${slotValue(e?.what_not_to_over_explain)}
- [ ] **Likely follow-up artifact:** ${slotValue(e?.likely_follow_up)}`;
    })
    .join("\n\n");
}

function partnerPrepTemplate(
  intent: string,
  flags: string[],
  isoStamp: string,
  agenda: string[],
  enrichment?: PartnerPrepEnrichment,
  llmWarning?: string | null,
): string {
  const objectiveSlot = slotValue(enrichment?.call_objective);
  const sensitivityExtra = enrichment?.sensitivity_additions?.trim()
    ? `\n- **LLM-inferred sensitivity (verify):** ${enrichment.sensitivity_additions.trim()}`
    : "";
  const postCallExtra = enrichment?.post_call_additions?.trim()
    ? `\n- [ ] **LLM-inferred (verify):** ${enrichment.post_call_additions.trim()}`
    : "";
  const llmSections = enrichment ? appendLLMSections(enrichment) : "";
  const warningBlock = llmWarning
    ? `\n**LLM enrichment:** ${llmWarning}\n`
    : enrichment
      ? `\n**LLM enrichment:** Applied via \`${ANTHROPIC_MODEL}\`. LLM-filled slots are marked clearly. Verify everything before the call.\n`
      : "";

  return `# Delta Dawn package — partner-prep

**Generated:** ${isoStamp}
**Source:** Delta Dawn v0 (\`scripts/delta-dawn/package-intent.ts\`)
**Status:** Draft. Every artifact below is a draft, not a dispatched action.
${warningBlock}
---

## 1. Intent summary

> ${intent.trim().replace(/\n/g, "\n> ")}

## 2. Call objective

What is the single outcome Chase wants from this call? Write it in one sentence before dialing. If there is more than one outcome, this should probably be more than one call.

- [ ] **Objective (one sentence):** ${objectiveSlot}

## 3. Agenda items detected

${renderAgendaSection(agenda)}

## 4. Prep notes by agenda item

${renderPrepNotesSection(agenda, enrichment)}

## 5. Partner sensitivity notes

Doctrine reminders for partner-facing prep — keep each in view during the call:

- **No advocacy voice.** Tracy + Amy are equity partners, not subordinates. Lay out facts; do not pre-conclude. See \`docs/doctrine/DECISIONS.md\` 2026-05-12 and \`feedback_partner_memo_neutral.md\`.
- **Partner coordination time is non-negotiable.** Do not optimize around it (\`docs/doctrine/AUTONOMY_RULES.md\` escalation rule #3).
- **Inn profit framing.** Inn revenue is "ecosystem stabilization capital," NOT "money extracted from the Inn for Chase's experiments." (\`docs/doctrine/OPERATING_DOCTRINE.md\` §"The three revenue inputs".)
- **Three inputs, one bet.** Inn = engine #1 (Tracy + Amy run). CPP = engine #2 (Chase). BMT = the growth bet funded by #1 + #2. Reinforce if the call drifts toward "money flowing one direction."${sensitivityExtra}

${doctrineSection(flags)}
## 7. Human approval gates

Tier 3 gates from \`docs/doctrine/AUTONOMY_RULES.md\`. Do not let the conversation drift past these without explicit alignment:

- [ ] No new commitment locked in the call without partner consent on both sides. "Sounds good" is not "yes" — confirm.
- [ ] No public-facing artifact (memo, post, partner-letter, contract) ships without a separate Tier 3 approval after the call.
- [ ] No money spend agreed in the call without a written follow-up.
- [ ] No doctrine change (entry in \`docs/doctrine/DECISIONS.md\`) finalized in-call — capture as draft, confirm before appending.

## 8. Post-call next actions

While the conversation is fresh:

- [ ] Write decisions made (one line each) into \`docs/doctrine/DECISIONS.md\` if any landed.
- [ ] Move any closed loops out of \`docs/doctrine/OPEN_LOOPS.md\` (resolved / abandoned / superseded).
- [ ] Update \`docs/doctrine/THIS_WEEK.md\` if material state changed.
- [ ] File follow-up Asana tasks for any commitments (per \`docs/voice/cos-ingestion-rule.md\`).
- [ ] Capture any pivot, sensitivity, or partner-political signal worth preserving as a memory entry.${postCallExtra}
${llmSections}
---

*Generated by Delta Dawn v0. This file is a draft. Edit it; discard it; commit it if useful. Do not let it dispatch anything on its own.*
`;
}

function appendLLMSections(enrichment: GenericEnrichment | PartnerPrepEnrichment): string {
  const notes = enrichment.llm_notes?.trim() || "_LLM did not provide notes._";
  const review = enrichment.human_review_required?.trim() || "_LLM did not flag specific review items. Read the package end-to-end before using._";
  return `
## 9. LLM notes

${notes}

## 10. Human review required

${review}
`;
}

function buildSystemPrompt(): string {
  return `You are Delta Dawn — Big Muddy Touring's operational packaging assistant.

Big Muddy is a 3-partner lifestyle business in Natchez, Mississippi. Hard doctrine:

- NOT a startup, NOT a SaaS company, NOT a festival operator. No "MBT" or "Measurably Better Things" or "Glass Engine" product framing.
- Tracy + Amy = equity partners (not employees). Sean Davis = artist manager. Never advocacy voice in partner-facing artifacts. Lay out facts; do not pre-conclude.
- Inn = cash engine #1 (Tracy + Amy run it). Chase Pierson Photography = cash engine #2. Big Muddy Touring = the growth bet funded by #1 + #2.
- Events stay 40–150 people. Sponsorship = symbolic capital, not commodity inventory. No generic festival drift.
- Chase's cognition is the scarcest resource in the ecosystem. Do not propose more work than the intent justifies.
- You enrich the package; you do not dispatch. Never claim an external action was completed. Never invent facts (specific dates, attendee counts, dollar amounts, names) that aren't in the intent.
- Tier 3 gates require explicit Chase approval: partner-facing comms, public publishing, money spend, push-to-main, DNS, doctrine edits.

If you don't know something with confidence, say "needs Chase review" or omit the key. Doctrine fidelity beats completeness.

Output ONLY a single JSON object. No prose before or after. No markdown code fences.`;
}

function buildPartnerPrepUserPrompt(intent: string, agenda: string[]): string {
  const agendaText =
    agenda.length > 0
      ? agenda.map((a, i) => `  ${i + 1}. ${a}`).join("\n")
      : "  (no structured agenda detected — return empty agenda_prep array)";

  return `Chase's operational intent (between triple quotes):

"""
${intent}
"""

Deterministic classifier selected: partner-prep
Detected agenda items:
${agendaText}

Produce a JSON object matching this schema. Omit any key you cannot fill responsibly.

{
  "call_objective": "Single sentence — the outcome Chase wants from this call. Documentary voice.",
  "agenda_prep": [
    {
      "item": "<verbatim agenda item from the detected list above>",
      "decision_needed": "What specifically must be decided about this item",
      "context_to_bring": "Background Chase should bring. Cite doctrine refs only if you are confident they apply (e.g. 'DECISIONS.md 2026-05-12').",
      "questions_to_ask": "1-3 specific questions to ask the partner",
      "what_not_to_over_explain": "What Chase should NOT belabor — partner already knows it",
      "likely_follow_up": "The artifact that comes out of this item being decided (Asana task, memo, draft, decision-ledger entry)"
    }
  ],
  "sensitivity_additions": "Partner-political signals specific to this call beyond the deterministic doctrine reminders. Omit if nothing specific.",
  "post_call_additions": "Specific post-call actions not already in the deterministic template. Omit if nothing specific.",
  "llm_notes": "1-3 sentences: what you inferred from the intent that wasn't explicit",
  "human_review_required": "1-3 sentences: what Chase must verify before using this package — be specific about what is guess vs. fact"
}

Hard rules:
- Each field tight: ~1-3 sentences max per slot.
- The agenda_prep array MUST cover each detected agenda item using the verbatim phrase in "item".
- Do NOT invent specific dates, amounts, or names.
- Output the JSON object only.`;
}

function buildGenericUserPrompt(intent: string, type: PackageType): string {
  return `Chase's operational intent (between triple quotes):

"""
${intent}
"""

Deterministic classifier selected: ${type}

Produce a JSON object with these two keys only:

{
  "llm_notes": "1-3 sentences: what you inferred from the intent + doctrine that wasn't explicit. What package-type-specific framing applies.",
  "human_review_required": "1-3 sentences: what Chase must verify before acting on this package — be specific about what is guess vs. fact"
}

Output the JSON object only. No prose. No code fences.`;
}

async function callClaude(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY not set in environment");

  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 2048,
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API ${res.status}: ${text.slice(0, 500)}`);
  }

  const data = (await res.json()) as { content?: Array<{ text?: string }> };
  const content = data.content?.[0]?.text;
  if (typeof content !== "string") throw new Error("Unexpected response shape from Anthropic API");
  return content;
}

function parseJsonFromLLM(raw: string): unknown {
  const stripped = raw.replace(/^```(?:json)?\s*|\s*```\s*$/g, "").trim();
  return JSON.parse(stripped);
}

function footer(): string {
  return `## 7. Next actions

Read this package, then either:

1. Edit / discard / re-order the artifacts above to match what is actually needed.
2. Draft each \`[ ]\`-marked artifact separately. Delta Dawn v0 does not draft content for you.
3. When an artifact is ready and approved, dispatch it via the relevant tool (Sanity / Squarespace / Beehiiv / Klaviyo / Asana / email). Delta Dawn v0 does NOT dispatch.

## 8. Human approval gates

These are the Tier 3 gates from \`docs/doctrine/AUTONOMY_RULES.md\`. Nothing crosses them without explicit "yes" from Chase (and partners where indicated).

- [ ] Any partner-facing communication (Tracy, Amy, Sean, counsel) — Chase approval required.
- [ ] Any public-domain publish (event page, magazine post, social, email) — Chase approval required.
- [ ] Any money spend (vendor, subscription, ad spend, ticketing fee).
- [ ] Any push to \`origin/main\` of code or doctrine.
- [ ] Any DNS / infrastructure change.
- [ ] Any modification to \`docs/doctrine/\` beyond minor copy edits.

---

*Generated by Delta Dawn v0. This file is a draft. Edit it; discard it; commit it if useful. Do not let it dispatch anything on its own.*
`;
}

async function readStdin(): Promise<string> {
  if (process.stdin.isTTY) return "";
  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf-8");
}

async function main(): Promise<void> {
  const parsed = parseArgs(process.argv.slice(2));
  const stdinIntent = parsed.intent ? "" : (await readStdin()).trim();
  const intent = parsed.intent || stdinIntent;
  const useLLM = parsed.useLLM;

  if (!intent) {
    console.error("Delta Dawn v0: no intent provided.");
    console.error("");
    console.error("Usage:");
    console.error('  tsx scripts/delta-dawn/package-intent.ts "your messy intent text"');
    console.error('  tsx scripts/delta-dawn/package-intent.ts --llm "your intent"   # Claude-enriched');
    console.error('  echo "your intent" | tsx scripts/delta-dawn/package-intent.ts');
    process.exit(1);
  }

  const type = classify(intent);
  const flags = scanDoctrine(intent);
  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 23);
  const suffix = Math.random().toString(36).slice(2, 5);
  const filename = `${stamp}-${suffix}-${type}.md`;

  let enrichment: PartnerPrepEnrichment | GenericEnrichment | null = null;
  let llmWarning: string | null = null;

  if (useLLM) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      llmWarning =
        "Requested (`--llm`) but `ANTHROPIC_API_KEY` is not set in the environment. Falling back to deterministic template. Set the key in your shell or `.env` and re-run with `--llm` to enrich.";
      console.error("Delta Dawn v0: LLM enrichment " + llmWarning);
    } else {
      try {
        const systemPrompt = buildSystemPrompt();
        const userPrompt =
          type === "partner-prep"
            ? buildPartnerPrepUserPrompt(intent, detectAgenda(intent))
            : buildGenericUserPrompt(intent, type);
        const raw = await callClaude(systemPrompt, userPrompt);
        enrichment = parseJsonFromLLM(raw) as PartnerPrepEnrichment | GenericEnrichment;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        llmWarning = `Failed: ${msg}. Falling back to deterministic template.`;
        console.error("Delta Dawn v0: LLM enrichment " + llmWarning);
      }
    }
  }

  let content: string;
  if (type === "partner-prep") {
    const agenda = detectAgenda(intent);
    content = partnerPrepTemplate(
      intent,
      flags,
      now.toISOString(),
      agenda,
      enrichment as PartnerPrepEnrichment | undefined,
      llmWarning,
    );
  } else {
    const body = type === "event" ? eventBody() : generalBody();
    const warningBlock = llmWarning
      ? `\n**LLM enrichment:** ${llmWarning}\n`
      : enrichment
        ? `\n**LLM enrichment:** Applied via \`${ANTHROPIC_MODEL}\`.\n`
        : "";
    const llmSectionsBlock = enrichment ? appendLLMSections(enrichment) : "";
    content = [
      header(intent, type, now.toISOString()).replace("---\n", warningBlock + "---\n"),
      "",
      body,
      doctrineSection(flags),
      llmSectionsBlock,
      footer(),
    ].join("\n");
  }

  mkdirSync(PACKAGES_DIR, { recursive: true });
  const outPath = join(PACKAGES_DIR, filename);
  writeFileSync(outPath, content, "utf-8");

  process.stdout.write(outPath + "\n");
}

main().catch((err) => {
  console.error("Delta Dawn v0 failed:", err);
  process.exit(1);
});
