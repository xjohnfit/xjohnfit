import { readFileSync } from 'node:fs';

export const LOGIN = 'xjohnfit';

export type Day = { date: string; count: number };
export type App = { slug: string; name: string; summary: string; stack: string; check: string };
export type Status = { code: number; ms: number };

export const apps: App[] = [
  { slug: 'applyze', name: 'Applyze', check: 'https://applyze.pro/',
    summary: 'Tailors your resume to a job, using only what you have really done.',
    stack: 'React Router · Express · MongoDB · Claude' },
  { slug: 'fitverse', name: 'FitVerse', check: 'https://fitverse.codewithxjohn.com/',
    summary: 'Workouts, meals and chat with friends. One API behind web and iOS.',
    stack: 'React · Expo · Express · Socket.IO' },
  { slug: 'tripledger', name: 'TripLedger', check: 'https://tripledger.codewithxjohn.com/',
    summary: 'Shows ride-share drivers what they kept this week after expenses.',
    stack: 'Python · FastAPI · Postgres · React' },
  { slug: 'loopa', name: 'Loopa Pro', check: 'https://api.loopa.codewithxjohn.com/api/health',
    summary: 'Daily planner for iPhone that keeps routines and one-off tasks apart.',
    stack: 'Expo · Express · Postgres' },
  { slug: 'upscale-banking', name: 'Upscale Banking', check: 'https://upscalebanking.codewithxjohn.com/',
    summary: 'Banking demo: link accounts with Plaid, move money through Dwolla.',
    stack: 'Next.js · Appwrite · Plaid · Dwolla' },
  { slug: 'streamify', name: 'Streamify', check: 'https://streamify.codewithxjohn.com/',
    summary: 'Music streaming where you can see what your friends are playing.',
    stack: 'React · Express · MongoDB · Socket.IO' },
];

// Icons are outlines on a 20 by 20 grid.
export const links = [
  { slug: 'portfolio', name: 'Portfolio', detail: 'codewithxjohn.com', icon: 'M7 5L2 10L7 15M13 5L18 10L13 15' },
  { slug: 'linkedin', name: 'LinkedIn', detail: 'in/xjohnfit', icon: 'M10 9.5A3.5 3.5 0 1 0 10 2.5A3.5 3.5 0 1 0 10 9.5M3 18C3 14.5 6 12.5 10 12.5S17 14.5 17 18' },
  { slug: 'youtube', name: 'YouTube', detail: '@xjohnfitcodes', icon: 'M5 3L17 10L5 17Z' },
  { slug: 'email', name: 'Email me', detail: 'replies in 24 hours', icon: 'M2 4H18V16H2ZM2 5L10 11L18 5' },
];

/** The same numbers GitHub shows on the profile. Without a token, uses the committed sample. */
export async function getContributions(token?: string): Promise<{ total: number; days: Day[] }> {
  if (!token) return JSON.parse(readFileSync(new URL('../data/sample.json', import.meta.url), 'utf8')).contributions;

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: `query($login: String!) { user(login: $login) { contributionsCollection { contributionCalendar {
        totalContributions weeks { contributionDays { date contributionCount } } } } } }`,
      variables: { login: LOGIN },
    }),
  });
  const { data, errors } = await response.json();
  if (!response.ok || errors) throw new Error(`GitHub API: ${response.status} ${JSON.stringify(errors)}`);

  const calendar = data.user.contributionsCollection.contributionCalendar;
  const days = calendar.weeks.flatMap((week: { contributionDays: { date: string; contributionCount: number }[] }) =>
    week.contributionDays.map((day) => ({ date: day.date, count: day.contributionCount })));
  return { total: calendar.totalContributions, days };
}

/** Time to first response. Returns null if the app doesn't answer after a retry. */
export async function ping(url: string): Promise<Status | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const start = performance.now();
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      const ms = Math.round(performance.now() - start);
      await response.body?.cancel();
      if (response.ok || attempt === 1) return { code: response.status, ms };
    } catch {
      // Try once more before calling it down.
    }
  }
  return null;
}
