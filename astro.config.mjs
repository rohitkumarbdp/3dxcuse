import { defineConfig } from 'astro/config';

// After the domain is chosen, set `site` to it so shared links show the right address.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  devToolbar: { enabled: false },
});
