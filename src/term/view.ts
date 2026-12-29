// Turns the state of the app into one screen. No input, no timers, so it can be tested and drawn anywhere.
import { HOT, INK, RED, SKIN, VERBS, headline, type Scan, type Verb } from '../types.ts';
import { Grid, type RGB, cut, hex, width, wrap } from './ansi.ts';
import { type Eye, LOGO_W, isHot, lookAt, openness, paint } from './scene.ts';

export interface State {
  scan?: Scan; step: string; pick: number; scroll: number; note: string;
  /** Seconds since the start, and since the result came in. */
  t: number; since: number; calm: boolean;
}
export const MIN_COLS = 60, MIN_ROWS = 20;
const ink = hex(INK), skin = hex(SKIN), red = hex(RED), soft: RGB = [79, 95, 85], deep: RGB = [18, 112, 58], paper: RGB = [255, 255, 255];
const PAD = 3;

const sceneHeight = (rows: number) => Math.max(9, Math.min(24, Math.floor(rows * (rows < 28 ? .42 : .5))));
const blink = (t: number, i: number) => { const p = (t + i * 1.7) % 6.5; return p < .16 ? Math.abs(p - .08) / .08 : 1; };
const settle = (t: number) => t <= 0 ? 0 : t >= 1.1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t);

/** How many apps fit, and which one is first. The highest score stands on the right, like in the report. */
export function columns(cols: number, count: number, pick: number) {
  const n = Math.max(1, Math.min(count, Math.floor((cols - PAD * 2) / 13), 9)), first = Math.max(0, Math.min(pick - n + 1, count - n));
  return { n, first, w: Math.min(18, Math.floor((cols - PAD * 2) / n)) };
}

export function view(s: State, cols: number, rows: number): Grid {
  const g = new Grid(cols, rows, paper, ink), apps = s.scan?.apps ?? [];
  const sceneRows = apps.length ? sceneHeight(rows) : Math.floor(rows * .74), ground = sceneRows * 2 - 1;
  // The big logo needs room. A normal window gets the name as plain text.
  const big = cols >= 100 && sceneRows >= 18 || !apps.length, logo = big ? { x: PAD, y: 2 } : undefined, under = big ? 6 : 2;
  if (!big) g.text(PAD, 1, 'TATTLE', ink, true);
  const eyes: Eye[] = [];

  if (!apps.length) {
    // One big eye looks around while the script works.
    const r = Math.round(Math.min(ground * .33, cols * .13)), x = Math.round(cols * .74), y = Math.round(ground - r * 1.75), a = s.t * 1.7;
    const look: [number, number] = s.scan ? [0, 0] : [Math.sin(a) * r * .26, Math.sin(a * 1.7) * r * .16];
    eyes.push({ x0: x + 1, x, y, r, w: Math.max(2, r * .3), open: s.scan ? 0 : (s.calm ? 1 : blink(s.t, 0)), hot: !s.scan, look });
    paint(g, sceneRows, { ground, eyes, logo }, paper);
    const x1 = Math.max(LOGO_W, Math.floor(x - r) - PAD - 2);
    g.text(PAD, 6, cut(s.scan ? 'No AI apps found here.' : 'tells on your AI apps', x1), ink, true);
    wrap(s.scan ? `Checked for ${s.scan.checked.join(', ')}.` : `Looking at ${s.step || 'your PC'}`, x1).slice(0, 4).forEach((l, i) => g.text(PAD, 8 + i, l, soft));
    for (let y = sceneRows; y < rows; y++) g.fill(y, 0, cols, skin);
    if (!s.scan) g.text(PAD, sceneRows + 1, cut('Reading settings only. Nothing leaves this PC.', cols - PAD * 2), ink);
    keys(g, s, s.scan ? [['q', 'quit']] : [['q', 'stop']]);
    return g;
  }

  const c = columns(cols, apps.length, s.pick), shown = apps.slice(c.first, c.first + c.n).reverse(), left = cols - PAD - c.w * c.n;
  const cx = (i: number) => left + c.w * (i + .5), rad = (score: number) => Math.max(4, Math.round(Math.min(c.w * .44, ground * .2) * (.8 + score * .002)));
  const line = headline(s.scan!), textEnd = PAD + Math.max(big ? LOGO_W : 0, width(line)) + 2;
  // One scale for everyone, small enough that no eye covers the logo or the line under it.
  let scale = 1;
  shown.forEach((a, i) => { if (!a.score) return; const r = rad(a.score), below = cx(i) - r - 2 < textEnd; scale = Math.min(scale, (ground - 3 - r * 2 - (below ? under * 2 + 3 : 1)) / a.score); });
  scale = Math.max(.02, scale);
  const at = apps.indexOf(shown.find(a => a === apps[s.pick]) ?? shown[0]!), pos = (i: number) => {
    const a = shown[i]!, r = rad(a.score), up = s.calm ? 1 : settle(s.since - i * .05);
    const lean = (i % 2 ? -1 : 1) * Math.min(c.w * .1, a.score * .05);
    const x = cx(i) + lean * up, y = ground - (2.5 + a.score * scale) * up - r * .9, still = up === 1; // whole pixels once it stands still
    return { x: still ? Math.round(x) : x, y: still ? Math.round(y) : y, r };
  };
  const pickCol = shown.indexOf(apps[at]!), target = pos(pickCol);
  shown.forEach((a, i) => {
    const p = pos(i), me = i === pickCol, open = openness(a.score) * (s.calm ? 1 : blink(s.t, i));
    const look = me ? (s.calm ? [0, 0] as [number, number] : [Math.sin(s.t * 1.3) * p.r * .1, 0] as [number, number]) : lookAt(p.x, p.y, p.r, target.x, target.y);
    eyes.push({ x0: Math.round(cx(i)), x: p.x, y: p.y, r: p.r, w: Math.max(2, Math.round(p.r * .36)), open: a.score ? Math.max(.04, open) : 0, hot: isHot(a.score), look: p.r < 8.2 ? [Math.round(look[0]), Math.round(look[1])] : look });
  });
  paint(g, sceneRows, { ground, eyes, logo }, paper);
  if (!big) g.text(PAD, 1, 'TATTLE', ink, true);
  g.text(PAD, under, cut(line, cols - PAD * 2), big ? ink : soft, big);

  // The ground, with a score and a name under every stalk.
  const names = shown.map(a => { const l = wrap(a.name, c.w - 2); return l.length > 2 ? [l[0]!, cut(l.slice(1).join(' '), c.w - 2)] : l; });
  for (let y = sceneRows; y < sceneRows + 3; y++) g.fill(y, 0, cols, skin);
  shown.forEach((a, i) => {
    const me = i === pickCol, mid = Math.round(cx(i)), num = String(a.score);
    if (me) for (let y = sceneRows; y < sceneRows + 1 + names[i]!.length; y++) g.fill(y, mid - Math.floor(c.w / 2), mid - Math.floor(c.w / 2) + c.w, ink);
    g.text(mid - Math.floor(num.length / 2), sceneRows, num, me ? paper : ink, true);
    names[i]!.forEach((n, k) => g.text(mid - Math.floor(width(n) / 2), sceneRows + 1 + k, n, me ? paper : ink, me));
  });

  // What the chosen app can reach.
  const app = apps[at]!, y0 = sceneRows + 4, room = rows - y0 - 2, body = details(app.findings, cols - PAD * 2);
  g.text(PAD, y0, cut(app.name, cols - 34), ink, true);
  g.text(PAD + width(cut(app.name, cols - 34)) + 2, y0, cut(app.by === app.name ? '' : app.by, 24), soft);
  const total = `${app.score} out of 100`; g.text(cols - PAD - total.length, y0, total, app.score >= HOT ? red : ink, true);
  const visible = Math.max(0, room - 1), from = Math.max(0, Math.min(s.scroll, body.length - visible));
  body.slice(from, from + visible).forEach((row, i) => row.forEach(p => g.text(PAD + p.x, y0 + 1 + i, p.s, p.c, p.b)));
  keys(g, s, [['\u2190 \u2192', apps.length > c.n ? `app ${at + 1} of ${apps.length}` : 'app'], ...(body.length > visible ? [['\u2191 \u2193', from + visible < body.length ? 'more below' : 'scroll'] as [string, string]] : []), ['r', 'full report'], ['q', 'quit']]);
  return g;
}

