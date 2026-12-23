import { getCollection } from 'astro:content';
import { getSortedPosts } from '../lib/posts';
import { absolute } from '../lib/seo';

// Sitemap of every published page. Hand-written, like the RSS feed, so the
// site needs no extra package. Drafts stay out. A new page under src/pages/
// needs its address added to `pages`.
export async function GET() {
  const posts = (await getSortedPosts()).filter((p) => !p.data.draft);
  const games = await getCollection('games', ({ data }) => !data.draft);
  const pages = ['/', '/posts/', '/games/', '/consulting/', '/about/'];

  const urls = [
    ...pages.map((path) => `<url><loc>${absolute(path)}</loc></url>`),
    ...posts.map((p) => `<url><loc>${absolute(`/posts/${p.id}/`)}</loc><lastmod>${p.data.date.toISOString().slice(0, 10)}</lastmod></url>`),
    ...games.map((g) => `<url><loc>${absolute(`/games/${g.id}/`)}</loc></url>`),
  ].join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
