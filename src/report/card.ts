// The share card: app names and scores only. No paths, no tool names, no user name.
import { INK, SKIN, type Scan } from '../types.ts';
import { creature } from './eye.ts';

export async function card(d: Scan, short: (n: string) => string): Promise<Blob> {
  const K = 1.6, W = 1000, H = 562.5, G = 456, big = 1.12;
  const apps = d.apps.slice(0, 7).reverse(), cw = Math.min(150, 920 / apps.length), colX = (i: number) => W - 40 - cw * (apps.length - i - .5);
  let scale = 9;
  apps.forEach((a, i) => { if (!a.score) return; const R = (25 + a.score * .2) * big; scale = Math.min(scale, (G - (colX(i) - R < 440 ? 210 : 24) - R * 1.9 - 26) / a.score); });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * K}" height="${H * K}" viewBox="0 0 ${W} ${H}"><style>.lid{transform:translateY(var(--o))}</style><rect width="${W}" height="${H}" fill="#fff"/><rect y="${G}" width="${W}" height="200" fill="${SKIN}"/>${creature(apps.map(a => a.score), W, G, colX, Math.max(.8, scale), [200, 120], big)}</svg>`;
  const im = new Image(); im.src = 'data:image/svg+xml,' + encodeURIComponent(svg); await im.decode();
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = W * K; c.height = H * K; g.drawImage(im, 0, 0); g.scale(K, K);

  const font = (size: number, weight: number, wide: boolean) => {
    g.font = `${weight} ${size}px ${wide ? 'Onest,"Segoe UI",sans-serif' : 'Anybody,"Arial Narrow",sans-serif'}`;
    if ('fontStretch' in g) g.fontStretch = wide ? 'normal' : 'condensed';
  };
  const text = (t: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign = 'left', wide = false) => {
    font(size, weight, wide); g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y);
  };
  text('TATTLE', 38, 142, 138, 900, INK);
  text('What my AI apps can see', 42, 186, 27, 600, '#4f5f55', 'left', true);
  apps.forEach((a, i) => {
    text(String(a.score), colX(i), G + 46, 38, 850, INK, 'center');
    const lines = ['']; font(15.5, 600, true);
    for (const w of short(a.name).split(' ')) {
      const last = lines.length - 1, t = `${lines[last]} ${w}`.trim();
      if (lines[last] && g.measureText(t).width > cw - 10) lines.push(w); else lines[last] = t;
    }
    lines.slice(0, 2).forEach((l, k) => text(l, colX(i), G + 70 + k * 18, 15.5, 600, INK, 'center', true));
  });
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('No image.'))));
}
