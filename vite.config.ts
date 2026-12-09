import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';
import { viteSourceLocator } from '@metagptx/vite-plugin-source-locator';

function ownerReviewRows(): string {
  if (process.env.VERCEL_ENV !== 'preview' ||
      process.env.VERCEL_GIT_COMMIT_REF !== 'dot/offspring-2026-private-review') return 'null';
  const value = process.env.DODEUCE_OWNER_PREVIEW_DATA_2026;
  if (!value) return 'null';
  const decoded = Buffer.from(value, 'base64').toString('utf8');
  const rows = JSON.parse(decoded);
  if (!Array.isArray(rows) || rows.length !== 36 || new Set(rows.map(row => row.id)).size !== 36 ||
      rows.some(row => row.birth_year !== 2026 || typeof row.name !== 'string' || !row.name)) {
    throw new Error('Invalid owner review snapshot');
  }
  console.info('[owner-preview] validated 36 rows for locked preview');
  return JSON.stringify(rows);
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [
    viteSourceLocator({
      prefix: 'mgx',
    }),
    react(),
  ],
  define: {
    __DODEUCE_PREVIEW__: JSON.stringify(process.env.VERCEL_ENV === 'preview'),
    __DODEUCE_PREVIEW_ROWS__: ownerReviewRows(),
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
