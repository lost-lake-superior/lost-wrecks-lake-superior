// Everything about the site that isn't a story lives here.
export const site = {
  name: 'North of Pancake', // working name
  tagline: 'True stories from the east shore of Lake Superior, starting with shipwrecks.',
  // The full public address, with no slash at the end. Change it here if you get a domain.
  url: 'https://lost-lake-superior.github.io/lost-wrecks-lake-superior',
  email: 'lost.lake.superior@gmail.com',
  // Add an account when it exists, like { name: 'Facebook', url: 'https://...' }. It then shows on /links/.
  social: [],
  motel: { name: 'Sawpit Bay Motel & Cabins', url: 'https://visit-sawpit-bay.com/', lat: 46.96809202859857, lon: -84.75010070703723 },
  timeZone: 'America/Toronto',
};
/** The part of the address after the host: '/lost-wrecks-lake-superior', or '' on a domain of its own. */
export const basePath = new URL(site.url).pathname.replace(/\/$/, '');
