import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { cut, width, wrap } from '../src/term/ansi.ts';
import { start } from '../src/term/app.ts';
import { type State, columns, maxScroll, view } from '../src/term/view.ts';
import type { Scan } from '../src/types.ts';
import { sample } from './sample.ts';

const state = (s: Partial<State> = {}): State => ({ scan: sample, step: '', pick: 0, scroll: 0, note: '', t: 1, since: 9, calm: false, ...s });
const bare = (l: string) => l.replace(/\x1b\[[\d;]*m/g, '');

test('text is measured in columns', () => {
  assert.equal(width('abc'), 3); assert.equal(width('\u4f60\u597d'), 4); assert.equal(width('e\u0301'), 1);
  assert.equal(cut('Claude Desktop', 8), 'Claude\u2026'); assert.deepEqual(wrap('one two three', 7), ['one two', 'three']);
  assert.ok(wrap('C:\\a\\very\\long\\path\\without\\spaces', 10).every(l => width(l) <= 10));
});

test('every screen fills the window exactly, at every size', () => {
  const odd: Scan = { ...sample, apps: [...sample.apps, ...Array.from({ length: 14 }, (_, i) => ({ name: `\u4f60\u597d extension with a very long name ${i}`, by: 'Edge extension', score: i, findings: [] }))] };
  for (const scan of [undefined, sample, odd, { ...sample, apps: [] }, { ...sample, apps: sample.apps.slice(0, 1) }])
    for (const [c, r] of [[60, 20], [80, 24], [99, 31], [120, 30], [120, 40], [203, 61]] as const)
      for (let pick = 0; pick < Math.max(1, scan?.apps.length ?? 0); pick += 5)
        for (const since of [0, .3, 9]) {
          const lines = view(state({ scan, pick, since }), c, r).lines();
          assert.equal(lines.length, r); lines.forEach((l, i) => assert.equal(width(bare(l)), c, `line ${i} at ${c}x${r}`));
        }
});

test('the chosen app is always on screen', () => {
  for (let pick = 0; pick < 30; pick++) { const { n, first } = columns(80, 30, pick); assert.ok(pick >= first && pick < first + n); }
});

test('scrolling to the end shows the last finding', () => {
  const s = state(); s.scroll = maxScroll(s, 80, 24);
  assert.match(view(s, 80, 24).lines().map(bare).join('\n'), /Settings > Apps > Startup/);
});

function tty() {
  const input: any = new EventEmitter(); input.isTTY = true; input.raw = false; input.setRawMode = (v: boolean) => { input.raw = v; }; input.resume = input.pause = () => {};
  const output: any = new EventEmitter(); output.columns = 100; output.rows = 30; output.text = ''; output.write = (s: string) => { output.text += s; return true; };
  return { input, output };
}

test('keys choose, save and quit, and the terminal is put back', async () => {
  const { input, output } = tty(), saved: string[] = [];
  const end = start({ run: async step => { step('installed apps'); return sample; }, report: s => { saved.push(s.apps[0]!.name); return 'C:\\report.html'; }, calm: true, input, output });
  await new Promise(r => setTimeout(r, 20));
  assert.ok(input.raw);
  output.text = ''; input.emit('data', '\x1b[D\x1b[D'); assert.match(bare(output.text), /OpenAI/);
  input.emit('data', 'r'); assert.deepEqual(saved, ['Claude Desktop']); assert.match(bare(output.text), /Saved C:/);
  input.emit('data', 'q'); assert.equal(await end, sample);
  assert.equal(input.raw, false); assert.ok(output.text.endsWith('\x1b[?25h\x1b[?1049l')); assert.equal(input.listenerCount('data'), 0);
});

test('a failed scan puts the terminal back and tells you', async () => {
  const { input, output } = tty();
  await assert.rejects(start({ run: async () => { throw new Error('no PowerShell'); }, report: () => '', calm: true, input, output }), /no PowerShell/);
  assert.equal(input.raw, false); assert.ok(output.text.endsWith('\x1b[?1049l'));
});
