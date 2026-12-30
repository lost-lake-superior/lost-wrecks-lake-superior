import { getCollection, type CollectionEntry } from 'astro:content';
import { basePath, site } from '../site.mjs';

export type Story = CollectionEntry<'stories'>;

/** True for `npm run dev` and `npm run build:preview`: shows held and scheduled stories, with labels. */
export const showAll = import.meta.env.DEV || process.env.STORIES === 'all';

const iso = (d: Date) => d.toISOString().slice(0, 10);
// TODAY=2027-01-04 npm run build lets you check what a future day's build will contain.
const today = () => process.env.TODAY || new Intl.DateTimeFormat('en-CA', { timeZone: site.timeZone }).format(new Date());

const published = (s: Story) => !s.filePath?.includes('/upcoming/');
export const isLive = (s: Story) => published(s) && s.data.status === 'ready' && iso(s.data.publish) <= today();
export const longDate = (d: Date) => new Intl.DateTimeFormat('en-CA', { dateStyle: 'long', timeZone: 'UTC' }).format(d);
export const label = (s: Story) =>
  s.data.status !== 'ready' ? (s.data.status === 'hold' ? 'On hold' : 'Draft') : isLive(s) ? null : published(s) ? `Goes live ${longDate(s.data.publish)}` : 'Not published yet';

const northward = (a: Story, b: Story) => (a.data.map.lat ?? 90) - (b.data.map.lat ?? 90);

/** Stories readers can open, south to north. */
export const readable = async () => (await getCollection('stories')).filter((s) => showAll || isLive(s)).sort(northward);
/** Stories with a posting kit: anything ready, even before its date, so the reel can be filmed early. */
export const withKit = async () => (await getCollection('stories')).filter((s) => showAll || (published(s) && s.data.status === 'ready')).sort(northward);

/** Turns '/about/' into a link that works wherever the site is hosted. */
export const href = (path: string) => basePath + path;
export const storyPath = (s: Story) => href(`/stories/${s.id}/`);
export const storyUrl = (s: Story, source?: string) => `${site.url}/stories/${s.id}/${source ? `?utm_source=${source}` : ''}`;
export const year = (s: Story) => s.data.date.getUTCFullYear();
