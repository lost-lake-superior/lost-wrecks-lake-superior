import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { site } from './src/site.mjs';

export default defineConfig({
  site: site.url,
  output: 'static',
  trailingSlash: 'always',
  outDir: process.env.STORIES === 'all' ? './dist-preview' : './dist',
  build: { inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  integrations: [sitemap({ filter: (page) => !new URL(page).pathname.startsWith('/kit/') })],
});
