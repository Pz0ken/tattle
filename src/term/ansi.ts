// Colours, widths and lines for the terminal.
export type RGB = [number, number, number];
export const hex = (h: string): RGB => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as RGB;
const fg = (c: RGB) => `\x1b[38;2;${c[0]};${c[1]};${c[2]}m`, bg = (c: RGB) => `\x1b[48;2;${c[0]};${c[1]};${c[2]}m`;
export const RESET = '\x1b[0m';

/** Columns one character takes: 0 for marks that sit on the letter before, 2 for CJK and emoji. */
export function charWidth(ch: string): number {
  if (/\p{Mark}/u.test(ch)) return 0;
  const c = ch.codePointAt(0)!;
  return (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0xa4cf) || (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe6f) || (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x1f300 && c <= 0x1faff) || (c >= 0x20000 && c <= 0x3fffd) ? 2 : 1;
}
export const width = (s: string): number => [...s].reduce((n, c) => n + charWidth(c), 0);

export function cut(s: string, max: number): string {
  if (width(s) <= max) return s;
  let out = '', n = 0;
  for (const c of s) { const w = charWidth(c); if (n + w > max - 1) break; out += c; n += w; }
  return max > 0 ? out.trimEnd() + '\u2026' : '';
}

export function wrap(s: string, max: number): string[] {
  const lines = ['']; const last = () => lines.length - 1;
  for (let word of s.split(' ')) {
    if (width(lines[last()]!) + width(word) + (lines[last()] ? 1 : 0) <= max) { lines[last()] += (lines[last()] ? ' ' : '') + word; continue; }
    if (lines[last()]) lines.push('');
    while (width(word) > max) { let part = ''; for (const c of word) { if (width(part + c) > max) break; part += c; } lines[last()] = part; lines.push(''); word = word.slice(part.length); }
    lines[last()] = word;
  }
  return lines;
}

/** One screen of character cells. Everything is drawn here first, then sent as text. */
interface Cell { ch: string; fg: RGB; bg: RGB; bold: boolean }
export class Grid {
  readonly cells: Cell[][];
  readonly cols: number; readonly rows: number;
  constructor(cols: number, rows: number, paper: RGB, ink: RGB) {
    this.cols = cols; this.rows = rows;
    this.cells = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ ch: ' ', fg: ink, bg: paper, bold: false })));
  }
  fill(y: number, x0: number, x1: number, color: RGB) { for (let x = Math.max(0, x0); x < Math.min(this.cols, x1); x++) { const c = this.cells[y]?.[x]; if (c) { c.bg = color; c.ch = ' '; } } }
  /** Writes text over whatever is there and keeps its background. */
  text(x: number, y: number, s: string, color: RGB, bold = false) {
    const row = this.cells[y]; if (!row) return;
    for (const ch of s) {
      const w = charWidth(ch); if (!w) { const prev = row[x - 1]; if (prev) prev.ch += ch; continue; }
      if (x + w > this.cols) return;
      if (x >= 0) { const c = row[x]!; c.ch = ch; c.fg = color; c.bold = bold; if (w === 2) row[x + 1]!.ch = ''; }
      x += w;
    }
  }
  lines(): string[] {
    return this.cells.map(row => {
      let out = '', f = '', b = '', bold = false;
      for (const c of row) {
        if (c.ch === '') continue;
        const nf = fg(c.fg), nb = bg(c.bg);
        if (c.bold !== bold) { out += c.bold ? '\x1b[1m' : '\x1b[22m'; bold = c.bold; }
        if (nb !== b) { out += nb; b = nb; }
        if (nf !== f && c.ch !== ' ') { out += nf; f = nf; }
        out += c.ch;
      }
      return out + RESET;
    });
  }
}
