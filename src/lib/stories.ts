import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../site.mjs';

export type Story = CollectionEntry<'stories'>;

/** True for `npm run dev` and `npm run build:preview`: shows held and scheduled stories, with labels. */
export const showAll = import.meta.env.DEV || process.env.STORIES === 'all';

const iso = (d: Date) => d.toISOString().slice(0, 10);
// TODAY=2027-01-04 npm run build lets you check what a future day's build will contain.
const today = () => process.env.TODAY || new Intl.DateTimeFormat('en-CA', { timeZone: site.timeZone }).format(new Date());

export const isLive = (s: Story) => s.data.status === 'ready' && iso(s.data.publish) <= today();
export const longDate = (d: Date) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'UTC' }).format(d);
export const label = (s: Story) =>
  s.data.status !== 'ready' ? (s.data.status === 'hold' ? 'On hold' : 'Draft') : isLive(s) ? null : `Goes live ${longDate(s.data.publish)}`;

const northward = (a: Story, b: Story) => (a.data.map.lat ?? 90) - (b.data.map.lat ?? 90);

/** Stories readers can open, south to north. */
export const readable = async () => (await getCollection('stories')).filter((s) => showAll || isLive(s)).sort(northward);
/** Stories with a posting kit: anything ready, even before its date, so the reel can be filmed early. */
export const withKit = async () => (await getCollection('stories')).filter((s) => showAll || s.data.status === 'ready').sort(northward);

export const storyPath = (s: Story) => `/stories/${s.id}/`;
export const storyUrl = (s: Story, source?: string) => `${site.url}${storyPath(s)}${source ? `?utm_source=${source}` : ''}`;
export const year = (s: Story) => s.data.date.getUTCFullYear();
