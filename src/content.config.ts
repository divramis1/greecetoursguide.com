import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    title: z.string(),
    seoTitle: z.string().max(65).optional(), // <title> tag; the H1 is always title
    keyword: z.string(), // target query; must appear in the meta description and in both image alts
    description: z.string().min(110).max(160),
    // Koray topical map position: the homepage is the root document, tour pages are spokes
    role: z.enum(['root', 'spoke', 'outer', 'hub']).default('spoke'), // hub = one area's category page
    match: z.string().optional(), // hub only: list tours whose slug contains this, instead of the whole destination
    destination: z.string().optional(), // destination slug from src/data/topical-map.json
    draft: z.boolean().default(false),
    video: z.object({ id: z.string(), title: z.string() }).optional(), // YouTube embed after the 3rd paragraph
    map: z.object({ q: z.string(), z: z.number().default(10), label: z.string() }).optional(), // map embed 3 paragraphs after the video
    hero: z.object({ src: z.string(), alt: z.string().min(20), width: z.number().default(1100), height: z.number().default(578) }).optional(),
    inline: z.object({ src: z.string(), alt: z.string().min(20), width: z.number(), height: z.number(), section: z.number().default(3) }).optional(),
    // GYG pool: grids = 4 distinct on-topic ids each, avail = single-id availability widgets
    gyg: z
      .object({
        grids: z.array(z.array(z.union([z.string(), z.number()])).length(4)).default([]),
        avail: z.array(z.union([z.string(), z.number()])).default([]),
      })
      .default({ grids: [], avail: [] }),
  }).superRefine((d, ctx) => {
    if (d.draft) return;
    const k = d.keyword.toLowerCase();
    if (!d.hero) ctx.addIssue({ code: 'custom', message: 'hero image required (2 images per page: hero + inline)' });
    if (!d.inline) ctx.addIssue({ code: 'custom', message: 'inline image required (2 images per page: hero + inline)' });
    if (d.hero && !d.hero.alt.toLowerCase().includes(k)) ctx.addIssue({ code: 'custom', message: 'hero alt must contain the keyword' });
    if (d.inline && !d.inline.alt.toLowerCase().includes(k)) ctx.addIssue({ code: 'custom', message: 'inline alt must contain the keyword' });
    if (!d.description.toLowerCase().includes(k)) ctx.addIssue({ code: 'custom', message: 'meta description must contain the keyword' });
    if (d.hero && d.inline && d.hero.src === d.inline.src) ctx.addIssue({ code: 'custom', message: 'hero and inline must be two different pictures' });
  }),
});

export const collections = { pages };
