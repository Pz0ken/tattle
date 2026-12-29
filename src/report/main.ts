// The report page. It gets its data from the line above it and never uses the network.
import { INK, VERBS, headline, type App, type Scan, type Verb } from '../types.ts';
import { card } from './card.ts';
import { creature, eye, look } from './eye.ts';

declare const TATTLE_DATA: Scan | null;
const list = <T>(v: T | T[] | null | undefined): T[] => v == null ? [] : Array.isArray(v) ? v : [v];
const raw = TATTLE_DATA ?? { made: '', umber: -1, checked: [], apps: [] };
const D: Scan = { ...raw, checked: list(raw.checked), apps: list(raw.apps).map(a => ({ ...a, findings: list(a.findings) })) };

const $ = (id: string) => document.getElementById(id)!;
const el = (tag: string, cls = '', text?: string | number) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
const short = (n: string) => n.length > 26 ? n.slice(0, 25).trim() + '\u2026' : n;
const top = D.apps[0] as App | undefined;

$('date').textContent = D.made;
$('h').textContent = headline(D, short);
$('sub').textContent = top
  ? `We found ${D.apps.length} AI ${D.apps.length === 1 ? 'app' : 'apps and extensions'} on this PC. The taller the stalk, the more it has access to.`
  : `TATTLE checked for ${D.checked.join(', ')}.`;

// ---- The eyes at the top
function layout() {
  const W = document.documentElement.clientWidth, narrow = W <= 760, nav = $('ground');
  const apps = D.apps.slice(0, narrow ? 4 : W < 1100 ? 7 : 10).reverse(), n = Math.max(1, apps.length);
  nav.replaceChildren(...apps.map(a => { const l = el('a') as HTMLAnchorElement; l.href = `#app-${D.apps.indexOf(a)}`; l.append(el('b', 'num', a.score), el('span', '', short(a.name))); return l; }));
  const pad = parseFloat(getComputedStyle(nav).paddingLeft), cw = Math.min(150, (W - pad * 2) / n);
  for (const c of nav.children) (c as HTMLElement).style.width = `${cw}px`;
  const o = $('hero').getBoundingClientRect(), G = nav.getBoundingClientRect().top - o.top, t = $('say').getBoundingClientRect(), head = document.querySelector('header')!.getBoundingClientRect().bottom - o.top;
  const colX = (i: number) => W - pad - cw * (n - i - .5), big = Math.min(1.25, cw / 104);
  // One scale for everyone, small enough that no stalk covers the headline.
  let scale = 9;
  apps.forEach((a, i) => {
    if (!a.score) return;
    const R = (25 + a.score * .2) * big, under = colX(i) - R - 24 < t.right;
    scale = Math.min(scale, (G - (under ? t.bottom - o.top + 14 : head + 14) - R * 1.9 - 26) / a.score);
  });
  const s = $('stage'); s.setAttribute('viewBox', `0 0 ${W} ${o.height}`);
  s.innerHTML = creature(top ? apps.map(a => a.score) : [0], W, G, colX, Math.max(.8, scale), [t.left + t.width * .45, t.top - o.top + t.height * .4], big);
}
layout(); document.fonts.ready.then(layout);

let lastW = innerWidth, lastH = innerHeight;
addEventListener('resize', () => {
  if (innerWidth === lastW && (innerWidth <= 760 || innerHeight === lastH)) return; // phones hide their address bar while you scroll
  lastW = innerWidth; lastH = innerHeight; layout();
  document.querySelectorAll<SVGElement>('.stalk').forEach(g => { g.style.animation = 'none'; });
});
addEventListener('pointermove', e => {
  const o = $('hero').getBoundingClientRect(); if (o.bottom < 0) return;
  document.querySelectorAll<SVGElement>('#stage .pupil').forEach(p => p.setAttribute('transform', look(Number(p.dataset.x), Number(p.dataset.y), Number(p.dataset.r), [e.clientX - o.left, e.clientY - o.top])));
}, { passive: true });

// ---- Umber Finch: the hidden device check found in Claude Desktop in December 2026.
const FINCH: Record<number, [string, string]> = {
  0: ['No trace of Umber Finch', 'Claude Desktop is here, but we found no record of its hidden device check. Old logs get deleted, so this is a good sign, not proof.'],
  1: ['Umber Finch was switched on for you', 'Claude Desktop saved a record of its hidden device check, but nothing shows that it started.'],
  2: ['Umber Finch started on this PC', 'The hidden device check in Claude Desktop was unlocked and launched here.'],
  3: ['Umber Finch ran on this PC', 'The hidden device check in Claude Desktop ran, and the server accepted its report.'],
};
const finch = FINCH[D.umber];
if (finch) {
  const t = el('div'); t.append(el('h2', '', finch[0]), el('p', '', finch[1]));
  $('umber').innerHTML = `<svg viewBox="0 0 92 84" aria-hidden="true" stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"><path d="M40 68v12M52 68v12" fill="none"/><path d="M22 50 4 66l24-2z" fill="#7a4a24"/><path d="M18 46C18 26 34 8 54 8c15 0 24 11 24 25 0 22-15 37-34 37-15 0-26-9-26-24z" fill="#a86a38"/><path d="M76 24l14 8-13 6z" fill="#f3b23c"/><path d="M26 44c10-6 22-4 28 6-8 10-22 10-28-6z" fill="#7a4a24"/><circle cx="62" cy="27" r="8.5" fill="#fff" stroke-width="3"/><circle cx="64" cy="27" r="3.4" fill="${INK}" stroke="none"/></svg>`;
  $('umber').append(t); if (D.umber > 0) $('umber').classList.add('bad');
} else $('umber').remove();

// ---- One section per app
const ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h11M9 4l4 4-4 4"/></svg>';
D.apps.forEach((a, i) => {
  const s = el('section', 'app'), who = el('div', 'who'), body = el('div'); s.id = `app-${i}`;
  who.innerHTML = `<svg viewBox="0 0 84 84" aria-hidden="true">${eye(42, 42, 38, a.score, [600, 60], i)}</svg>`;
  who.append(el('h2', '', a.name), el('p', '', `${a.by}, ${a.score} out of 100`));
  for (const v of Object.keys(VERBS) as Verb[]) {
    const found = a.findings.filter(f => f.verb === v); if (!found.length) continue;
    const g = el('div', 'group'), u = el('ul');
    for (const f of found) {
      const li = el('li'), m = el('div'); m.append(el('p', 'what', f.what)); if (f.more) m.append(el('p', 'more', f.more));
      if (f.fix) { const x = el('p', 'fix'); x.innerHTML = ARROW; x.append(el('span', '', f.fix)); m.append(x); }
      li.append(m, el('span', 'pts', `+${f.pts}`)); u.append(li);
    }
    g.append(el('h3', '', VERBS[v]), u); body.append(g);
  }
  s.append(who, a.findings.length ? body : el('p', 'none', 'Installed, but not running, not starting by itself, and holding none of the access we check for.'));
  $('apps').append(s);
});
if (top && D.checked.length) $('nf').textContent = ` Also checked and not found: ${D.checked.join(', ')}.`;

// ---- Save the share card
const b = $('save') as HTMLButtonElement; b.hidden = !top;
b.onclick = async () => {
  const was = b.textContent;
  try {
    const a = el('a') as HTMLAnchorElement; a.href = URL.createObjectURL(await card(D, short)); a.download = 'tattle-card.png'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000); b.textContent = 'Saved to Downloads';
  } catch { b.textContent = 'Could not save. Take a screenshot.'; }
  setTimeout(() => { b.textContent = was; }, 2600);
};
