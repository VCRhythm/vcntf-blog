// Search and link-preview settings, and the helpers that build each page's
// head tags. No Astro imports here, so the helpers can be run on their own.
import { SITE_URL } from './newsletter';

export const SITE = {
  name: 'VCNTF',
  // Homepage <title>. Search results cut titles off at about 60 characters.
  homeTitle: 'VCNTF: Games Business and Economics by Tristan Hardy',
  // Homepage description, shown under the title in search results.
  homeDescription:
    'Tristan Hardy, former product director on Fortnite at Epic Games, writes about the games business, Roblox, interest rates and inflation.',
};

export const AUTHOR = {
  name: 'Tristan Hardy',
  path: '/about/',
  image: '/author.jpg',
  // Profile pages that are yours, such as LinkedIn or X. Search engines use
  // them to connect the author to those profiles. Left out while empty.
  sameAs: [] as string[],
};

/** Absolute address of a page or file on the site. */
export const absolute = (path: string) => new URL(path, SITE_URL).href;

/** Markdown to plain text, enough for a one or two sentence description. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, ' ') // code and diagrams
    .replace(/<details[\s\S]*?<\/details>/gi, ' ') // data tables under charts
    .replace(/!\[\[[^\]]*\]\]/g, ' ') // Obsidian image embeds
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ') // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1') // links keep their text
    .replace(/<[^>]+>/g, ' ')
    .replace(/^\s*(#{1,6}\s.*|\|.*|[-*_]{3,})$/gm, ' ') // headings, tables, rules
    .replace(/^\s*(?:[-*+]|\d+\\?\.|>)\s+/gm, '')
    .replace(/(\*\*|__|\*|`)/g, '')
    .replace(/\\([^\w\s])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Shortens text to `max` characters, at a sentence end when one is close, else at a word. */
export function shorten(text: string, max = 160): string {
  if (text.length <= max) return text;
  const head = text.slice(0, max);
  const sentence = /^[\s\S]*[.?!](?=\s)/.exec(text.slice(0, max + 1))?.[0];
  if (sentence && sentence.length >= max * 0.7) return sentence;
  return head.slice(0, max - 1).replace(/\s+\S*$/, '').replace(/[,;:.\s]+$/, '') + '…';
}

/**
 * A post's description: its excerpt, or, when that is missing or only a few
 * words, the excerpt followed by the opening of the post.
 */
export function describePost(excerpt: string | undefined, body: string | undefined): string {
  const lead = plainText(excerpt ?? '');
  if (lead.length >= 70) return shorten(lead);
  const opening = plainText(body ?? '');
  const joined = lead ? `${/[.?!…]$/.test(lead) ? lead : `${lead}.`} ${opening}` : opening;
  return shorten(joined.trim());
}

const person = () => ({
  '@type': 'Person',
  '@id': `${absolute(AUTHOR.path)}#person`,
  name: AUTHOR.name,
  url: absolute(AUTHOR.path),
  image: absolute(AUTHOR.image),
  ...(AUTHOR.sameAs.length > 0 && { sameAs: AUTHOR.sameAs }),
});

/** Structured data for the homepage. */
export const homeData = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: SITE.name,
  url: absolute('/'),
  description: SITE.homeDescription,
  inLanguage: 'en',
  author: person(),
});

/** Structured data for the About page. */
export const aboutData = () => ({
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  url: absolute(AUTHOR.path),
  mainEntity: person(),
});

/** Structured data for a post. The headline is always the post's own title. */
export const postData = (post: { title: string; description: string; path: string; date: Date; image: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: post.title,
  description: post.description,
  url: absolute(post.path),
  mainEntityOfPage: absolute(post.path),
  datePublished: post.date.toISOString(),
  image: absolute(post.image),
  inLanguage: 'en',
  author: person(),
  publisher: person(),
});

/** JSON that is safe inside a <script> tag. */
export const scriptJson = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c');

/**
 * Up to `count` posts to read next: the ones that share the most categories,
 * then the ones closest in date.
 */
export function relatedPosts<P extends { id: string; data: { date: Date; category?: string[] } }>(
  post: P, posts: P[], skip: string[], count = 3,
): P[] {
  const own = new Set(post.data.category ?? []);
  const shared = (p: P) => (p.data.category ?? []).filter((c) => own.has(c)).length;
  const distance = (p: P) => Math.abs(p.data.date.valueOf() - post.data.date.valueOf());
  return posts
    .filter((p) => p.id !== post.id && !skip.includes(p.id) && shared(p) > 0)
    .sort((a, b) => shared(b) - shared(a) || distance(a) - distance(b))
    .slice(0, count);
}
