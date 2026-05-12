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

type PackageType = "event" | "general";

function classify(intent: string): PackageType {
  const text = intent.toLowerCase();
  const eventPattern =
    /\b(announce|announcement|show|event|gig|concert|booking|trial show|performance|headline|opener)\b/;
  return eventPattern.test(text) ? "event" : "general";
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
  const argIntent = process.argv.slice(2).join(" ").trim();
  const stdinIntent = argIntent ? "" : (await readStdin()).trim();
  const intent = argIntent || stdinIntent;

  if (!intent) {
    console.error("Delta Dawn v0: no intent provided.");
    console.error("");
    console.error("Usage:");
    console.error('  tsx scripts/delta-dawn/package-intent.ts "your messy intent text"');
    console.error('  echo "your intent" | tsx scripts/delta-dawn/package-intent.ts');
    process.exit(1);
  }

  const type = classify(intent);
  const flags = scanDoctrine(intent);
  const now = new Date();
  const stamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 23);
  const suffix = Math.random().toString(36).slice(2, 5);
  const filename = `${stamp}-${suffix}-${type}.md`;

  const body = type === "event" ? eventBody() : generalBody();
  const content = [
    header(intent, type, now.toISOString()),
    "",
    body,
    doctrineSection(flags),
    footer(),
  ].join("\n");

  mkdirSync(PACKAGES_DIR, { recursive: true });
  const outPath = join(PACKAGES_DIR, filename);
  writeFileSync(outPath, content, "utf-8");

  process.stdout.write(outPath + "\n");
}

main().catch((err) => {
  console.error("Delta Dawn v0 failed:", err);
  process.exit(1);
});
