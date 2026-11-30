import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * Social cards need absolute URLs. Netlify sets `URL` (the site's main address) during builds,
 * so the build rewrites `/og-image.png` and adds canonical / og:url tags when it is present.
 */
function absoluteSiteUrls(): Plugin {
  let origin: string | null = null;
  try {
    origin = process.env.URL ? new URL(process.env.URL).origin : null;
  } catch {
    origin = null;
  }
  return {
    name: 'absolute-site-urls',
    transformIndexHtml(html) {
      if (!origin) return html;
      return html
        .replaceAll('content="/og-image.png"', `content="${origin}/og-image.png"`)
        .replace(
          '</head>',
          `  <link rel="canonical" href="${origin}/" />\n    <meta property="og:url" content="${origin}/" />\n  </head>`,
        );
    },
  };
}

export default defineConfig({
  plugins: [absoluteSiteUrls()],
  build: {
    target: 'es2022',
    // three.js alone is ~550 kB minified (~140 kB gzip); app chunks stay far below this.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // three.js in its own long-cached chunk, so app updates do not re-download it.
        codeSplitting: {
          groups: [{ name: 'three', test: /[\\/]node_modules[\\/]three[\\/]/ }],
        },
      },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
