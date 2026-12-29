// Puts the findings into the report page and saves it. This is the only file TATTLE writes.
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import type { Scan } from './types.ts';

export const fill = (page: string, data: Scan): string =>
  page.replace('/*DATA*/null', () => JSON.stringify(data).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029'));

export function save(page: string, data: Scan, to?: string): string {
  const html = fill(page, data);
  if (to) { const p = resolve(to); writeFileSync(p, html); return p; }
  const here = resolve('tattle-report.html');
  try { writeFileSync(here, html); return here; }
  catch { const p = join(tmpdir(), 'tattle-report.html'); writeFileSync(p, html); return p; } // this folder is read-only
}

export function open(file: string): void {
  const exe = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'rundll32.exe');
  spawn(exe, ['url.dll,FileProtocolHandler', file], { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
}
