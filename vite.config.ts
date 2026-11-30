import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';

function absoluteSocialMetaPlugin(): Plugin {
  return {
    name: 'absolute-social-meta',
    transformIndexHtml(html) {
      const host =
        process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
      if (!host) return html;
      const baseUrl = host.startsWith('http') ? host : `https://${host}`;
      return html.replace(/content="\/og-cover\.png"/g, `content="${baseUrl}/og-cover.png"`);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), absoluteSocialMetaPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, '.'),
    },
  },
  build: {
    outDir: 'dist',
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 30,
            },
            {
              name: 'motion-vendor',
              test: /node_modules[\\/](motion|framer-motion)[\\/]/,
              priority: 25,
            },
            {
              name: 'icons-vendor',
              test: /node_modules[\\/]lucide-react[\\/]/,
              priority: 20,
            },
            {
              name: 'rosters-data',
              test: /src[\\/]data[\\/](teams202\d|playerPhotos|teamLogos)\.ts/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
  server: {
    hmr: process.env.DISABLE_HMR !== 'true',
    watch: process.env.DISABLE_HMR === 'true' ? null : {},
  },
});
