// Draws the images in the README. Runs on Node 24 with no dependencies: node scripts/render.ts
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { apps, getContributions, links, ping, type App, type Day, type Status } from './data.ts';
import { gradient, measure, svg, text, themes, wrap, type Theme } from './svg.ts';

const token = process.env.GITHUB_TOKEN;
const out = new URL('../dist/', import.meta.url);
mkdirSync(out, { recursive: true });

const month = (date: string) => new Date(date).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

function hero(t: Theme, total: number, days: Day[]) {
  const [w, h, pad, base] = [840, 456, 36, 408];
  const step = (w - pad * 2) / days.length;
  const max = Math.max(1, ...days.map((d) => d.count));

  const bars = days.map(({ count }, i) => {
    const height = count ? 6 + 104 * Math.sqrt(count / max) : 1.5;
    const x = pad + i * step;
    return `<rect x="${x.toFixed(1)}" y="${(base - height).toFixed(1)}" width="${(step - 0.5).toFixed(2)}" height="${height.toFixed(1)}" fill="${count ? 'url(#g)' : t.line}" style="animation-delay:${(i * 3.2).toFixed(0)}ms"/>`;
  }).join('');

  const ticks = days.map(({ date }, i) => (date.endsWith('-01') && i > 12 && i < days.length - 8
    ? text(month(date), pad + i * step, base + 20, { size: 10.5, fill: t.muted }) : '')).join('');

  const corner = (x: number, y: number, dx: number, dy: number) => `<path d="M${x + dx} ${y}H${x}V${y + dy}" fill="none" stroke="${t.blue}"/>`;
  const corners = corner(12, 12, 14, 14) + corner(w - 12, 12, -14, 14) + corner(12, h - 12, 14, -14) + corner(w - 12, h - 12, -14, -14);
  const count = `${total.toLocaleString('en-US')} contributions`;

  return svg(w, h, `John Rocha, senior full stack developer. ${count} in the last year.`,
    gradient(t, pad, w - pad)
    + `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${t.bg}" stroke="${t.line}"/>${corners}`
    + text('JOHN ROCHA', pad - 7, 202, { font: 'display', size: 205, fill: 'url(#g)' })
    + text('Senior full stack developer', pad, 244, { font: 'sans', size: 21, fill: t.text })
    + text(count, w - pad, 242, { size: 13, fill: t.text, anchor: 'end' })
    + text('one bar per day, square-root scale', w - pad, 262, { size: 11, fill: t.muted, anchor: 'end' })
    + `<g class="b">${bars}</g>${ticks}`,
    `.b rect{transform-box:fill-box;transform-origin:bottom;animation:rise .7s cubic-bezier(.16,1,.3,1) backwards}@keyframes rise{from{transform:scaleY(0)}}`);
}

function card(t: Theme, app: App, status: Status | null) {
  const [w, h, pad, gap] = [410, 156, 22, 8]; // The gap keeps stacked cards apart in the README.
  const up = status !== null && status.code < 400;
  const color = up ? t.ok : t.bad;
  const label = status ? `${status.code} · ${status.ms} ms` : 'no response';
  const labelWidth = measure(label, { size: 11.5 });
  const lines = wrap(app.summary, w - pad * 2, { font: 'sans', size: 14.5 });

  return svg(w, h + gap, `${app.name}: ${app.summary} Last check: ${label}.`,
    `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${t.panel}" stroke="${t.line}"/>`
    + text(app.name.toUpperCase(), pad - 1, 49, { font: 'display', size: 34, fill: t.text })
    + `<circle class="${up ? 'p' : ''}" cx="${w - pad - labelWidth - 11}" cy="37" r="3.5" fill="${color}"/>`
    + text(label, w - pad, 41, { size: 11.5, fill: t.muted, anchor: 'end' })
    + lines.map((line, i) => text(line, pad, 78 + i * 20, { font: 'sans', size: 14.5, fill: t.text })).join('')
    + text(app.stack, pad, h - 21, { size: 11.5, fill: t.blue }),
    `.p{animation:pulse 2.4s ease-in-out infinite}@keyframes pulse{50%{opacity:.35}}`);
}