/** The furthest you can scroll, so the arrow keys never run past the end. */
export function maxScroll(s: State, cols: number, rows: number): number {
  const app = s.scan?.apps[s.pick]; if (!app) return 0;
  const sceneRows = sceneHeight(rows);
  return Math.max(0, details(app.findings, cols - PAD * 2).length - Math.max(0, rows - sceneRows - 7));
}

interface Piece { x: number; s: string; c: RGB; b?: boolean }
function details(findings: Scan['apps'][number]['findings'], w: number): Piece[][] {
  if (!findings.length) return [[], ...wrap('Installed, but not running, not starting by itself, and holding none of the access TATTLE checks for.', w).map(l => [{ x: 0, s: l, c: soft }])];
  const out: Piece[][] = [], col = 11, room = w - col - 6;
  for (const v of Object.keys(VERBS) as Verb[]) findings.filter(f => f.verb === v).forEach((f, i) => {
    if (!i) out.push([]);
    wrap(f.what, room).forEach((l, k) => out.push([...(!i && !k ? [{ x: 0, s: VERBS[v], c: ink, b: true }] : []), { x: col, s: l, c: ink, b: true }, ...(!k ? [{ x: w - `+${f.pts}`.length, s: `+${f.pts}`, c: ink, b: true }] : [])]));
    if (f.more) wrap(f.more, room).forEach(l => out.push([{ x: col, s: l, c: soft }]));
    if (f.fix) wrap(f.fix, room - 2).forEach((l, k) => out.push([...(!k ? [{ x: col, s: '\u2192', c: deep }] : []), { x: col + 2, s: l, c: deep }]));
  });
  return out;
}

function keys(g: Grid, s: State, list: [string, string][]) {
  const y = g.rows - 1; g.fill(y, 0, g.cols, ink); let x = PAD;
  for (const [k, what] of list) { g.text(x, y, k, skin, true); x += width(k) + 1; g.text(x, y, what, paper); x += width(what) + 3; }
  if (s.note) { const n = cut(s.note, g.cols - x - PAD); g.text(g.cols - PAD - width(n), y, n, skin, true); }
}
