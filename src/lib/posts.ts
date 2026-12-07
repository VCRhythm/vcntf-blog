import { getCollection } from 'astro:content';

// Drafts (`draft: true` in frontmatter) are hidden from production builds
// (and therefore from ./deploy.sh) but still visible under `astro dev`.
export async function getPosts() {
  return getCollection('posts', ({ data }) => import.meta.env.DEV || !data.draft);
}

export async function getSortedPosts() {
  return (await getPosts()).sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

// A frontmatter date such as "2026-12-07" is read as midnight UTC, so it is
// shown in UTC as well. Shown in the machine's local time, it prints a day
// early wherever local time is behind UTC, as it is on the East Coast.
const DATE = {
  long: new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }),
  short: new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }),
};

/** Formats a post's date as written: "December 7, 2026", or "Dec 7, 2026" for lists. */
export function formatDate(date: Date, month: 'long' | 'short' = 'short') {
  return DATE[month].format(date);
}
