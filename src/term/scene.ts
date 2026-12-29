// Draws the eyes on stalks with half blocks: each character cell is two square pixels, one above the other.
import { HOT, INK, IRIS, RED, SKIN } from '../types.ts';
import { type Grid, type RGB, hex } from './ansi.ts';

const ink = hex(INK), skin = hex(SKIN), red = hex(RED), iris = hex(IRIS), white: RGB = [255, 255, 255];

/** All sizes are in pixels. x0: where it stands. x, y: the middle of the eye. open: 0 asleep to 1 wide. */
export interface Eye { x0: number; x: number; y: number; r: number; w: number; open: number; hot: boolean; look: [number, number] }
export interface Scene { ground: number; eyes: Eye[]; logo?: { x: number; y: number } }

const GLYPHS: Record<string, string[]> = {
  T: ['######', '######', '  ##  ', '  ##  ', '  ##  ', '  ##  ', '  ##  ', '  ##  '],
  A: [' #### ', '######', '##  ##', '##  ##', '######', '######', '##  ##', '##  ##'],
  L: ['##   ', '##   ', '##   ', '##   ', '##   ', '##   ', '#####', '#####'],
  E: ['#####', '#####', '##   ', '#### ', '#### ', '##   ', '#####', '#####'],
};
const LOGO = Array.from({ length: 8 }, (_, y) => [...'TATTLE'].map(c => GLYPHS[c]![y]).join(' '));
export const LOGO_W = LOGO[0]!.length;

/** Below this radius an eye is drawn with fewer, whole pixels. */
const SMALL = 8.2;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** The colour at one exact point, or null for paper. */
function at(px: number, py: number, s: Scene): RGB | null {
  for (const e of s.eyes) {
    const dx = px - e.x, dy = py - e.y, d = Math.hypot(dx, dy);
    if (d > e.r) continue;
    if (d > e.r - 1) return ink;
    if (e.open <= 0) { // asleep: one curved line with three lashes
      if (e.r < SMALL) return (dy > 0 && dy < 1 && Math.abs(dx) < 2) || (dy > -1 && dy < 0 && Math.abs(dx) > 2 && Math.abs(dx) < 3) ? ink : skin;
      const u = dx / e.r, curve = e.y + e.r * .28 * (1 - (u / .58) ** 2);
      if (Math.abs(u) < .58 && Math.abs(py - curve) < .8) return ink;
      if (dy > 0 && dy < e.r * .5 && [-.34, 0, .34].some(k => Math.abs(u - k * (.8 + dy / e.r * 1.1)) < .55 / e.r) && py > curve) return ink;
      return skin;
    }
    // Small eyes have no room for a second outline, a highlight or veins.
    const tiny = e.r < SMALL, R = tiny ? e.r - (e.r < 5.5 ? 1.5 : 2.1) : e.r * .77; if (d > R) return skin; if (!tiny && d > R - .8) return ink;
    const lid = e.y - R + 2 * R * (1 - e.open) - (dx / R) ** 2 * R * .3 * (e.open < 1 ? 1 : 0);
    if (e.open < 1 && py < lid - .7) return skin; if (e.open < 1 && py < lid) return ink;
    const mx = dx - e.look[0], my = dy - e.look[1], m = Math.hypot(mx, my);
    if (tiny) return Math.max(Math.abs(mx), Math.abs(my)) < 1 ? ink : m < (e.r < 4.5 ? 1.7 : 2.25) ? (e.hot ? red : iris) : white;
    if (Math.hypot(mx + e.r * .15, my + e.r * .17) < e.r * .13) return white;
    if (m < e.r * .25) return ink; if (m < e.r * .45) return e.hot ? red : iris;
    if (e.hot && d > R * .66) { const a = (Math.atan2(dy, dx) / Math.PI * 180 + 375) % 45; if (Math.abs(a - 22) < 5.5) return red; }
    return white;
  }
  if (py > s.ground + 1) return skin;
  for (const e of s.eyes) {
    const top = e.y + e.r * .6; if (py < top) continue;
    const t = smooth(Math.min(1, (s.ground - py) / Math.max(1, s.ground - top))), root = Math.max(0, 1 - (s.ground - py) / (e.w * 1.2));
    const c = e.x0 + (e.x - e.x0) * t, half = e.w + root ** 2 * e.w * .9, d = Math.abs(px - c);
    if (d < half - .85) return skin; if (d < half) return ink;
  }
  return py >= s.ground ? ink : null;
}

const SUB = [1 / 6, 1 / 2, 5 / 6];
/** Paints the scene onto the first rows of the grid. Nine samples a pixel keep the circles round. */
export function paint(g: Grid, rows: number, s: Scene, paper: RGB) {
  const pixel = (x: number, y: number): RGB => {
    const lx = s.logo ? x - s.logo.x : -1, ly = s.logo ? y - s.logo.y : -1;
    if (LOGO[ly]?.[lx] === '#') return ink;
    let r = 0, gr = 0, b = 0;
    for (const v of SUB) for (const u of SUB) { const c = at(x + u, y + v, s) ?? paper; r += c[0]; gr += c[1]; b += c[2]; }
    return [Math.round(r / 9), Math.round(gr / 9), Math.round(b / 9)];
  };
  for (let y = 0; y < rows; y++) for (let x = 0; x < g.cols; x++) {
    const c = g.cells[y]![x]!, up = pixel(x, y * 2), down = pixel(x, y * 2 + 1);
    c.bg = down; c.fg = up; c.bold = false;
    c.ch = up.every((v, i) => v === down[i]) ? ' ' : '\u2580';
  }
}

/** Where the pupil moves to when an eye looks at a point. */
export function lookAt(x: number, y: number, r: number, px: number, py: number): [number, number] {
  const dx = px - x, dy = py - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 12) * r * .27 / d;
  return [dx * k, dy * k];
}
export const isHot = (score: number) => score >= HOT;
export const openness = (score: number) => !score ? 0 : isHot(score) ? 1 : .58 + score / HOT * .36;
