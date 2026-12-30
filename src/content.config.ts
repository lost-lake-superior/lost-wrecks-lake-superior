import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const stories = defineCollection({
  loader: glob({ pattern: '**/[^_]*.md', base: './src/content/stories' }),
  schema: z.object({
    slug: z.string().optional(),
    title: z.string(),
    ship: z.string(),
    type: z.string(),
    date: z.coerce.date(),
    place: z.string(),
    map: z.object({
      lat: z.number().nullable(),
      lon: z.number().nullable(),
      precision: z.enum(['exact', 'approximate', 'area']),
      note: z.string().optional(),
    }),
    aboard: z.number().nullable(),
    lost: z.number().nullable(),
    summary: z.string(),
    status: z.enum(['draft', 'ready', 'hold']),
    hold_reason: z.string().optional(),
    // The day the story goes live. Before that it is left out of the public build.
    publish: z.coerce.date(),
    motelLine: z.boolean().default(true),
    facebook: z.string(),
    instagram: z.string(),
    tiktok: z.string(),
    reel: z.object({
      seconds: z.number(),
      note: z.string().optional(),
      shots: z.array(z.object({ time: z.string(), shot: z.string(), say: z.string(), screen: z.string() })).min(1),
    }),
    howWeKnow: z.array(z.object({ label: z.string(), text: z.string() })).min(1),
    // Word-for-word passages from the story, used on the Instagram slides.
    carousel: z.array(z.string()).min(3).max(5),
    video: z.object({ src: z.string(), poster: z.string(), captions: z.string() }).optional(),
  }),
});

export const collections = { stories };
