// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Every page is pre-rendered to static HTML (SSG). Interactive parts are React
// islands that hydrate after the content is painted. See docs/adr/0001-stack.md.
export default defineConfig({
  // Domain: set PUBLIC_SITE_URL (see src/config/site.ts). Default is the planned production domain.
  site: process.env.PUBLIC_SITE_URL || 'https://yipeewish.space',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
});
