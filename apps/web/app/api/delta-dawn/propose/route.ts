// apps/web/app/api/delta-dawn/propose/route.ts
//
// Delta Dawn Operator — propose step. Deterministic, no LLM, instant.
// Classifies intent → returns artifact menu + default sources.
//
// v1.1 changes (2026-05-13):
//   - Added show-prep classification (distinct from event-announce)
//   - Added editorial classification (article / social / newsletter / etc.)
//   - Each artifact carries defaultSelected to drive initial UI selection
//   - General is honest: one "Clarify request" artifact + a notice
//   - De-jargoned descriptions — partner-readable, not repo-shaped

import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export type Classification = 'partner-prep' | 'show-prep' | 'editorial' | 'event' | 'general';

interface ProposeRequestBody {
  intent?: string;
}

interface ArtifactSpec {
  id: string;
  label: string;
  description: string;
  defaultSelected: boolean;
}

interface ProposeResponse {
  classification: Classification;
  classificationLabel: string;
  detectedAgenda: string[];
  artifacts: ArtifactSpec[];
  defaultSources: string[];
  notice?: string;
}

// ── Classifier ───────────────────────────────────────────────────────
// Priority order matters: show-prep → editorial → event → partner-prep → general.
// More specific deliverable-shape wins over broader category.

function classify(intent: string): Classification {
  const text = intent.toLowerCase();

  // show-prep: preparing/running an existing show (NOT announcing)
  const showPrepPattern =
    /\b(load[- ]in|sound[- ]?check|run of show|day[- ]of|settlement|runsheet)\b|\b(get ready|prep|prepare|preparing|preparation)\b[\s\S]{0,40}\bshow\b|\bshow\s+(checklist|prep|preparation)\b/i;
  if (showPrepPattern.test(text)) return 'show-prep';

  // editorial: article / magazine / newsletter / blog / feature / profile / social package
  const editorialPattern =
    /\b(article|magazine|newsletter|blog|feature|profile)\b|\bsocial[\s-]+(package|rollout|posts?)\b/i;
  if (editorialPattern.test(text)) return 'editorial';

  // event announcement: announce a show / event / gig
  const eventPattern =
    /\b(announce|announcement|show|event|gig|concert|booking|trial show|performance|headline|opener|guest)\b/;
  if (eventPattern.test(text)) return 'event';

  // partner-prep: Tracy / Amy / LLC / sponsor / follow-up / call / etc.
  const partnerPrepPattern =
    /\b(tracy|amy|partner|call|agenda|clarification|llc|legal entity|stabilization|envelope|budget|approval|prep|sponsor|follow[- ]?up)\b/i;
  if (partnerPrepPattern.test(text)) return 'partner-prep';

  return 'general';
}

function detectAgenda(intent: string): string[] {
  const colonMatch = intent.match(/:\s*(.+?)(?:[.!?]|$)/);
  if (!colonMatch) return [];
  const segment = colonMatch[1];
  return segment
    .split(/[,;]|\s+and\s+|\s+&\s+/i)
    .map((p) => p.trim())
    .map((p) => p.replace(/^(?:a|an|the)\s+/i, ''))
    .map((p) => p.replace(/[.!?]+$/, ''))
    .filter((p) => p.length >= 3);
}

// ── Sources by classification ────────────────────────────────────────
const SOURCES_BY_CLASSIFICATION: Record<Classification, string[]> = {
  'partner-prep': [
    'docs/doctrine/OPERATING_DOCTRINE.md',
    'docs/doctrine/DECISIONS.md',
    'docs/doctrine/AUTONOMY_RULES.md',
    'docs/doctrine/ENERGY_RULES.md',
    'docs/partners/tracy-call-agenda-2026-05-12.md',
    'docs/pivot-prd-2026-05-12.md',
  ],
  'show-prep': [
    'docs/doctrine/OPERATING_DOCTRINE.md',
    'docs/doctrine/SYSTEM_HIERARCHY.md',
    'docs/destination-events-decision-frame-2026-05-12.md',
    'docs/delta-dawn/DELTA_DAWN_VISION.md',
  ],
  editorial: [
    'docs/doctrine/OPERATING_DOCTRINE.md',
    'docs/doctrine/DECISIONS.md',
    'docs/doctrine/SYSTEM_HIERARCHY.md',
    'docs/delta-dawn/DELTA_DAWN_VISION.md',
  ],
  event: [
    'docs/doctrine/OPERATING_DOCTRINE.md',
    'docs/doctrine/DECISIONS.md',
    'docs/doctrine/AUTONOMY_RULES.md',
    'docs/destination-events-decision-frame-2026-05-12.md',
    'docs/delta-dawn/DELTA_DAWN_VISION.md',
  ],
  general: [
    'docs/doctrine/OPERATING_DOCTRINE.md',
    'docs/doctrine/DECISIONS.md',
  ],
};

const CLASSIFICATION_LABELS: Record<Classification, string> = {
  'partner-prep': 'Partner prep',
  'show-prep': 'Show prep',
  editorial: 'Editorial / content package',
  event: 'Event announcement',
  general: 'Unclassified',
};

