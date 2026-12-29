// The same answer as plain text, for pipes, logs and small windows.
import { VERBS, headline, type Scan } from './types.ts';

export function plain(s: Scan): string {
  const out = [headline(s), ''];
  for (const a of s.apps) {
    out.push(`${String(a.score).padStart(3)}  ${a.name} (${a.by})`);
    for (const f of a.findings) out.push(`       ${VERBS[f.verb] ?? f.verb}: ${f.what}  +${f.pts}`);
  }
  if (s.checked.length) out.push('', `Not found: ${s.checked.join(', ')}`);
  return out.join('\n') + '\n';
}
