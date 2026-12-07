import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
// Resolved by Astro itself, so the folder is found in dev and in a build alike.
import { publicDir } from 'astro:config/server';

// An SVG loaded through <img> cannot see the page's theme, so it would keep
// its light colors on the dark theme. Charts under public/charts/ are
// therefore written into the page instead, where they use the theme's colors.
const CHARTS_DIR = fileURLToPath(publicDir) + 'charts' + sep;

async function readChart(tag: string): Promise<string | undefined> {
  const src = /\bsrc="([^"]*)"/.exec(tag)?.[1];
  if (!src?.startsWith('/charts/') || !src.endsWith('.svg')) return undefined;

  const file = resolve(CHARTS_DIR, src.slice('/charts/'.length));
  if (!file.startsWith(CHARTS_DIR)) return undefined; // stay inside public/charts/
  try {
    return (await readFile(file, 'utf8')).trim();
  } catch {
    console.warn(`[charts] Could not read ${src}. It stays an image.`);
    return undefined;
  }
}

/**
 * Replaces a post's chart images with inline SVG. Returns the new HTML, or
 * undefined when the post has no charts and needs no change.
 */
export async function inlineCharts(html: string | undefined): Promise<string | undefined> {
  if (!html?.includes('/charts/')) return undefined;

  let out = html;
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    const svg = await readChart(tag);
    if (!svg) continue;
    // An image on its own line sits inside a <p>, which cannot hold a <figure>.
    out = out.replaceAll(`<p>${tag}</p>`, `<figure class="chart">${svg}</figure>`)
      .replaceAll(tag, `<span class="chart">${svg}</span>`);
  }
  return out === html ? undefined : out;
}