function button(t: Theme, link: (typeof links)[number], index: number) {
  const [w, h, gap] = [164, 54, 8];
  const color = [t.blue, t.violet, t.violet, t.pink][index];
  return svg(w, h + gap, `${link.name}: ${link.detail}`,
    `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${t.panel}" stroke="${t.line}"/>`
    + `<path transform="translate(14 17)" d="${link.icon}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`
    + text(link.name, 45, 25, { font: 'sans', size: 14.5, fill: t.text })
    + text(link.detail, 45, 41, { font: 'sans', size: 11, fill: t.muted }));
}

function pipeline(t: Theme) {
  const [w, h, y] = [840, 132, 52];
  const steps = [['push', 'main'], ['test', 'api + web'], ['scan', 'trivy, source'], ['build', 'docker'], ['scan', 'trivy, images'], ['approve', 'me, by hand'], ['deploy', 'k3s on my VPS']];
  const x = (i: number) => 66 + (i * (w - 132)) / (steps.length - 1);
  const length = x(steps.length - 1) - x(0);

  // The dot moves one stop at a time and waits longest at "approve".
  const stops: [percent: number, step: number][] = [[0, 0], [5, 0], [11, 1], [16, 1], [22, 2], [27, 2], [33, 3], [38, 3], [44, 4], [49, 4], [55, 5], [80, 5], [87, 6], [100, 6]];
  const travel = stops.map(([p, i]) => `${p}%{transform:translateX(${((length * i) / (steps.length - 1)).toFixed(1)}px)}`).join('');
  const fill = stops.map(([p, i]) => `${p}%{transform:scaleX(${(i / (steps.length - 1)).toFixed(4)})}`).join('');

  return svg(w, h, 'Deploy pipeline: push, test, scan source, build, scan images, manual approval, deploy to k3s.',
    gradient(t, x(0), x(steps.length - 1))
    + `<rect x=".5" y=".5" width="${w - 1}" height="${h - 1}" rx="10" fill="${t.panel}" stroke="${t.line}"/>`
    + `<path d="M${x(0)} ${y}H${x(steps.length - 1)}" stroke="${t.line}" stroke-width="2"/>`
    + `<rect class="f" x="${x(0)}" y="${y - 1}" width="${length}" height="2" fill="url(#g)"/>`
    + steps.map(([name, detail], i) =>
      `<circle cx="${x(i)}" cy="${y}" r="6" fill="${t.panel}" stroke="${i === 5 ? t.pink : t.dim}" stroke-width="2"/>`
      + text(name, x(i), y + 32, { size: 14, fill: t.text, anchor: 'middle' })
      + text(detail, x(i), y + 50, { size: 11, fill: t.muted, anchor: 'middle' })).join('')
    + `<circle class="d" cx="${x(0)}" cy="${y}" r="5" fill="${t.text}"/>`,
    `.d{animation:go 9s ease-in-out infinite}.f{transform-origin:${x(0)}px 0;animation:fill 9s ease-in-out infinite}@keyframes go{${travel}}@keyframes fill{${fill}}`);
}

const { total, days } = await getContributions(token);
const sample = token ? null : JSON.parse(readFileSync(new URL('../data/sample.json', import.meta.url), 'utf8')).status;
const statuses = await Promise.all(apps.map((app) => sample ? sample[app.slug] ?? null : ping(app.check)));

for (const [name, theme] of Object.entries(themes)) {
  const save = (file: string, content: string) => writeFileSync(new URL(`${file}-${name}.svg`, out), content);
  save('hero', hero(theme, total, days));
  save('pipeline', pipeline(theme));
  links.forEach((link, i) => save(`link-${link.slug}`, button(theme, link, i)));
  apps.forEach((app, i) => save(app.slug, card(theme, app, statuses[i])));
}
console.log(`${total} contributions`, Object.fromEntries(apps.map((app, i) => [app.slug, statuses[i]])));
