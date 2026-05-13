// apps/web/app/api/delta-dawn/draft/route.ts
//
// Delta Dawn Operator — draft step. LLM call. Drafts ONLY the artifacts Chase
// selected in the proposal step. Output is one markdown package with one section
// per selected artifact, saved to docs/delta-dawn/packages/.
//
// Disposable surface. CLI script + shell aliases survive any infrastructure decision.
//
// Constraints:
//   - No DB, no streaming, no websockets, no external dispatch.
//   - Sources read from disk (default set passed from /propose); path-scoped to docs/.
//   - 401 / network / parse failure → graceful fallback with explicit warning.

import { NextRequest, NextResponse } from 'next/server';
import { readFile, writeFile, mkdir } from 'fs/promises';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 90;

const DEFAULT_MODEL = 'claude-sonnet-4-6';
const ANTHROPIC_MODEL = process.env.DELTA_DAWN_MODEL || DEFAULT_MODEL;

const PER_SOURCE_CHAR_LIMIT = 100_000;
const TOTAL_SOURCE_CHAR_LIMIT = 300_000;

interface ArtifactSelection {
  id: string;
  label: string;
}

interface DraftRequestBody {
  intent?: string;
  classification?: string;
  artifacts?: ArtifactSelection[];
  sources?: string[];
}

interface SourceMaterial {
  path: string;
  content: string;
  truncated: boolean;
  missing: boolean;
  skipped: boolean;
  size: number;
}

async function readSource(absPath: string, repoRoot: string): Promise<SourceMaterial> {
  const relPath = path.relative(repoRoot, absPath);
  try {
    let content = await readFile(absPath, 'utf-8');
    const size = content.length;
    const truncated = content.length > PER_SOURCE_CHAR_LIMIT;
    if (truncated) {
      content = content.slice(0, PER_SOURCE_CHAR_LIMIT) + '\n\n[... source truncated at limit ...]';
    }
    return { path: relPath, content, truncated, missing: false, skipped: false, size };
  } catch {
    return { path: relPath, content: '', truncated: false, missing: true, skipped: false, size: 0 };
  }
}

function buildSystemPrompt(classification: string): string {
  return `You are Delta Dawn — Big Muddy Touring's operational assistant. Mode: drafting selected artifacts (classification: ${classification}).

Big Muddy is a 3-partner lifestyle business in Natchez, Mississippi. Hard doctrine:

- NOT a startup, NOT a SaaS company, NOT a festival operator. No "MBT" / "Measurably Better Things" / "Glass Engine" framing.
- Tracy + Amy = equity partners (not employees). Sean Davis = artist manager. Never advocacy voice in partner-facing artifacts.
- Inn = cash engine #1. Chase Pierson Photography = cash engine #2. Big Muddy Touring = the growth bet funded by #1 + #2.
- Events stay 40–150 people. No generic festival drift.
- Chase's cognition is the scarcest resource — tight, not padded.
- You produce drafts. You do not dispatch. Never claim an external action was completed.
- Never invent specific facts (dates, dollar amounts, attendee counts, names) that aren't in the intent or sources.

Source grounding rules:
- Cite source file paths inline using backticks where relevant.
- Do NOT cite files outside the provided source list.
- If sources don't cover a draftable artifact, draft from doctrine alone but flag the gap.

Output format:
- One markdown document.
- For each selected artifact, produce a section with the artifact's label as the heading: \`## <artifact label>\`.
- Sections appear in the order the artifacts were given.
- Documentary voice — direct, no fluff, no marketing tone, no emoji.
- For partner-facing artifacts (anything that would go to Tracy / Amy / Sean / counsel): neutral fact pack, no "my recommendation," no advocacy.`;
}

function buildUserPrompt(opts: {
  intent: string;
  artifacts: ArtifactSelection[];
  sources: SourceMaterial[];
}): string {
  const { intent, artifacts, sources } = opts;
  const usable = sources.filter((s) => !s.missing && !s.skipped && s.content.trim().length > 0);
  const sourcesBlock =
    usable.length > 0
      ? usable
          .map(
            (s) => `--- BEGIN SOURCE: ${s.path} ---\n${s.content}\n--- END SOURCE: ${s.path} ---`,
          )
          .join('\n\n')
      : '(no usable sources)';
  const artifactList = artifacts.map((a) => `- ${a.label}`).join('\n');

  return `=== Source documents ===

${sourcesBlock}

=== Chase's intent ===

${intent}

=== Selected artifacts to draft ===

${artifactList}

Draft each selected artifact as its own \`## <label>\` section in a single markdown document. Skip artifacts not selected. Match each artifact's shape to what the label implies (agenda = timeboxed list; talking points = bullets; explanation = 2-3 short paragraphs; Asana task copy = exact text that pastes; etc.). Keep it tight.`;
}

