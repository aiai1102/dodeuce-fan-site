import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const seo = JSON.parse(await readFile(new URL('../src/lib/seo-pages.json', import.meta.url), 'utf8'));
const config = JSON.parse(await readFile(new URL('../vercel.json', import.meta.url), 'utf8'));
const outDir = process.argv[2] || 'dist';
const shellPath = join(outDir, 'index.html');
const shell = await readFile(shellPath, 'utf8');
const marker = /<!-- PAGE_SEO_START -->[\s\S]*?<!-- PAGE_SEO_END -->/g;
if ([...shell.matchAll(marker)].length !== 1) throw new Error('Expected one SEO slot in the Vite HTML.');

const escape = (text) => text.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

function render(page, canonical) {
  const title = escape(page.title);
  const description = escape(page.description);
  const tags = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
  ];
  if (canonical) {
    const url = escape(canonical);
    tags.push(`<link rel="canonical" href="${url}" />`, `<meta property="og:url" content="${url}" />`);
  }
  if (process.env.VERCEL_ENV === 'preview') tags.push('<meta name="robots" content="noindex" />');
  return shell.replace(marker, () => tags.join('\n  '));
}

const paths = seo.pages.map(({ path }) => path);
if (paths[0] !== '/' || new Set(paths).size !== paths.length) throw new Error('Invalid SEO page paths.');
const expected = [
  { source: '/offspring', destination: '/api/offspring-page' },
  { source: '/sitemap.xml', destination: '/api/public-sitemap' },
  ...paths.slice(1).filter((path) => path !== '/offspring').map((path) => ({ source: path, destination: `/_pages${path}.html` })),
  { source: '/offspring/detail', destination: '/api/legacy-foal-page' },
  { source: '/offspring/:catalogId', destination: '/api/foal-page?__routeFoalId=:catalogId' },
  ...['/admin', '/admin/login', '/admin/import', '/admin/mares', '/admin/news']
    .map((source) => ({ source, destination: '/_pages/app.html' })),
];
if (JSON.stringify(config.rewrites) !== JSON.stringify(expected)) {
  throw new Error('Keep the Vercel route rewrites in sync with seo-pages.json.');
}

for (const page of seo.pages) {
  const target = page.path === '/' ? shellPath : join(outDir, `_pages${page.path}.html`);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, render(page, `${seo.origin}${page.path}`));
}
await writeFile(join(outDir, '_pages/app.html'), render(seo.fallback)
  .replace(/(<title>[\s\S]*?<meta name="twitter:description"[^>]+>)/, '<!-- FOAL_HEAD_START -->$1<!-- FOAL_HEAD_END -->'));
await writeFile(join(outDir, '404.html'), render({ title: 'ページが見つかりません | ドウデュース応援サイト',
  description: '指定されたページは見つかりませんでした。' }));
const urls = paths.map((path) => `  <url><loc>${escape(seo.origin + path)}</loc></url>`);
await writeFile(join(outDir, '_pages/sitemap-base.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls, '</urlset>', '',
].join('\n'));
