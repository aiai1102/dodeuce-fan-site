import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import listHandler, { renderOffspring } from '../api/offspring-page.js';
import sitemapHandler, { renderSitemap } from '../api/public-sitemap.js';
import { readPublicOffspring } from '../server/public-offspring.mjs';

const shell = await readFile('dist/_pages/offspring.html', 'utf8');
const base = await readFile('dist/_pages/sitemap-base.xml', 'utf8');
const horse = { id: '2026101628', name: '実装検証</script>&', sex: '牡', birth_year: 2026, birth_date: '2026-03-15',
  mother_name: '検証母', maternal_grandsire: null, breeder: null, owner: null, trainer_name: null, trainer_status: null,
  source_name: null, source_url: null };
const thin = { ...horse, id: '2027100010', name: '確認中', birth_year: 2027, mother_name: null };

test('unstyled injection is escaped; same visible intro, raw year and fixed links; filters kept', () => {
  const html = renderOffspring(shell, [horse, thin]);
  assert.match(html, /rel="canonical" href="https:\/\/www\.do-deuce-fan\.com\/offspring"/);
  assert.match(html, /class="container mx-auto/);
  assert.match(html, /2026年生まれは、ドウデュースの初年度産駒/);
  assert.match(html, /href="\/offspring\/2026101628">実装検証&lt;\/script&gt;&amp;/);
  assert.match(html, /2027年生まれ/);
  const seed = /<script type="application\/json" id="public-offspring-seed">([^<]+)<\/script>/.exec(html)?.[1];
  assert.deepEqual(JSON.parse(seed), [horse, thin]);
  assert.doesNotMatch(renderOffspring(shell, [horse, thin], { year: '2026' }), /href="\/offspring\/2027100010"/);
  assert.doesNotMatch(renderOffspring(shell, [horse, thin], { mother: 'unknown' }), /href="\/offspring\/2026101628"/);
});

test('sitemap keeps exactly five base routes and only detail URLs passing existing eligibility', () => {
  const map = renderSitemap(base, [horse, thin]);
  assert.equal([...map.matchAll(/<loc>/g)].length, 6);
  for (const path of ['/', '/offspring', '/mares/2025', '/mares/2026', '/news', '/offspring/2026101628']) {
    assert.ok(map.includes('<loc>https://www.do-deuce-fan.com' + path + '</loc>'));
  }
  assert.doesNotMatch(map.replace(/^<\?xml[^>]+>/, ''), /2027100010|\?|\/api\/|\/admin\//);
});

test('catalogue reader checks exact totals, pagination, deduplication and allowlist', async () => {
  const env = { VITE_SUPABASE_URL: 'https://test.invalid', VITE_SUPABASE_ANON_KEY: 'anon' };
  const many = Array.from({ length: 251 }, (_, i) => ({ ...horse, id: '2026' + String(i + 1).padStart(6, '0'), private_test: 'never send' }));
  const fetcher = async (url, init) => {
    assert.equal(url.pathname, '/rest/v1/dodeuce_offspring_catalog');
    assert.equal(init.headers.Prefer, 'count=exact');
    const offset = Number(url.searchParams.get('offset'));
    const page = many.slice(offset, offset + 250);
    return new Response(JSON.stringify(page), { headers: { 'content-range': offset + '-' + (offset + page.length - 1) + '/251' } });
  };
  const actual = await readPublicOffspring(env, fetcher);
  assert.equal(actual.length, 251);
  assert.ok(!('private_test' in actual[0]));
  await assert.rejects(readPublicOffspring(env, async () => new Response('[]')), /Incomplete/);
  await assert.rejects(readPublicOffspring(env, async () =>
    new Response(JSON.stringify([horse, horse]), { headers: { 'content-range': '0-1/2' } })), /Invalid/);
});

function response() {
  return { code: 0, headers: {}, body: '',
    setHeader(key, value) { this.headers[key] = value; },
    status(code) { this.code = code; return this; },
    send(body) { this.body = body; return this; },
    end() { return this; },
  };
}
test('handlers cache only successful unfiltered production reads, isolate preview, and return 503 on outage', async () => {
  const env = { ...process.env };
  const fetcher = globalThis.fetch;
  try {
    Object.assign(process.env, { VITE_SUPABASE_URL: 'https://test.invalid', VITE_SUPABASE_ANON_KEY: 'anon', VERCEL_ENV: 'production' });
    globalThis.fetch = async () => new Response(JSON.stringify([horse, thin]), { headers: { 'content-range': '0-1/2' } });
    for (const handler of [listHandler, sitemapHandler]) {
      const prod = response();
      await handler({ method: 'GET', query: {} }, prod);
      assert.equal(prod.code, 200);
      assert.match(prod.headers['Vercel-CDN-Cache-Control'], /s-maxage=300/);
      assert.match(prod.body, /\/offspring\/2026101628/);
      const query = response();
      await handler({ method: 'GET', query: { utm_source: 'test' } }, query);
      assert.equal(query.headers['Cache-Control'], 'no-store');
    }
    process.env.VERCEL_ENV = 'preview';
    process.env.VERCEL_GIT_COMMIT_REF = 'dot/seo-test';
    const preview = response();
    await listHandler({ method: 'GET', query: {} }, preview);
    assert.equal(preview.headers['X-Robots-Tag'], 'noindex');
    assert.equal(preview.headers['Cache-Control'], 'no-store');
    process.env.VERCEL_GIT_COMMIT_REF = 'dot/offspring-2026-private-review';
    globalThis.fetch = async () => { throw new Error('must not access public data for private review'); };
    const privateList = response();
    await listHandler({ method: 'GET', query: {} }, privateList);
    assert.equal(privateList.code, 200);
    assert.doesNotMatch(privateList.body, /public-offspring-seed/);
    const privateMap = response();
    await sitemapHandler({ method: 'GET', query: {} }, privateMap);
    assert.equal(privateMap.code, 404);
    process.env.VERCEL_ENV = 'production';
    for (const handler of [listHandler, sitemapHandler]) {
      const down = response();
      await handler({ method: 'GET', query: {} }, down);
      assert.equal(down.code, 503);
      assert.equal(down.headers['Retry-After'], '60');
      assert.equal(down.headers['Cache-Control'], 'no-store');
      assert.doesNotMatch(down.body, /<urlset/);
    }
  } finally {
    globalThis.fetch = fetcher;
    for (const key of ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY', 'VERCEL_ENV', 'VERCEL_GIT_COMMIT_REF']) {
      if (env[key] === undefined) delete process.env[key];
      else process.env[key] = env[key];
    }
  }
});
