// Draws the terminal app as pictures, from sample data: node scripts/pictures.ts <out folder>
// Writes HTML pages that draw the same cells the terminal gets. Used for docs/.
import { mkdirSync, writeFileSync } from 'node:fs';
import { sample } from '../test/sample.ts';
import { type State, view } from '../src/term/view.ts';

const COLS = 128, ROWS = 38, base: State = { scan: sample, step: '', pick: 0, scroll: 0, note: '', t: 1, since: 9, calm: false };
const cells = (s: Partial<State>, cols: number, rows: number) => view({ ...base, ...s }, cols, rows).cells.map(r => r.map(c => [c.ch, c.fg.join(), c.bg.join(), c.bold ? 1 : 0]));

/** Frames go side by side, `across` in a row. `cell` is the width of a character in pixels. */
function page(frames: Partial<State>[], cols: number, rows: number, cell: number, across = 1): string {
  const W = cols * cell, H = rows * cell * 2, data = JSON.stringify(frames.map(f => cells(f, cols, rows))).replace(/</g, '\\u003c');
  return `<!doctype html><meta charset="utf-8"><style>*{margin:0}canvas{display:block}</style><canvas></canvas><script>
const F=${data},c=document.querySelector('canvas'),k=devicePixelRatio,g=c.getContext('2d'),w=${cell}*k;c.width=${W * across}*k;c.height=${H * Math.ceil(frames.length / across)}*k;c.style.width=c.width/k+'px';
F.forEach((f,i)=>{const X=(i%${across})*${W}*k,Y=Math.floor(i/${across})*${H}*k;f.forEach((r,y)=>r.forEach(([ch,fg,bg,b],x)=>{const l=Math.round(X+x*w),t=Math.round(Y+y*2*w),R=Math.round(X+(x+1)*w)-l,B=Math.round(Y+(y+1)*2*w)-t,m=Math.round(Y+(y*2+1)*w)-t;
g.fillStyle='rgb('+bg+')';g.fillRect(l,t,R,B);g.fillStyle='rgb('+fg+')';if(ch==='\\u2580')g.fillRect(l,t,R,m)}));
f.forEach((r,y)=>r.forEach(([ch,fg,bg,b],x)=>{if(ch.trim()&&ch!=='\\u2580'){g.fillStyle='rgb('+fg+')';g.font=(b?700:400)+' '+w*1.68+'px "Cascadia Mono",Consolas,monospace';g.textBaseline='middle';g.fillText(ch,X+x*w,Y+(y*2+1.02)*w)}}))})</script>`;
}

const dir = process.argv[2] ?? 'dist/pictures'; mkdirSync(dir, { recursive: true });
const put = (name: string, html: string) => writeFileSync(`${dir}/${name}.html`, html);
put('terminal', page([{}], COLS, ROWS, 12.5));
for (const [c, r] of [[120, 40], [120, 30], [80, 24], [60, 20]] as const) put(`size-${c}x${r}`, page([{ pick: c === 120 ? 0 : 2 }], c, r, 10));
put('looking', page([{ scan: undefined, step: 'camera, microphone and screen permissions', t: 1.2 }], COLS, ROWS, 12.5));

// The film: look around, find eight apps, walk through them.
const steps = ['installed apps', 'things that start with Windows', 'camera, microphone and screen permissions', 'bridges into your browsers', 'modes that skip asking you', 'Umber Finch traces'], film: Partial<State>[] = [];
for (let i = 0; i < 18; i++) film.push({ scan: undefined, step: steps[Math.floor(i / 3)]!, t: .6 + i * .16 });
for (let i = 0; i < 16; i++) film.push({ since: i * .1, t: 1 + i * .1 });
for (const pick of [1, 2, 3, 4]) for (let i = 0; i < 6; i++) film.push({ pick, t: 3 + pick * .7 + i * .11 });
put('film', page(film, COLS, ROWS, 7.5, 4));
