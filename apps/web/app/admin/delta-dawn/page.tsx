'use client';

// apps/web/app/admin/delta-dawn/page.tsx
//
// Delta Dawn Operator — intent → proposed workplan → approved drafts.
//
// Three states:
//   1. input    — single textarea: "What are we trying to move forward?"
//   2. proposal — classification + draftable artifact menu (checkboxes)
//   3. drafts   — generated markdown package, copy / open / start over
//
// Disposable local surface. The CLI script + shell aliases survive any
// infrastructure decision.

import { useState } from 'react';

type Stage = 'input' | 'proposal' | 'drafts';

interface ArtifactSpec {
  id: string;
  label: string;
  description: string;
  defaultSelected: boolean;
}

interface ProposeResponse {
  classification: string;
  classificationLabel: string;
  detectedAgenda: string[];
  artifacts: ArtifactSpec[];
  defaultSources: string[];
  notice?: string;
}

interface DraftResponse {
  path: string;
  content: string;
  stderr: string;
  sources: Array<{
    path: string;
    missing: boolean;
    truncated: boolean;
    skipped: boolean;
    size: number;
  }>;
}

export default function DeltaDawnOperatorPage() {
  const [stage, setStage] = useState<Stage>('input');
  const [intent, setIntent] = useState('');
  const [proposing, setProposing] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [proposal, setProposal] = useState<ProposeResponse | null>(null);
  const [selectedArtifactIds, setSelectedArtifactIds] = useState<Set<string>>(new Set());
  const [drafts, setDrafts] = useState<DraftResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copyHint, setCopyHint] = useState<string | null>(null);
  const [openHint, setOpenHint] = useState<string | null>(null);

  function reset() {
    setStage('input');
    setIntent('');
    setProposal(null);
    setSelectedArtifactIds(new Set());
    setDrafts(null);
    setError(null);
    setCopyHint(null);
    setOpenHint(null);
  }

  async function handlePropose() {
    const trimmed = intent.trim();
    if (!trimmed) {
      setError('Intent required.');
      return;
    }
    setProposing(true);
    setError(null);
    try {
      const res = await fetch('/api/delta-dawn/propose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? `Propose failed (${res.status})`);
        return;
      }
      const p = data as ProposeResponse;
      setProposal(p);
      // Initialize selection from each artifact's defaultSelected flag
      setSelectedArtifactIds(
        new Set(p.artifacts.filter((a) => a.defaultSelected).map((a) => a.id)),
      );
      setStage('proposal');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setProposing(false);
    }
  }

  function toggleArtifact(id: string) {
    setSelectedArtifactIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  function selectAllArtifacts() {
    if (!proposal) return;
    setSelectedArtifactIds(new Set(proposal.artifacts.map((a) => a.id)));
  }
  function selectNoneArtifacts() {
    setSelectedArtifactIds(new Set());
  }

  async function handleDraft() {
    if (!proposal) return;
    const selected = proposal.artifacts.filter((a) => selectedArtifactIds.has(a.id));
    if (selected.length === 0) {
      setError('Select at least one artifact to draft.');
      return;
    }
    setDrafting(true);
    setError(null);
    setCopyHint(null);
    setOpenHint(null);
    try {
      const res = await fetch('/api/delta-dawn/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: intent.trim(),
          classification: proposal.classification,
          artifacts: selected.map((a) => ({ id: a.id, label: a.label })),
          sources: proposal.defaultSources,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error ?? `Draft failed (${res.status})`);
        return;
      }
      setDrafts(data as DraftResponse);
      setStage('drafts');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error');
    } finally {
      setDrafting(false);
    }
  }

  async function handleCopy() {
    if (!drafts) return;
    try {
      await navigator.clipboard.writeText(drafts.content);
      setCopyHint('Copied.');
      setTimeout(() => setCopyHint(null), 1800);
    } catch {
      setCopyHint('Copy unavailable. Select manually.');
    }
  }

  async function handleOpen() {
    if (!drafts) return;
    setOpenHint(null);
    try {
      const res = await fetch('/api/delta-dawn/open', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: drafts.path }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setOpenHint(`Open failed: ${data?.error ?? res.status}`);
        return;
      }
      setOpenHint('Opened.');
      setTimeout(() => setOpenHint(null), 1800);
    } catch (err) {
      setOpenHint(err instanceof Error ? err.message : 'Open failed.');
    }
  }

  return (
    <div>
      <header className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Delta Dawn</h1>
          <p className="admin-page-sub">
            Intent → workplan → approved drafts. Output writes to{' '}
            <code>docs/delta-dawn/packages/</code>. Nothing sends or publishes.
          </p>
        </div>
      </header>

      {/* ── STAGE 1: input ──────────────────────────── */}
      {stage === 'input' && (
        <div className="admin-card">
          <label className="admin-label admin-label--required" htmlFor="dd-intent">
            What are we trying to move forward?
          </label>
          <textarea
            id="dd-intent"
            className="admin-textarea"
            placeholder='Type messy. e.g. "Prep for the Tracy call: LLC name, Studio C clarification, stabilization-capital envelope."'
            value={intent}
            onChange={(e) => setIntent(e.target.value)}
            rows={6}
            disabled={proposing}
            autoFocus
          />
          <div className="admin-form-actions" style={{ marginTop: '1rem' }}>
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={handlePropose}
              disabled={proposing || !intent.trim()}
            >
              {proposing ? 'Proposing…' : 'Propose workplan'}
            </button>
          </div>
        </div>
      )}

      {/* ── STAGE 2: proposal ───────────────────────── */}
      {stage === 'proposal' && proposal && (
        <div className="admin-card">
          <div className="dd-meta">
            <div className="dd-meta-row">
              <span className="dd-meta-label">Intent</span>
              <blockquote className="dd-intent-echo">{intent.trim()}</blockquote>
            </div>
            <div className="dd-meta-row">
              <span className="dd-meta-label">This looks like</span>
              <strong>{proposal.classificationLabel}</strong>
            </div>
            {proposal.detectedAgenda.length > 0 && (
              <div className="dd-meta-row">
                <span className="dd-meta-label">Detected agenda items</span>
                <ul className="dd-agenda">
                  {proposal.detectedAgenda.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {proposal.notice && (
            <div className="dd-notice">{proposal.notice}</div>
          )}

          <h2 className="dd-section-title" style={{ marginTop: '1.5rem' }}>
            I can prepare
          </h2>
          <div className="dd-artifact-actions">
            <button type="button" className="dd-mini-btn" onClick={selectAllArtifacts} disabled={drafting}>
              All
            </button>
            <button type="button" className="dd-mini-btn" onClick={selectNoneArtifacts} disabled={drafting}>
              None
            </button>
            <span className="dd-artifact-count">
              {selectedArtifactIds.size} of {proposal.artifacts.length} selected
            </span>
          </div>
          <ul className="dd-artifact-list">
            {proposal.artifacts.map((a) => (
              <li key={a.id} className="dd-artifact-item">
                <label>
                  <input
                    type="checkbox"
                    checked={selectedArtifactIds.has(a.id)}
                    onChange={() => toggleArtifact(a.id)}
                    disabled={drafting}
                  />
                  <span>
                    <strong>{a.label}</strong>
                    <span className="dd-artifact-desc">{a.description}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <div className="dd-sources-preview">
            <details>
              <summary>
                Default sources ({proposal.defaultSources.length}) — used for grounding
              </summary>
              <ul>
                {proposal.defaultSources.map((s) => (
                  <li key={s}>
                    <code>{s}</code>
                  </li>
                ))}
              </ul>
            </details>
          </div>

          <div className="admin-form-actions" style={{ marginTop: '1.5rem' }}>
            <button type="button" className="admin-btn admin-btn--ghost" onClick={reset} disabled={drafting}>
              Start over
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--primary"
              onClick={handleDraft}
              disabled={drafting || selectedArtifactIds.size === 0}
            >
              {drafting
                ? 'Drafting…'
                : `Generate ${selectedArtifactIds.size} draft${selectedArtifactIds.size === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      )}

      {error && <div className="admin-error-banner" style={{ marginTop: '1rem' }}>{error}</div>}

      {/* ── STAGE 3: drafts ─────────────────────────── */}
      {stage === 'drafts' && drafts && (
        <div className="admin-card">
          <div className="dd-output-header">
            <code className="dd-output-path">{drafts.path}</code>
            <div className="dd-output-actions">
              <button type="button" className="admin-btn admin-btn--ghost" onClick={handleCopy}>
                {copyHint ?? 'Copy markdown'}
              </button>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={handleOpen}>
                {openHint ?? 'Open file'}
              </button>
              <button type="button" className="admin-btn admin-btn--ghost" onClick={reset}>
                Start over
              </button>
            </div>
          </div>

          {drafts.stderr && drafts.stderr.trim() && (
            <div className="dd-stderr-panel">
              <strong>stderr / warnings:</strong>
              {'\n'}
              {drafts.stderr.trim()}
            </div>
          )}

          {drafts.sources && drafts.sources.length > 0 && (
            <details className="dd-source-report-details">
              <summary>Sources used ({drafts.sources.filter((s) => !s.missing && !s.skipped).length} usable)</summary>
              <ul>
                {drafts.sources.map((s) => (
                  <li key={s.path}>
                    <code>{s.path}</code>
                    {s.missing && <span className="dd-flag dd-flag-error"> missing</span>}
                    {s.truncated && <span className="dd-flag dd-flag-warn"> truncated</span>}
                    {s.skipped && <span className="dd-flag dd-flag-warn"> skipped</span>}
                  </li>
                ))}
              </ul>
            </details>
          )}

          <pre className="dd-package-content">{drafts.content}</pre>
        </div>
      )}

      <style>{`
        .dd-notice {
          background: rgba(255, 180, 0, 0.08);
          border: 1px solid var(--warning, #d97706);
          border-radius: 4px;
          padding: 0.75rem 1rem;
          margin: 1rem 0;
          font-size: 0.9rem;
          color: var(--text);
          line-height: 1.5;
        }
        .dd-meta { display: flex; flex-direction: column; gap: 0.75rem; }
        .dd-meta-row { display: flex; flex-direction: column; gap: 0.25rem; }
        .dd-meta-label {
          font-size: var(--text-xs, 0.75rem);
          font-weight: 700;
          letter-spacing: var(--tracking-widest, 0.1em);
          text-transform: uppercase;
          color: var(--text-disabled);
        }
        .dd-intent-echo {
          margin: 0;
          padding: 0.5rem 0.75rem;
          border-left: 3px solid var(--accent, #b48c64);
          background: var(--surface, transparent);
          font-size: var(--text-sm, 0.9rem);
          color: var(--text);
          white-space: pre-wrap;
          word-break: break-word;
        }
        .dd-agenda {
          margin: 0; padding-left: 1.25rem;
          font-size: var(--text-sm, 0.9rem); color: var(--text);
        }
        .dd-section-title {
          font-size: var(--text-sm, 0.9rem);
          font-weight: 700;
          letter-spacing: var(--tracking-widest, 0.1em);
          text-transform: uppercase;
          color: var(--text-disabled);
          margin: 0 0 0.75rem;
        }
        .dd-artifact-actions {
          display: flex; align-items: center; gap: 0.5rem;
          margin-bottom: 0.5rem;
        }
        .dd-artifact-count {
          font-size: var(--text-xs, 0.75rem);
          color: var(--text-disabled);
          margin-left: 0.25rem;
        }
        .dd-mini-btn {
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-muted);
          padding: 2px 8px;
          font-size: var(--text-xs, 0.75rem);
          font-family: var(--font-body);
          border-radius: var(--radius-sm);
          cursor: pointer;
          min-height: 0;
        }
        .dd-mini-btn:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
        .dd-mini-btn:disabled { opacity: 0.4; cursor: not-allowed; }
        .dd-artifact-list {
          list-style: none; padding: 0; margin: 0 0 1rem;
          display: flex; flex-direction: column; gap: 0.25rem;
        }
        .dd-artifact-item {
          padding: 0.5rem;
          border: 1px solid var(--border-subtle, var(--border));
          border-radius: var(--radius-sm);
        }
        .dd-artifact-item label {
          display: flex;
          align-items: flex-start;
          gap: 0.5rem;
          cursor: pointer;
          font-size: var(--text-sm, 0.9rem);
        }
        .dd-artifact-item input[type="checkbox"] {
          margin-top: 4px; flex-shrink: 0;
        }
        .dd-artifact-item > label > span {
          display: flex; flex-direction: column; gap: 0.15rem;
        }
        .dd-artifact-desc {
          font-size: var(--text-xs, 0.75rem);
          color: var(--text-muted);
          line-height: 1.4;
        }
        .dd-sources-preview {
          font-size: var(--text-xs, 0.75rem);
          color: var(--text-muted);
          margin-top: 0.5rem;
        }
        .dd-sources-preview ul {
          margin: 0.5rem 0 0; padding-left: 1.25rem; list-style: none;
        }
        .dd-sources-preview li { padding: 2px 0; }
        .dd-sources-preview code { font-size: 0.75rem; }
        .dd-output-header {
          display: flex; align-items: center; justify-content: space-between;
          gap: 1rem; margin-bottom: 0.75rem; flex-wrap: wrap;
        }
        .dd-output-path {
          font-size: 0.78rem; color: var(--text-muted); word-break: break-all;
        }
        .dd-output-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
        .dd-stderr-panel {
          background: rgba(255, 180, 0, 0.08);
          border: 1px solid var(--warning, #d97706);
          border-radius: 4px;
          padding: 0.5rem 0.75rem;
          margin-bottom: 0.75rem;
          font-size: 0.82rem;
          font-family: monospace;
          white-space: pre-wrap;
          color: var(--text);
        }
        .dd-source-report-details {
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 0.5rem 0.75rem;
          margin-bottom: 0.75rem;
          font-size: 0.82rem;
        }
        .dd-source-report-details ul {
          list-style: none; margin: 0.5rem 0 0; padding: 0;
        }
        .dd-source-report-details li { padding: 2px 0; line-height: 1.4; }
        .dd-source-report-details code { font-size: 0.78rem; }
        .dd-flag {
          font-size: 0.7rem;
          font-weight: 600;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          padding: 1px 6px;
          border-radius: 3px;
          margin-left: 4px;
        }
        .dd-flag-error { background: rgba(239, 68, 68, 0.12); color: var(--error, #ef4444); }
        .dd-flag-warn { background: rgba(255, 180, 0, 0.12); color: var(--warning, #d97706); }
        .dd-package-content {
          white-space: pre-wrap;
          word-break: break-word;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 4px;
          padding: 1rem;
          font-size: 0.85rem;
          line-height: 1.5;
          max-height: 60vh;
          overflow: auto;
          font-family: var(--font-mono, ui-monospace, SFMono-Regular, monospace);
          margin: 0;
        }
      `}</style>
    </div>
  );
}
