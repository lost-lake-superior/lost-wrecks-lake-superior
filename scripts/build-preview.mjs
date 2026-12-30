// Builds everything, including held and scheduled stories, into dist-preview/. Never deploy that folder.
process.env.STORIES = 'all';
const { build } = await import('astro');
await build({});
