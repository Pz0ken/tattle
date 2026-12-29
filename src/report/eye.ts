// The creature, as SVG. An eye opens wider the more its app can reach: 0 sleeps, HOT and up turns red.
import { HOT, INK, IRIS, RED, SKIN } from '../types.ts';

type Point = [number, number];
let uid = 0;

/** Where the pupil sits when the eye at x, y looks at a point. */
export function look(x: number, y: number, r: number, at: Point): string {
  const dx = at[0] - x, dy = at[1] - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 160) * r * .3 / d;
  return `translate(${(dx * k).toFixed(1)} ${(dy * k).toFixed(1)})`;
}

export function eye(x: number, y: number, r: number, score: number, at: Point, i: number): string {
  const ball = `<circle cx="${x}" cy="${y}" r="${r}" fill="${SKIN}" stroke="${INK}" stroke-width="4"/>`;
  if (!score) {
    const lash = `M${x - r * .55} ${y}q${r * .55} ${r * .5} ${r * 1.1} 0M${x - r * .3} ${y + r * .24}l${-r * .1} ${r * .2}M${x} ${y + r * .3}v${r * .2}M${x + r * .3} ${y + r * .24}l${r * .1} ${r * .2}`;
    return `${ball}<path d="${lash}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
  }
  const R = r * .78, id = `e${uid++}`, hot = score >= HOT, open = hot ? 1.25 : .72 + score / HOT * .34;
  const vein = !hot ? '' : [15, 62, 118, 165, 208, 250, 292, 335].map((deg, k) => {
    const t = deg * Math.PI / 180, p = (q: number, turn: number) => `${(x + Math.cos(t + turn) * R * q).toFixed(1)} ${(y + Math.sin(t + turn) * R * q).toFixed(1)}`;
    return `<path d="M${p(1, 0)}L${p(.84, .09)}L${p(k % 2 ? .7 : .62, -.05)}"/>`;
  }).join('');
  return `<clipPath id="${id}"><circle cx="${x}" cy="${y}" r="${R}"/></clipPath>${ball}
  <g clip-path="url(#${id})"><circle cx="${x}" cy="${y}" r="${R}" fill="#fff"/>
  <g fill="none" stroke="${RED}" stroke-width="${r * .055}" stroke-linecap="round" stroke-linejoin="round">${vein}</g>
  <g class="pupil" data-x="${x}" data-y="${y}" data-r="${r}" transform="${look(x, y, r, at)}"><circle cx="${x}" cy="${y}" r="${r * .43}" fill="${hot ? RED : IRIS}"/><circle cx="${x}" cy="${y}" r="${r * .25}" fill="${INK}"/><circle cx="${x - r * .14}" cy="${y - r * .16}" r="${r * .09}" fill="#fff"/></g>
  <g class="lid" style="--o:${(-2.3 * R * open).toFixed(1)}px;animation-delay:${(i * 1.7 % 6).toFixed(1)}s"><path d="M${x - R * 1.2} ${y - R * 1.4}V${y + R * .8}Q${x} ${y + R * 1.9} ${x + R * 1.2} ${y + R * .8}V${y - R * 1.4}Z" fill="${SKIN}" stroke="${INK}" stroke-width="4"/></g></g>
  <circle cx="${x}" cy="${y}" r="${R}" fill="none" stroke="${INK}" stroke-width="3"/>`;
}

/** One creature: every stalk grows out of the same green ground, at height G. */
export function creature(scores: number[], W: number, G: number, colX: (i: number) => number, scale: number, at: Point, big = 1): string {
  let s = `<path d="M0 ${G}H${W}" stroke="${INK}" stroke-width="4"/>`;
  scores.forEach((score, i) => {
    const r = (25 + score * .2) * big, h = 26 + score * scale, x0 = colX(i), w = 11 * big, f = w + 17, b = Math.min(34, h * .5);
    const room = Math.max(0, (colX(1) - colX(0)) / 2 - r - 5), lean = (i % 2 ? -1 : 1) * Math.min(20 * big, score * .32 * big, room);
    const x = x0 + lean, y = G - h - r * .9, m = (y + G) / 2, t = y + r * .8;
    const edge = `M${x0 - f} ${G}Q${x0 - w} ${G} ${x0 - w} ${G - b}C${x0 - w} ${m} ${x - w * .85} ${m} ${x - w * .85} ${t}`;
    const back = `${x + w * .85} ${t}C${x + w * .85} ${m} ${x0 + w} ${m} ${x0 + w} ${G - b}Q${x0 + w} ${G} ${x0 + f} ${G}`;
    s += `<g class="stalk" style="--h:${(h + r * 2.2).toFixed()}px;animation-delay:${(i * .06).toFixed(2)}s"><path d="${edge}L${back}V${G + 6}H${x0 - f}Z" fill="${SKIN}"/><path d="${edge}M${back}" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>${eye(x, y, r, score, at, i)}</g>`;
  });
  return s;
}
