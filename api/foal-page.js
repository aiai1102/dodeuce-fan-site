import { readFile } from 'node:fs/promises';
import { FOAL_ID, FOAL_ORIGIN, foalSeo } from '../src/lib/foal-seo.mjs';

const escapeHtml = (value) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export async function findFoal(id, env = process.env, fetcher = fetch) {
  const url = new URL('/rest/v1/dodeuce_offspring_catalog', env.VITE_SUPABASE_URL);
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!key) throw new Error('Public catalogue unavailable');
  url.searchParams.set('select', 'id,name,birth_date,mother_name,breeder');
  url.searchParams.set('id', 'eq.' + id);
  url.searchParams.set('limit', '1');
  const response = await fetcher(url, {
    redirect: 'error', headers: { apikey: key, Accept: 'application/json' },
    signal: AbortSignal.timeout(4500),
  });
  if (!response.ok) throw new Error('Public catalogue unavailable');
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length > 1) throw new Error('Invalid public catalogue response');
  if (rows.length === 0) return null;
  const horse = rows[0];
  if (!horse || horse.id !== id || typeof horse.name !== 'string' || !horse.name.trim() ||
      ['birth_date', 'mother_name', 'breeder'].some(field => horse[field] !== null && typeof horse[field] !== 'string')) {
    throw new Error('Invalid public catalogue row');
  }
  return horse;
}

export function renderFoalPage(shell, { title, description, name, path, noindex }) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  const safeCanonical = path ? escapeHtml(FOAL_ORIGIN + path) : '';
  const tags = [
    '<title>' + safeTitle + '</title>',
    '<meta name="description" content="' + safeDescription + '" />',
    '<meta property="og:title" content="' + safeTitle + '" />',
    '<meta property="og:description" content="' + safeDescription + '" />',
    '<meta name="twitter:title" content="' + safeTitle + '" />',
    '<meta name="twitter:description" content="' + safeDescription + '" />',
    ...(safeCanonical ? ['<link rel="canonical" href="' + safeCanonical + '" />',
      '<meta property="og:url" content="' + safeCanonical + '" />'] : []),
    ...(noindex ? ['<meta name="robots" content="noindex" />'] : []),
  ];
  const marker = /<!-- FOAL_HEAD_START -->[\s\S]*?<!-- FOAL_HEAD_END -->/;
  if (!marker.test(shell) || !shell.includes('<div id="root"></div>')) throw new Error('Invalid foal page template');
  // React replaces this JS-independent shell with the existing detailed UI.
  return shell.replace(marker, () => tags.join('\n  '))
    .replace('<div id="root"></div>', () => '<div id="root"><main><h1>' +
      escapeHtml(name ?? title) + '</h1><p>' + safeDescription +
      '</p><a href="/offspring">産駒一覧へ</a></main></div>');
}

export async function serveFoalPage(req, res, id) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    return res.status(405).end();
  }
  let shell;
  try {
    shell = await readFile('dist/_pages/app.html', 'utf8');
  } catch {
    res.setHeader('Retry-After', '60');
    res.setHeader('X-Robots-Tag', 'noindex');
    return res.status(503).send('産駒データを取得できませんでした。');
  }
  const sendPage = (status, data) => {
    const noindex = process.env.VERCEL_ENV !== 'production' || data.noindex;
    if (noindex) res.setHeader('X-Robots-Tag', 'noindex');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.status(status).send(renderFoalPage(shell, { ...data, noindex }));
  };
  const notFound = () => sendPage(404, { title: '産駒が見つかりません | ドウデュース応援サイト',
    description: '指定された産駒が見つかりません。', noindex: true });
  if (typeof id !== 'string' || !FOAL_ID.test(id) ||
      (process.env.VERCEL_ENV === 'preview' && process.env.VERCEL_GIT_COMMIT_REF === 'dot/offspring-2026-private-review')) {
    return notFound();
  }
  try {
    const horse = await findFoal(id);
    if (!horse) return notFound();
    const info = foalSeo(horse);
    return sendPage(200, { ...info, path: '/offspring/' + encodeURIComponent(horse.id), noindex: !info.indexable });
  } catch {
    res.setHeader('Retry-After', '60');
    return sendPage(503, { title: '産駒データを取得できませんでした | ドウデュース応援サイト',
      description: '時間をおいて再度お試しください。', noindex: true });
  }
}

export default function handler(req, res) {
  // Vercel may preserve the original path on a rewrite; prefer it when available.
  const original = /^\/offspring\/([^/?]+)\/?(?:\?|$)/.exec(req.url ?? '');
  return serveFoalPage(req, res, original?.[1] ?? req.query?.__routeFoalId);
}
