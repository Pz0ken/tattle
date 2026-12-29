import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { clean, parse, scan } from '../src/scan.ts';

test('a list of one, and an empty list, survive PowerShell', () => {
  const s = parse('{"made":"now","umber":0,"checked":"Ollama","apps":{"name":"Codex","by":"OpenAI","score":15,"findings":{"verb":"SEES","pts":15,"what":"Your camera","more":"","fix":""}}}');
  assert.deepEqual(s.checked, ['Ollama']); assert.equal(s.apps[0]?.findings[0]?.what, 'Your camera');
  assert.deepEqual(parse('{"made":"now","umber":-1,"checked":null,"apps":null}').apps, []);
});

test('apps come out with the highest score first, between 0 and 100', () => {
  const s = parse('{"made":"now","apps":[{"name":"a","score":5},{"name":"b","score":400},{"name":"c","score":-3}]}');
  assert.deepEqual(s.apps.map(a => [a.name, a.score]), [['b', 100], ['a', 5], ['c', 0]]);
});

test('a name cannot send commands to your terminal', () => {
  assert.equal(clean('Evil\x1b[2J\x1b]0;hi\x07 app\u202e'), 'Evil [2J ]0;hi  app');
  assert.ok(!/[\x00-\x1f]/.test(parse('{"made":"now","apps":[{"name":"x\\u001b[31m\\n","score":1}]}').apps[0]!.name));
});

test('an answer that is not a scan is an error', () => { for (const bad of ['', 'null', '{}', '[1]', 'oops']) assert.throws(() => parse(bad)); });

test('the real script runs on this PC', { skip: process.platform !== 'win32', timeout: 90_000 }, async () => {
  const steps: string[] = [], s = await scan(readFileSync('tattle.ps1', 'utf8'), x => steps.push(x));
  assert.ok(s.made); assert.ok(steps.length >= 10, `only ${steps.length} steps`);
  for (const a of s.apps) assert.equal(a.score, Math.min(100, a.findings.reduce((n, f) => n + f.pts, 0)), a.name);
});

test('a script that breaks gives an error, not a hang', { skip: process.platform !== 'win32', timeout: 30_000 }, async () => {
  await assert.rejects(scan('param([switch]$Json) throw "boom"'), /no answer/);
});
