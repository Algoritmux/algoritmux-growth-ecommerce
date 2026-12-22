import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { mkdtemp, readFile } from 'node:fs/promises';
import { JSDOM } from 'jsdom';
process.env.VITE_API_BASE_URL = 'https://example.test';
const article = {
  slug: 'teste-seo', title: 'SEO & Growth', excerpt: 'Resumo', seo: {},
  author: { name: 'Hugo Hoch' }, content: '<p>Texto sem JavaScript</p>',
  cover_image: { url: '/capa.png' }, published_at: '2026-12-01', category: 'Growth',
  reading_time_minutes: 3,
};
globalThis.fetch = async url => Response.json({
  data: url.endsWith('/articles') ? [article] : article,
});
process.env.BLOG_TEST_OUTPUT = await mkdtemp(join(tmpdir(), 'algoritmux-snapshot-'));
await import('./prerender.mjs');
const page = async path => new JSDOM(await readFile(process.env.BLOG_TEST_OUTPUT + '/blog/' + path + 'index.html', 'utf8')).window.document;
assert.ok((await page('')).querySelector('a[href="/blog/teste-seo"]'));
const doc = await page('teste-seo/');
assert.equal(doc.querySelector('h1').textContent, article.title);
assert.ok(doc.body.textContent.includes('Texto sem JavaScript'));
assert.ok(doc.body.textContent.includes('Diagnóstico de Performance'));
assert.equal(doc.querySelector('meta[property="og:image"]').content, 'https://example.test/capa.png');
assert.equal(doc.querySelector('meta[property="og:title"]').content, doc.title);
assert.equal(JSON.parse(doc.querySelector('script[type="application/ld+json"]').textContent).author.name, 'Hugo Hoch');
console.log('HTML OK');
