import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    // Series name and part, shown as a line under the headline.
    series: z.string().optional(),
    date: z.coerce.date(),
    category: z.array(z.string()).optional(),
    excerpt: z.string().optional(),
    words: z.coerce.number().optional(),
    draft: z.boolean().default(false),
  }),
});

const games = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/games' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    platform: z.string(),
    status: z.string(),
    started: z.coerce.date(),
    order: z.number().default(100),
    link: z.string().url().optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts, games };
