// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import rehypeGyg from './src/plugins/rehype-gyg.mjs';
import rehypeLinks from './src/plugins/rehype-links.mjs';
import rehypeEmbeds from './src/plugins/rehype-embeds.mjs';

export default defineConfig({
  site: 'https://greecetoursguide.com',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  integrations: [sitemap()],
  markdown: {
    rehypePlugins: [rehypeLinks, rehypeEmbeds, [rehypeGyg, { wordsPerWidget: 400 }]],
  },
});
