import { getSortedPosts } from '../lib/posts';
import { SITE_URL } from '../lib/newsletter';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// RSS feed of every published post, newest first. Hand-written so the
// site needs no extra package.
export async function GET() {
  const posts = await getSortedPosts();
  const items = posts
    .filter((p) => !p.data.draft)
    .map((p) => {
      const url = `${SITE_URL}/posts/${p.id}/`;
      const description = [p.data.series, p.data.excerpt].filter(Boolean).join(': ');
      return [
        '<item>',
        `<title>${esc(p.data.title)}</title>`,
        `<link>${url}</link>`,
        `<guid isPermaLink="true">${url}</guid>`,
        `<pubDate>${p.data.date.toUTCString()}</pubDate>`,
        description ? `<description>${esc(description)}</description>` : '',
        '</item>',
      ].join('');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>VCNTF</title>
<link>${SITE_URL}/</link>
<atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
<description>Writing on games, product and the economy.</description>
<language>en-us</language>
${items}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
