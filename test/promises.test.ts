// The promises in the README, checked against what is actually shipped. Run "npm run build" first.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { fill } from '../src/page.ts';
import { sample } from './sample.ts';

const app = readFileSync('dist/tattle.cjs', 'utf8'), page = readFileSync('dist/report.html', 'utf8'), script = readFileSync('tattle.ps1', 'utf8');
const src = (readdirSync('src', { recursive: true }) as string[]).filter(f => f.endsWith('.ts')).map(f => [f.replace(/\\/g, '/'), readFileSync(`src/${f}`, 'utf8')] as const);

test('the app has no way to use the network', () => {
  const uses = new Set([...app.matchAll(/require\("([^"]+)"\)/g)].map(m => m[1]));
  assert.deepEqual([...uses].sort(), ['node:child_process', 'node:fs', 'node:os', 'node:path', 'node:sea', 'node:util']);
  for (const [f, t] of src) assert.doesNotMatch(t, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|import\s*\(/, f);
});

test('the script has no way to use the network', () => {
  assert.doesNotMatch(script, /Invoke-WebRequest|Invoke-RestMethod|\biwr\b|\birm\b|WebClient|HttpClient|WebRequest|Sockets|Start-BitsTransfer|Resolve-DnsName|https?:\/\//i);
});

test('one place in the app writes files, and it writes the report', () => {
  const writes = src.filter(([, t]) => /writeFile|appendFile|createWriteStream|\brm(Sync)?\(|unlink|rename(Sync)?\(|mkdir/.test(t)).map(([f]) => f);
  assert.deepEqual(writes, ['page.ts']);
});

test('the app starts two programs: PowerShell for the script, and your browser for the report', () => {
  assert.deepEqual(src.filter(([, t]) => /\bspawn\(/.test(t)).map(([f]) => f).sort(), ['page.ts', 'scan.ts']);
  assert.doesNotMatch(src.map(([, t]) => t).join(), /\bexec(File)?(Sync)?\(\s*['"`]|shell:\s*true/);
});

test('the app runs the same script you can read', () => { assert.ok(app.includes('looking at $t')); assert.equal(eval(app.match(/var tattle_default = ("(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`|'(?:[^'\\]|\\.)*');/)![1]!), script); });

test('the report blocks the network and loads nothing', () => {
  assert.match(page, /default-src 'none'/); assert.doesNotMatch(page, /connect-src|<link|<script src|<img src="(?!data)/);
  assert.deepEqual([...new Set(page.match(/https?:\/\/[^\s"'`<>]+/g))], ['http://www.w3.org/2000/svg']);
});

test('a finding cannot break out of the report', () => {
  const evil = structuredClone(sample); evil.apps[0]!.name = '</script><script>alert(1)</script>$&';
  const out = fill(page, evil); assert.ok(!out.includes('<script>alert')); assert.ok(out.includes('\\u003c/script>\\u003cscript>alert(1)\\u003c/script>$&'));
  assert.ok(!out.includes('/*DATA*/null'));
});
