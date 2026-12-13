import { readFile } from 'node:fs/promises';
import { OFFSPRING_INTRO } from '../src/lib/offspring-intro.mjs';
import { cachePublicResponse, escapeMarkup, initPublicResponse, isPrivateReview, readPublicOffspring } from '../server/public-offspring.mjs';

const templatePath = 'dist/_pages/offspring.html';

export function renderOffspring(shell, allRows, query = {}) {
  if (!shell.includes('<div id="root"></div>')) throw new Error('Invalid catalogue template');
  const first = (value) => Array.isArray(value) ? value[0] : value;
  const requestedYear = first(query.year);
  const year = typeof requestedYear === 'string' && /^\d{4}$/.test(requestedYear) ? Number(requestedYear) : null;
  const mother = first(query.mother);
  const rows = allRows.filter((row) => (year === null || row.birth_year === year) && (!mother || row.mother_netkeiba_id === mother));
  const years = new Map();
  for (const row of rows) {
    const key = row.birth_year ?? null;
    if (!years.has(key)) years.set(key, []);
    years.get(key).push(row);
  }
  const grouped = [...years].map(([birthYear, group]) =>
    '<section class="mb-6"><h2 class="mb-4 text-xl font-bold">' +
    (birthYear === null ? '生年未掲載' : birthYear + '年生まれ') +
    '</h2><ul class="space-y-3">' + group.map(row =>
      '<li class="rounded-xl border bg-card px-5 py-3"><a class="font-semibold text-primary underline underline-offset-4" href="/offspring/' +
      encodeURIComponent(row.id) + '">' + escapeMarkup(row.name) + '</a></li>',
    ).join('') + '</ul></section>',
  ).join('');
  const seed = JSON.stringify(allRows).replace(/[<>&\u2028\u2029]/g,
    char => '\\u' + char.charCodeAt(0).toString(16).padStart(4, '0'));
  const empty = '<p class="text-gray-600">該当する掲載産駒はありません。</p>';
  const body = '<div id="root"><main class="container mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">' +
    '<div class="mb-6"><a href="/" class="mb-4 inline-flex items-center gap-2 text-sm text-primary underline underline-offset-4">← トップに戻る</a>' +
    '<h1 class="mb-2 text-3xl font-bold text-gray-900">産駒一覧</h1>' +
    '<p class="text-gray-600">' + escapeMarkup(OFFSPRING_INTRO) + '</p></div>' +
    (grouped || empty) + '</main></div>' +
    '<script type="application/json" id="public-offspring-seed">' + seed + '</script>';
  return shell.replace('<div id="root"></div>', () => body);
}

export default async function handler(req, res) {
  if (!initPublicResponse(req, res)) return;
  let shell;
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    shell = await readFile(templatePath, 'utf8');
    if (isPrivateReview()) return res.status(200).send(shell);
    const rows = await readPublicOffspring();
    const html = renderOffspring(shell, rows, req.query);
    cachePublicResponse(req, res);
    return res.status(200).send(html);
  } catch {
    res.setHeader('Retry-After', '60');
    return res.status(503).send(shell ?? '産駒の情報を読み込めませんでした。');
  }
}