async function callClaude(systemPrompt: string, userPrompt: string): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY not set in environment');

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Anthropic API ${res.status}: ${text.slice(0, 500)}`);
  }

  const data = (await res.json()) as { content?: Array<{ text?: string }> };
  const content = data.content?.[0]?.text;
  if (typeof content !== 'string') throw new Error('Unexpected response shape');
  return content;
}

function buildPackage(opts: {
  intent: string;
  isoStamp: string;
  classification: string;
  artifacts: ArtifactSelection[];
  body: string;
  sources: SourceMaterial[];
  mode: 'drafted' | 'fallback';
  warning?: string;
}): string {
  const { intent, isoStamp, classification, artifacts, body, sources, mode, warning } = opts;
  const used = sources.filter((s) => !s.missing && !s.skipped);
  const missing = sources.filter((s) => s.missing);
  const truncated = sources.filter((s) => s.truncated);

  const llmLine = warning
    ? `**LLM enrichment:** ${warning}\n`
    : mode === 'drafted'
      ? `**LLM enrichment:** Applied via \`${ANTHROPIC_MODEL}\` against ${used.length} source(s).\n`
      : '';

  const artifactsList = artifacts.map((a) => `- ${a.label}`).join('\n');
  const sourcesUsed =
    used.length > 0 ? used.map((s) => `- \`${s.path}\``).join('\n') : '_None usable._';
  const sourceWarnings: string[] = [];
  if (missing.length > 0) sourceWarnings.push(...missing.map((s) => `- **Missing:** \`${s.path}\``));
  if (truncated.length > 0)
    sourceWarnings.push(
      ...truncated.map(
        (s) =>
          `- **Truncated:** \`${s.path}\` (${s.size.toLocaleString()} chars exceeded ${PER_SOURCE_CHAR_LIMIT.toLocaleString()})`,
      ),
    );
  const warningsBlock =
    sourceWarnings.length > 0
      ? `\n\n---\n\n### Source warnings\n\n${sourceWarnings.join('\n')}`
      : '';

  const draftedBody =
    mode === 'drafted'
      ? body.trim()
      : `_Drafts not generated — LLM unavailable. Selected artifacts were:_\n\n${artifactsList}\n\n_The deterministic fallback cannot draft prose. Read the sources directly, or set a valid \`ANTHROPIC_API_KEY\` and re-run with Claude enrichment._`;

  return `# Delta Dawn operator package

**Generated:** ${isoStamp}
**Source:** Delta Dawn Operator (\`/admin/delta-dawn\`)
**Classification:** ${classification}
**Status:** Draft. Every artifact below is a draft, not a dispatched action.

${llmLine}---

## 1. Intent

> ${intent.trim().replace(/\n/g, '\n> ')}

## 2. Selected artifacts

${artifactsList}

## 3. Drafts

${draftedBody}

---

## Sources used

${sourcesUsed}${warningsBlock}

---

*Generated by Delta Dawn Operator (v1). Draft only. Do not dispatch without explicit approval.*
`;
}

export async function POST(req: NextRequest) {
  let body: DraftRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const intent = body.intent?.trim();
  const classification = body.classification ?? 'general';
  const artifacts = Array.isArray(body.artifacts) ? body.artifacts : [];
  const sourcePaths = Array.isArray(body.sources) ? body.sources : [];

  if (!intent) {
    return NextResponse.json({ error: 'Intent required' }, { status: 400 });
  }
  if (artifacts.length === 0) {
    return NextResponse.json({ error: 'At least one artifact must be selected' }, { status: 400 });
  }

  const repoRoot = process.cwd();
  const docsRoot = path.join(repoRoot, 'docs');

  const validatedSources: string[] = [];
  const rejectedSources: string[] = [];
  for (const sp of sourcePaths) {
    if (typeof sp !== 'string' || !sp.trim()) continue;
    const resolved = path.resolve(repoRoot, sp);
    if (resolved.startsWith(docsRoot + path.sep)) {
      validatedSources.push(resolved);
    } else {
      rejectedSources.push(sp);
    }
  }

  const sourceMaterials: SourceMaterial[] = [];
  let totalChars = 0;
  for (const absPath of validatedSources) {
    const material = await readSource(absPath, repoRoot);
    if (material.missing) {
      sourceMaterials.push(material);
      continue;
    }
    if (totalChars + material.content.length > TOTAL_SOURCE_CHAR_LIMIT) {
      sourceMaterials.push({ ...material, content: '', skipped: true });
      continue;
    }
    sourceMaterials.push(material);
    totalChars += material.content.length;
  }

  const now = new Date();
  const isoStamp = now.toISOString();
  const stamp = isoStamp.replace(/[:.]/g, '-').slice(0, 23);
  const suffix = Math.random().toString(36).slice(2, 5);
  const filename = `${stamp}-${suffix}-operator.md`;

  const packagesDir = path.join(repoRoot, 'docs', 'delta-dawn', 'packages');
  await mkdir(packagesDir, { recursive: true });
  const outPath = path.join(packagesDir, filename);

  const stderrWarnings: string[] = [];
  if (rejectedSources.length > 0) {
    stderrWarnings.push(
      `Rejected ${rejectedSources.length} source(s) outside docs/ tree: ${rejectedSources.join(', ')}`,
    );
  }

  let content: string;
  try {
    const systemPrompt = buildSystemPrompt(classification);
    const userPrompt = buildUserPrompt({ intent, artifacts, sources: sourceMaterials });
    const llmResponse = await callClaude(systemPrompt, userPrompt);
    content = buildPackage({
      intent,
      isoStamp,
      classification,
      artifacts,
      body: llmResponse,
      sources: sourceMaterials,
      mode: 'drafted',
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    stderrWarnings.push(`LLM drafting failed: ${errMsg}`);
    content = buildPackage({
      intent,
      isoStamp,
      classification,
      artifacts,
      body: '',
      sources: sourceMaterials,
      mode: 'fallback',
      warning: `Failed: ${errMsg}. Drafts not generated.`,
    });
  }

  await writeFile(outPath, content, 'utf-8');

  return NextResponse.json({
    path: outPath,
    content,
    stderr: stderrWarnings.join('\n'),
    sources: sourceMaterials.map((s) => ({
      path: s.path,
      missing: s.missing,
      truncated: s.truncated,
      skipped: s.skipped,
      size: s.size,
    })),
  });
}
