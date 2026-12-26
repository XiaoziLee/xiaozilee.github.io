import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://xiaozilee.github.io',
  output: 'static',
  // index.astro retains a directory URL, while dated posts keep their .html suffix.
  build: { format: 'preserve' },
  devToolbar: { enabled: false },
  compressHTML: false,
});
