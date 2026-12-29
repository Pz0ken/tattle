// The terminal app: keys in, screens out.
import type { ReadStream, WriteStream } from 'node:tty';
import type { Scan } from '../types.ts';
import { MIN_COLS, MIN_ROWS, type State, maxScroll, view } from './view.ts';

interface Options { run: (onStep: (s: string) => void) => Promise<Scan>; report: (s: Scan) => string; calm: boolean; input: ReadStream; output: WriteStream }

export function start({ run, report, calm, input, output }: Options): Promise<Scan | undefined> {
  return new Promise((resolve, reject) => {
    const born = Date.now(), s: State = { step: '', pick: 0, scroll: 0, note: '', t: 0, since: 0, calm };
    let done = 0, last: string[] = [], size = '', closed = false;

    const draw = () => {
      if (closed) return;
      const cols = output.columns || 80, rows = output.rows || 24;
      s.t = (Date.now() - born) / 1000; s.since = done ? (Date.now() - done) / 1000 : 0;
      const small = cols < MIN_COLS || rows < MIN_ROWS;
      const lines = small ? [`Make this window bigger (${MIN_COLS} x ${MIN_ROWS}). q quits.`.slice(0, cols), ...Array(Math.max(0, rows - 1)).fill('')] : view(s, cols, rows).lines();
      const fresh = size !== `${cols}x${rows}`; size = `${cols}x${rows}`;
      let out = fresh ? '\x1b[0m\x1b[2J' : '';
      lines.forEach((l, i) => { if (fresh || l !== last[i]) out += `\x1b[${i + 1};1H${l}`; }); // only what changed
      last = lines; if (out) output.write(`\x1b[?2026h${out}\x1b[?2026l`);
    };
    const timer = setInterval(draw, calm ? 250 : 70);

    const close = (end: () => void) => {
      if (closed) return; closed = true;
      clearInterval(timer); input.off('data', onKey); output.off('resize', draw); process.off('SIGTERM', quit);
      if (input.isTTY) input.setRawMode(false); input.pause();
      output.write('\x1b[0m\x1b[?25h\x1b[?1049l'); end();
    };
    const quit = () => close(() => resolve(s.scan));

    const act = (key: string) => {
      const apps = s.scan?.apps ?? [], move = (d: number) => { s.pick = Math.max(0, Math.min(apps.length - 1, s.pick + d)); s.scroll = 0; };
      const scroll = (d: number) => { s.scroll = Math.max(0, Math.min(maxScroll(s, output.columns || 80, output.rows || 24), s.scroll + d)); };
      if (key === 'q' || key === '\x03' || key === '\x1b') return quit();
      if (key === '\x1b[D' || key === 'h') move(1); // the list runs from the highest score, on the right, to the lowest
      else if (key === '\x1b[C' || key === 'l') move(-1);
      else if (key === '\x1b[A' || key === 'k') scroll(-1);
      else if (key === '\x1b[B' || key === 'j') scroll(1);
      else if (key === '\x1b[5~') scroll(-8); else if (key === '\x1b[6~' || key === ' ') scroll(8);
      else if ((key === 'r' || key === '\r') && s.scan) {
        try { s.note = `Saved ${report(s.scan)}`; } catch (e) { s.note = `Could not save the report: ${(e as Error).message}`; }
        setTimeout(() => { s.note = ''; }, 6000).unref();
      } else return;
      draw();
    };
    // Fast typing arrives as one chunk, so split it into keys.
    const onKey = (d: Buffer | string) => { for (const k of String(d).toLowerCase().replace(/\x1b\[[a-d]/g, m => m.toUpperCase()).match(/\x1b\[[A-D]|\x1b\[\d+~|\x1b|[^\x1b]/g) ?? []) act(k); };

    if (input.isTTY) input.setRawMode(true);
    input.resume(); input.on('data', onKey); output.on('resize', draw); process.on('SIGTERM', quit);
    output.write('\x1b[?1049h\x1b[?25l\x1b]0;TATTLE\x07'); draw();
    run(step => { s.step = step; draw(); }).then(r => { s.scan = r; done = Date.now(); draw(); }, e => close(() => reject(e)));
  });
}
