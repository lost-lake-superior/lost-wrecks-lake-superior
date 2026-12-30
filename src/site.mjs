// Everything about the site that isn't a story lives here.
export const site = {
  name: 'North of Pancake', // working name
  tagline: 'True stories from the east shore of Lake Superior, starting with shipwrecks.',
  // Set SITE_URL when the domain is chosen. The ".example" address can never be a real site,
  // so a link that still shows it is a link that isn't ready to post.
  url: (process.env.SITE_URL || 'https://north-of-pancake.example').replace(/\/$/, ''),
  email: 'lost.lake.superior@gmail.com',
  family: 'McCormack family',
  motel: { name: 'Sawpit Bay Motel & Cabins', url: 'https://visit-sawpit-bay.com/', lat: 46.96809202859857, lon: -84.75010070703723 },
  timeZone: 'America/Toronto',
};
export const urlIsPlaceholder = site.url.endsWith('.example');
