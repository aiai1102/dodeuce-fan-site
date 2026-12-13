import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import handler, { renderFoalPage } from '../api/foal-page.js';
import legacyHandler from '../api/legacy-foal-page.js';
import { foalSeo } from '../src/lib/foal-seo.mjs';

const horse = { id: '2026101628', name: '<検証馬>&', birth_date: '2026-03-15', mother_name: '検証母', breeder: null };
const template = await readFile('dist/_pages/app.html', 'utf8');
function response() {
  return {
    code: 0, body: '', headers: {},
    setHeader(key, value) { this.headers[key] = value; },
    status(status) { this.code = status; return this; },
    send(body) { this.body = body; return this; },
    end() { return this; },
  };
}

test('initial HTML escapes values, adds canonical and content, preserves built assets', () => {
  const page = renderFoalPage(template, { ...foalSeo(horse), path: '/offspring/' + horse.id, noindex: false });
  assert.match(page, /rel="canonical" href="https:\/\/www\.do-deuce-fan\.com\/offspring\/2026101628"/);
  assert.match(page, /<h1>&lt;検証馬&gt;&amp;<\/h1>/);
  assert.match(page, /2026\/03\/15、母：検証母/);
  assert.match(page, /src="\/assets\//);
  assert.doesNotMatch(page, /<検証馬>|FOAL_HEAD_START/);
  assert.equal(foalSeo({ ...horse, mother_name: null }).indexable, false);
});

test('direct and legacy respond 200, missing 404, failed upstream 503 without data fallback', async () => {
  const originalFetch = globalThis.fetch;
  const oldUrl = process.env.VITE_SUPABASE_URL;
  const oldKey = process.env.VITE_SUPABASE_ANON_KEY;
  process.env.VITE_SUPABASE_URL = 'https://example.invalid';
  process.env.VITE_SUPABASE_ANON_KEY = 'test-public-key';
  let upstream = new Response(JSON.stringify([horse]));
  globalThis.fetch = async (url, init) => {
    assert.equal(url.origin, 'https://example.invalid');
    assert.equal(url.pathname, '/rest/v1/dodeuce_offspring_catalog');
    assert.equal(url.searchParams.get('id'), 'eq.' + horse.id);
    assert.equal(url.searchParams.get('select'), 'id,name,birth_date,mother_name,breeder');
    assert.equal(init.headers.apikey, 'test-public-key');
    return upstream.clone();
  };
  try {
    for (const [entry, url, query] of [
      [handler, '/api/foal-page', { __routeFoalId: horse.id, catalogId: 'unrelated', horse: 'unrelated' }],
      [handler, '/offspring/' + horse.id + '?utm_source=review', { __routeFoalId: 'unrelated' }],
      [legacyHandler, '/offspring/detail', { horse: horse.id, __routeFoalId: 'unrelated', catalogId: 'unrelated', utm_source: 'review' }],
    ]) {
      const res = response();
      await entry({ method: 'GET', url, query }, res);
      assert.equal(res.code, 200);
      assert.match(res.body, /<h1>&lt;検証馬&gt;&amp;<\/h1>/);
      if (process.env.VERCEL_ENV !== 'production') assert.equal(res.headers['X-Robots-Tag'], 'noindex');
    }
    upstream = new Response('[]');
    const missing = response();
    await handler({ method: 'GET', query: { __routeFoalId: horse.id } }, missing);
    assert.equal(missing.code, 404);
    assert.doesNotMatch(missing.body, /rel="canonical"/);
    upstream = new Response('unavailable', { status: 503 });
    const outage = response();
    await handler({ method: 'GET', query: { __routeFoalId: horse.id } }, outage);
    assert.equal(outage.code, 503);
    assert.equal(outage.headers['Retry-After'], '60');
    assert.doesNotMatch(outage.body, /rel="canonical"/);
    const invalid = response();
    await handler({ method: 'GET', query: { __routeFoalId: ['duplicate', horse.id] } }, invalid);
    assert.equal(invalid.code, 404);
  } finally {
    globalThis.fetch = originalFetch;
    if (oldUrl === undefined) delete process.env.VITE_SUPABASE_URL;
    else process.env.VITE_SUPABASE_URL = oldUrl;
    if (oldKey === undefined) delete process.env.VITE_SUPABASE_ANON_KEY;
    else process.env.VITE_SUPABASE_ANON_KEY = oldKey;
  }
});
