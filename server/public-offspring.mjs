import { FOAL_ID } from '../src/lib/foal-seo.mjs';

const baseColumns = 'id,name,sex,birth_year,birth_date,mother_name,maternal_grandsire,breeder,trainer_name,trainer_status,source_name,source_url';
const pageSize = 250;
const maxRows = 5000;
const nullableStrings = [
  'sex', 'birth_date', 'mother_name', 'maternal_grandsire', 'breeder', 'trainer_name', 'source_name', 'source_url',
];
const isPublicRow = (row) => row && typeof row === 'object' && !Array.isArray(row)
  && typeof row.id === 'string' && FOAL_ID.test(row.id)
  && typeof row.name === 'string' && row.name.trim().length > 0
  && (row.birth_year === null || Number.isInteger(row.birth_year))
  && nullableStrings.every((key) => row[key] === null || typeof row[key] === 'string')
  && [null, 'registered', 'planned', 'listed'].includes(row.trainer_status);

export const isPrivateReview = (env = process.env) =>
  env.VERCEL_ENV === 'preview' && env.VERCEL_GIT_COMMIT_REF === 'dot/offspring-2026-private-review';

export async function readPublicOffspring(env = process.env, fetcher = fetch) {
  if (!env.VITE_SUPABASE_ANON_KEY) throw new Error('Public catalogue unavailable');
  const url = new URL('/rest/v1/dodeuce_offspring_catalog', env.VITE_SUPABASE_URL);
  const signal = AbortSignal.timeout(4500);
  const rows = [];
  const ids = new Set();
  let total;
  let includeOwner = true;
  url.searchParams.set('order', 'birth_year.desc.nullslast,name.asc,id.asc');
  for (let offset = 0; offset < maxRows; offset += pageSize) {
    url.searchParams.set('offset', String(offset));
    url.searchParams.set('limit', String(pageSize));
    const fetchPage = () => {
      url.searchParams.set('select', baseColumns + (includeOwner ? ',owner' : ''));
      return fetcher(url, { redirect: 'error', signal,
        headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Accept: 'application/json', Prefer: 'count=exact' },
      });
    };
    let response = await fetchPage();
    if (offset === 0 && includeOwner && response.status === 400 &&
        (await response.clone().json())?.code === '42703') {
      includeOwner = false;
      response = await fetchPage();
    }
    if (!response.ok) throw new Error('Public catalogue unavailable');
    const range = /^(?:\d+-\d+|\*)\/(\d+)$/.exec(response.headers.get('content-range') ?? '');
    const count = range ? Number(range[1]) : NaN;
    const page = await response.json();
    if (!Number.isInteger(count) || count > maxRows || (total !== undefined && total !== count)
        || !Array.isArray(page) || page.length !== Math.min(pageSize, count - offset)
        || !page.every(isPublicRow)) throw new Error('Incomplete public catalogue');
    total = count;
    for (const row of page) {
      if (ids.has(row.id) || (includeOwner && row.owner !== null && typeof row.owner !== 'string')) {
        throw new Error('Invalid public catalogue row');
      }
      ids.add(row.id);
      // Rebuild from an explicit allowlist; never send incidental response fields to the browser.
      const record = { id: row.id, name: row.name, birth_year: row.birth_year, trainer_status: row.trainer_status,
        owner: includeOwner ? row.owner : null, mother_netkeiba_id: null };
      for (const key of nullableStrings) record[key] = row[key];
      rows.push(record);
    }
    if (rows.length === total) return rows;
  }
  throw new Error('Public catalogue limit exceeded');
}

export const escapeMarkup = (text) => text.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export function initPublicResponse(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (process.env.VERCEL_ENV !== 'production') res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method === 'GET' || req.method === 'HEAD') return true;
  res.setHeader('Allow', 'GET, HEAD');
  res.status(405).end();
  return false;
}

export function cachePublicResponse(req, res) {
  // Whitelist the unfiltered production URLs; never cache previews or query variants.
  if (process.env.VERCEL_ENV !== 'production' || Object.keys(req.query ?? {}).length ||
      req.url?.includes('?')) return;
  res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
  res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=300, stale-while-revalidate=900');
}
