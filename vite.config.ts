import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { viteSourceLocator } from '@metagptx/vite-plugin-source-locator';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    viteSourceLocator({
      prefix: 'mgx',
    }),
    react(),
  ],
  define: {
    __DODEUCE_HOME_DESIGN_REVIEW__: JSON.stringify(
      (process.env.VERCEL_ENV === 'preview' &&
        process.env.VERCEL_GIT_COMMIT_REF === 'dot/homepage-design-review') ||
      (!process.env.VERCEL && process.env.DODEUCE_LOCAL_HOME_REVIEW === '1'),
    ),
    __DODEUCE_PREVIEW__: JSON.stringify(
      process.env.VERCEL_ENV === 'preview' &&
      process.env.VERCEL_GIT_COMMIT_REF === 'dot/offspring-2026-private-review',
    ),
  },
  server: {
    watch: { usePolling: true, interval: 800 /* 300~1500 */ },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}));
