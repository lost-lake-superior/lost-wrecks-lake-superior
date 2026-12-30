import rss from '@astrojs/rss';
import { readable, storyUrl, byline } from '../lib/stories';
import { smart } from '../lib/text';
import { site } from '../site.mjs';
export async function GET() {
  const stories = (await readable()).sort((a, b) => b.data.publish.getTime() - a.data.publish.getTime());
  return rss({ title: site.name, description: site.tagline, site: site.url + '/', customData: '<language>en-ca</language>',
    items: stories.map((s) => ({ title: smart(`${s.data.title}. ${byline(s)}`), categories: [s.data.series], description: smart(s.data.summary), link: storyUrl(s), pubDate: s.data.publish })) });
}
