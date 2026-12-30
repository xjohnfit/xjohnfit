// Text is drawn as vector outlines because GitHub blocks web fonts inside README images.
import { readFileSync } from 'node:fs';

type Font = { upm: number; glyphs: Record<string, [width: number, path: string]> };
export type FontName = 'display' | 'sans' | 'mono';

const fonts: Record<FontName, Font> = JSON.parse(
  readFileSync(new URL('./glyphs.json', import.meta.url), 'utf8'),
);

export const themes = {
  dark: {
    bg: '#020618', panel: '#070d20', line: '#1d293d', text: '#f1f5f9', muted: '#90a1b9',
    dim: '#45556c', blue: '#51a2ff', violet: '#a684ff', pink: '#fb64b6', ok: '#00d492', bad: '#ffb900',
  },
  light: {
    bg: '#f8fafc', panel: '#ffffff', line: '#cad5e2', text: '#0f172b', muted: '#45556c',
    dim: '#90a1b9', blue: '#155dfc', violet: '#7f22fe', pink: '#e60076', ok: '#009966', bad: '#bb4d00',
  },
} as const;
export type Theme = (typeof themes)[keyof typeof themes];

type TextOptions = { font?: FontName; size: number; fill: string; tracking?: number; anchor?: 'start' | 'end' | 'middle' };

export function measure(value: string, { font = 'mono', size, tracking = 0 }: Pick<TextOptions, 'font' | 'size' | 'tracking'>) {
  const { upm, glyphs } = fonts[font];
  return [...value].reduce((x, ch) => x + (glyph(glyphs, ch)[0] * size) / upm + tracking, -tracking);
}

function glyph(glyphs: Font['glyphs'], ch: string) {
  const found = glyphs[ch];
  if (!found) throw new Error(`No outline for "${ch}". Add it to glyphs.json.`);
  return found;
}

/** Draws text as one path, with y as the baseline. */
export function text(value: string, x: number, y: number, options: TextOptions) {
  const { font = 'mono', size, fill, tracking = 0, anchor = 'start' } = options;
  const { upm, glyphs } = fonts[font];
  const scale = size / upm;
  const width = measure(value, options);
  let penX = anchor === 'end' ? x - width : anchor === 'middle' ? x - width / 2 : x;
  let d = '';
  for (const ch of value) {
    const [advance, path] = glyph(glyphs, ch);
    d += place(path, penX, y, scale);
    penX += advance * scale + tracking;
  }
  return `<path fill="${fill}" d="${d}"/>`;
}

/** Moves an outline from font units (y up) to SVG units (y down). */
function place(path: string, dx: number, dy: number, scale: number) {
  return path.replace(/([MLHVQCZ])([^MLHVQCZ]*)/g, (_, command: string, args: string) => {
    const numbers = args.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
    const moved = numbers.map((n, i) => {
      const vertical = command === 'V' || (command !== 'H' && i % 2 === 1);
      return (vertical ? dy - n * scale : dx + n * scale).toFixed(1);
    });
    return command + moved.join(' ');
  });
}

export function wrap(value: string, maxWidth: number, options: Pick<TextOptions, 'font' | 'size'>) {
  const lines: string[] = [];
  for (const word of value.split(' ')) {
    const candidate = lines.length ? `${lines.at(-1)} ${word}` : word;
    if (lines.length && measure(candidate, options) <= maxWidth) lines[lines.length - 1] = candidate;
    else lines.push(word);
  }
  return lines;
}

export function svg(width: number, height: number, title: string, body: string, css = '') {
  const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img"><title>${safe}</title><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>${body}</svg>\n`;
}

export const gradient = (t: Theme, x1: number, x2: number) =>
  `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="${x1}" y1="0" x2="${x2}" y2="0"><stop stop-color="${t.blue}"/><stop offset=".55" stop-color="${t.violet}"/><stop offset="1" stop-color="${t.pink}"/></linearGradient></defs>`;