// ── Artifact catalog (de-jargoned descriptions, defaultSelected flags) ───
function buildArtifactMenu(classification: Classification, agenda: string[]): ArtifactSpec[] {
  switch (classification) {
    case 'partner-prep': {
      const fixed: ArtifactSpec[] = [
        {
          id: 'agenda',
          label: '30-minute agenda',
          description: 'Timed sequence — what to cover in order and roughly how long each topic gets',
          defaultSelected: true,
        },
      ];
      const perItem: ArtifactSpec[] = agenda.map((item, i) => ({
        id: `talking-points-${i}`,
        label: `Talking points: ${item}`,
        description:
          'Decision needed, context to bring, questions to ask, what not to over-explain, likely follow-up',
        defaultSelected: true,
      }));
      const closing: ArtifactSpec[] = [
        {
          id: 'sensitivity',
          label: 'Partner sensitivity notes',
          description: 'How to frame the conversation — tone reminders and what not to say',
          defaultSelected: false,
        },
        {
          id: 'follow-up',
          label: 'Follow-up message draft',
          description: 'Short message to send after the call — facts only, no spin',
          defaultSelected: false,
        },
        {
          id: 'asana',
          label: 'Task tracker copy (Asana)',
          description: 'Task text to paste into your task tracker — not filed automatically',
          defaultSelected: false,
        },
        {
          id: 'post-call',
          label: 'Post-call follow-ups',
          description: 'Notes and follow-up tasks to capture after the call',
          defaultSelected: false,
        },
      ];
      return [...fixed, ...perItem, ...closing];
    }

    case 'show-prep':
      return [
        {
          id: 'run-of-show',
          label: 'Run of show',
          description:
            'Minute-by-minute timeline from doors open through post-show wrap',
          defaultSelected: true,
        },
        {
          id: 'load-in',
          label: 'Load-in / soundcheck checklist',
          description: 'Load-in time, soundcheck order, crew positions',
          defaultSelected: true,
        },
        {
          id: 'room-bar-prep',
          label: 'Bar / room prep checklist',
          description: 'Bar setup, room setup, signage, staffing',
          defaultSelected: true,
        },
        {
          id: 'artist-arrival',
          label: 'Artist arrival note',
          description: 'When artists arrive, where to park, who greets them',
          defaultSelected: false,
        },
        {
          id: 'guest-announcement',
          label: 'Guest-facing announcement',
          description: 'Short message to invited guests or walk-up audience',
          defaultSelected: false,
        },
        {
          id: 'settlement',
          label: 'Settlement / post-show follow-up',
          description: 'Post-show settlement notes plus thank-you / artist follow-up',
          defaultSelected: false,
        },
      ];

    case 'editorial':
      return [
        {
          id: 'article-draft',
          label: 'Article draft',
          description: 'Draft of the article itself',
          defaultSelected: true,
        },
        {
          id: 'social-rollout',
          label: 'Social rollout',
          description: 'Posts for each social channel — Instagram, Facebook, etc.',
          defaultSelected: true,
        },
        {
          id: 'photo-brief',
          label: 'Photo brief',
          description: 'What photos are needed and when',
          defaultSelected: true,
        },
        {
          id: 'email-blurb',
          label: 'Email / newsletter blurb',
          description: 'Short email or newsletter section',
          defaultSelected: false,
        },
        {
          id: 'magazine-pitch',
          label: 'Magazine pitch / angle',
          description: 'Pitch line plus the angle for the magazine',
          defaultSelected: false,
        },
        {
          id: 'publishing-checklist',
          label: 'Publishing checklist',
          description: 'Where it ships, in what order, on what cadence',
          defaultSelected: false,
        },
      ];

    case 'event':
      return [
        {
          id: 'event-page',
          label: 'Event page draft',
          description: 'Headline, copy, date/venue/ticket placeholders',
          defaultSelected: true,
        },
        {
          id: 'magazine-blurb',
          label: 'Magazine blurb',
          description: 'Short magazine write-up, 300–500 words',
          defaultSelected: true,
        },
        {
          id: 'social-rollout',
          label: 'Social rollout (Instagram + Facebook)',
          description: 'One headline post plus a few supporting posts per channel',
          defaultSelected: true,
        },
        {
          id: 'email-newsletter',
          label: 'Email / newsletter draft',
          description: 'Plain text draft ready to drop into your email tool',
          defaultSelected: false,
        },
        {
          id: 'photo-brief',
          label: 'Photography brief',
          description: 'Specific shots, deadlines, deliverables',
          defaultSelected: false,
        },
        {
          id: 'partner-summary',
          label: 'Partner summary (Tracy + Amy)',
          description: 'Plain-language summary for partners — facts only, no spin',
          defaultSelected: false,
        },
        {
          id: 'asana-checklist',
          label: 'Task tracker checklist (Asana)',
          description: 'Task list text for your task tracker — one parent plus subtasks',
          defaultSelected: false,
        },
      ];

    case 'general':
      return [
        {
          id: 'clarify-request',
          label: 'Clarify request',
          description:
            'A short list of clarifying questions so Delta Dawn can classify the work next time',
          defaultSelected: true,
        },
      ];
  }
}

export async function POST(req: NextRequest) {
  let body: ProposeRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const intent = body.intent?.trim();
  if (!intent) {
    return NextResponse.json({ error: 'Intent required' }, { status: 400 });
  }

  const classification = classify(intent);
  const detectedAgenda = classification === 'partner-prep' ? detectAgenda(intent) : [];
  const artifacts = buildArtifactMenu(classification, detectedAgenda);
  const defaultSources = SOURCES_BY_CLASSIFICATION[classification];

  const notice =
    classification === 'general'
      ? 'Delta Dawn could not confidently classify this. Try adding words like: call, show, article, social, sponsor, guest, artist, follow-up.'
      : undefined;

  const response: ProposeResponse = {
    classification,
    classificationLabel: CLASSIFICATION_LABELS[classification],
    detectedAgenda,
    artifacts,
    defaultSources,
    ...(notice ? { notice } : {}),
  };

  return NextResponse.json(response);
}
