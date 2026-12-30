import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { basePath, site } from './src/site.mjs';

export default defineConfig({
  site: new URL(site.url).origin,
  base: basePath || '/',
  output: 'static',
  trailingSlash: 'always',
  outDir: process.env.STORIES === 'all' ? './dist-preview' : './dist',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  integrations: [sitemap({ filter: (page) => !page.includes('/kit/') })],
});
