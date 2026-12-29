// Runs tattle.ps1 and reads its answer. The script does all the looking, this file does none.
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import type { App, Finding, Scan } from './types.ts';

const WRAP = '[Console]::OutputEncoding = New-Object Text.UTF8Encoding $false; & ([scriptblock]::Create([Console]::In.ReadToEnd())) -Json';

/** The script goes in through stdin, so nothing has to be written to disk to run it. */
export function scan(script: string, onStep: (what: string) => void = () => {}): Promise<Scan> {
  const exe = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');
  return new Promise((resolve, reject) => {
    const p = spawn(exe, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', WRAP], { windowsHide: true });
    let out = '', err = '', rest = '';
    p.stdout.setEncoding('utf8').on('data', (d: string) => { out += d; });
    p.stderr.setEncoding('utf8').on('data', (d: string) => {
      err += d; rest += d;
      const lines = rest.split(/\r?\n/); rest = lines.pop() ?? '';
      for (const l of lines) if (l.startsWith('looking at ')) onStep(clean(l.slice(11)));
    });
    p.on('error', e => reject(new Error(`PowerShell did not start: ${e.message}`)));
    p.on('close', code => {
      try { resolve(parse(out)); }
      catch { reject(new Error(`The scan gave no answer (exit code ${code}).\n${clean(err).slice(-600)}`)); }
    });
    p.stdin.on('error', () => {}); // PowerShell closed early: "close" above reports it
    p.stdin.end(script);
  });
}

/** App and extension names come from other people's files. Drop anything that could steer a terminal. */
export const clean = (v: unknown): string => String(v ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/g, ' ').trim();

// PowerShell turns a list of one into the thing itself, and an empty list into null.
const list = (v: unknown): any[] => v == null ? [] : Array.isArray(v) ? v : [v];
const num = (v: unknown): number => Number.isFinite(Number(v)) ? Number(v) : 0;

export function parse(json: string): Scan {
  const d = JSON.parse(json);
  if (!d || typeof d.made !== 'string') throw new Error('Not a scan.');
  const finding = (f: any): Finding => ({ verb: f.verb, pts: num(f.pts), what: clean(f.what), more: clean(f.more), fix: clean(f.fix) });
  const app = (a: any): App => ({ name: clean(a.name), by: clean(a.by), score: Math.min(100, Math.max(0, num(a.score))), findings: list(a.findings).map(finding) });
  return { made: clean(d.made), umber: num(d.umber), checked: list(d.checked).map(clean), apps: list(d.apps).map(app).sort((a, b) => b.score - a.score) };
}
