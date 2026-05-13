// apps/web/app/api/delta-dawn/open/route.ts
//
// Local-only: reveal a generated Delta Dawn package in the OS default handler.
// Disposable convenience endpoint. Path-scoped to docs/delta-dawn/packages/ so
// it cannot be coerced into opening arbitrary files on the host.
//
// macOS `open <path>` opens the file in whatever app is registered for .md
// (Obsidian, VS Code, TextEdit, etc.).

import { NextRequest, NextResponse } from 'next/server';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const execFileP = promisify(execFile);

export async function POST(req: NextRequest) {
  let body: { path?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const target = body.path;
  if (!target) {
    return NextResponse.json({ error: 'path required' }, { status: 400 });
  }

  const repoRoot = process.cwd();
  const expectedPrefix = path.join(repoRoot, 'docs', 'delta-dawn', 'packages');
  const resolved = path.resolve(target);

  if (!resolved.startsWith(expectedPrefix + path.sep)) {
    return NextResponse.json(
      { error: 'Path outside Delta Dawn packages directory' },
      { status: 400 },
    );
  }

  try {
    await execFileP('open', [resolved]);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const errMessage = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: errMessage }, { status: 500 });
  }
}
