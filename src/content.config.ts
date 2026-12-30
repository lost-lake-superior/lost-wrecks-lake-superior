import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { SERIES } from './series.mjs';

const stories = defineCollection({
  loader: glob({
    // stories/ is published and public. upcoming/ is ignored by git and only shows in local previews.
    pattern: ['stories/*.md', 'upcoming/*.md'], base: './src/content',
    generateId: ({ entry }) => entry.replace(/^.*\//, '').replace(/\.md$/, ''),
  }),
  schema: z.object({
    slug: z.string().optional(),
    title: z.string(),
    series: z.enum(SERIES as [string, ...string[]]),
    // Only for stories about a ship.
    ship: z.string().optional(),
    type: z.string().optional(),
    // When it happened. Leave it out if the story isn't about one day.
    date: z.coerce.date().optional(),
    place: z.string(),
    map: z.object({
      lat: z.number().nullable(),
      lon: z.number().nullable(),
      precision: z.enum(['exact', 'approximate', 'area']),
      note: z.string().optional(),
      source: z.string().optional(), // where the position came from, if it isn't in the story's own sources
    }),
    // Leave these out if they don't apply. null means nobody recorded it, and the page says so.
    aboard: z.number().nullable().optional(),
    lost: z.number().nullable().optional(),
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
