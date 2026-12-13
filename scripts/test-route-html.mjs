import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const seo = JSON.parse(await readFile(new URL('../src/lib/seo-pages.json', import.meta.url), 'utf8'));
const read = (name) => readFile(new URL(`../dist/${name}`, import.meta.url), 'utf8');
const canonical = (html) => [...html.matchAll(/<link rel="canonical" href="([^"]+)"\s*\/>/g)].map((match) => match[1]);
const getTitle = (html) => html.match(/<title>([^<]+)<\/title>/)?.[1];

test('public entry points have unique titles, summaries and self-canonicals', async () => {
  const titles = new Set();
  const summaries = new Set();
  const root = await read('index.html');
  const scripts = (html) => html.match(/<script[^>]+src="[^"]+"[^>]*>/g);
  assert.ok(scripts(root)?.length, 'Vite entry script is required');
  for (const { path, title, description } of seo.pages) {
    const html = path === '/' ? root : await read(`_pages${path}.html`);
    assert.equal(getTitle(html), title);
    assert.ok(html.includes(`<meta name="description" content="${description}" />`));
    assert.deepEqual(canonical(html), [seo.origin + path]);
    assert.deepEqual(scripts(html), scripts(root));
    titles.add(title);
    summaries.add(description);
  }
  assert.equal(titles.size, seo.pages.length);
  assert.equal(summaries.size, seo.pages.length);
});

test('sitemap matches public canonical URLs only; SPA fallback does not claim home', async () => {
  const xml = await read('sitemap.xml');
  const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(urls, seo.pages.map(({ path }) => seo.origin + path));
  assert.deepEqual(canonical(await read('_pages/app.html')), []);
  assert.ok((await read('robots.txt')).includes(`Sitemap: ${seo.origin}/sitemap.xml`));
});
