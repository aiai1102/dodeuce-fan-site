import { readFile } from 'node:fs/promises';
import { FOAL_ORIGIN, foalSeo } from '../src/lib/foal-seo.mjs';
import { cachePublicResponse, escapeMarkup, initPublicResponse, isPrivateReview, readPublicOffspring } from '../server/public-offspring.mjs';

const basePath = 'dist/_pages/sitemap-base.xml';

export function renderSitemap(base, rows) {
  if (!base.includes('</urlset>')) throw new Error('Invalid base sitemap');
  const entries = rows
    .filter((row) => foalSeo(row).indexable)
    .map((row) => '  <url><loc>' + escapeMarkup(FOAL_ORIGIN + '/offspring/' + encodeURIComponent(row.id)) + '</loc></url>')
    .join('\n');
  return base.replace('</urlset>', () => (entries ? entries + '\n' : '') + '</urlset>');
}

export default async function handler(req, res) {
  if (!initPublicResponse(req, res)) return;
  if (isPrivateReview()) return res.status(404).end();
  try {
    const [base, rows] = await Promise.all([readFile(basePath, 'utf8'), readPublicOffspring()]);
    const xml = renderSitemap(base, rows);
    cachePublicResponse(req, res);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    return res.status(200).send(xml);
  } catch {
    res.setHeader('Retry-After', '60');
    return res.status(503).send('Sitemap temporarily unavailable.');
  }
}
