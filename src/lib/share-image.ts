import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { publicDir } from 'astro:config/server';

// The picture shown when a link to the site is shared. Previews can't show
// SVG, so this has to be a PNG or JPG, ideally 1200 x 630.
export const DEFAULT_SHARE_IMAGE = '/share/default.png';

/**
 * A post's share picture, first match wins:
 *   1. public/share/<post id>.png, for example public/share/post13-roblox-watch-the-hours.png
 *   2. the first PNG or JPG from public/ that the post shows
 *   3. the site's default picture
 */
export function shareImage(id: string, body: string | undefined): string {
  const own = `share/${id}.png`;
  if (existsSync(fileURLToPath(publicDir) + own)) return `/${own}`;
  return /!\[[^\]]*\]\((\/(?!\/)[^)\s?]+\.(?:png|jpe?g))(?:\?[^)]*)?\)/i.exec(body ?? '')?.[1] ?? DEFAULT_SHARE_IMAGE;
}
