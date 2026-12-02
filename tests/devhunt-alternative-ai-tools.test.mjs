import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { dev } from 'astro';
import { SITE } from '../src/lib/site.ts';
import { escapeHtml } from '../src/lib/html.ts';

process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.ASTRO_DISABLE_UPDATE_CHECK = 'true';

const path = '/devhunt-alternative-ai-tools';
const canonical = SITE.url + path;
let server;
let origin;

before(async () => {
  server = await dev({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  origin = `http://127.0.0.1:${server.address.port}`;
});
after(async () => { if (server) await server.stop(); });

test('the DevHunt comparison has an indexable canonical page and matching social and FAQ metadata', async () => {
  const response = await fetch(origin + path, { redirect: 'manual' });
  assert.equal(response.status, 200);
  assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /noindex|nofollow|none/i);
  const html = await response.text();
  assert.match(html, /<html lang="en">/);
  assert.doesNotMatch(html, /<meta name="(?:robots|googlebot)"[^>]*\b(?:noindex|nofollow|none)\b/i);
  assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [canonical]);
  assert.match(html, /<h1\b[^>]*>[^<]*DevHunt alternative for AI tools[^<]*<\/h1>/i);

  const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
  const page = schemas.find(s => s['@type'] === 'WebPage');
  assert.equal(page?.url, canonical);
  assert.equal(page.inLanguage, 'en');
  assert.match(page.name, /DevHunt alternative for AI tools/i);
  assert.ok(page.description);
  assert.ok(html.includes(`<title>${escapeHtml(page.name)}</title>`));
  assert.ok(html.includes(`<meta name="description" content="${escapeHtml(page.description)}">`));
  for (const [key, value] of Object.entries({ title: page.name, description: page.description, url: canonical, type: 'website' })) {
    assert.ok(html.includes(`<meta property="og:${key}" content="${escapeHtml(value)}">`), key);
  }

  const faq = schemas.find(s => s['@type'] === 'FAQPage');
  const section = html.match(/<section\b[^>]*aria-labelledby="faq"[^>]*>(.*?)<\/section>/s)?.[1];
  assert.ok(section && faq?.mainEntity.length);
  const visible = [...section.matchAll(/<h3\b[^>]*>(.*?)<\/h3>\s*<p\b[^>]*>(.*?)<\/p>/gs)].map(m => m.slice(1));
  assert.deepEqual(visible, faq.mainEntity.map(q => {
    assert.equal(q['@type'], 'Question');
    assert.equal(q.acceptedAnswer['@type'], 'Answer');
    return [escapeHtml(q.name), escapeHtml(q.acceptedAnswer.text)];
  }));
});

test('readers can find the dated terms, Twain example and policies from the comparison', async () => {
  const html = await (await fetch(origin + path)).text();
  const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)[1];
  assert.match(main, /<time\b[^>]*datetime="2026-12-02"[^>]*>December 2, 2026<\/time>/);
  const offers = [...main.matchAll(/<li\b[^>]*>(.*?)<\/li>/gs)].map(m => m[1]);
  assert.ok(offers.some(offer => /free listing/i.test(offer) && offer.includes('nofollow')));
  assert.ok(offers.some(offer => /\$49\b/.test(offer) && offer.includes('newsletter') && offer.includes('dofollow')));
  for (const href of [
    'https://devhunt.org/', 'https://devhunt.org/submit', 'https://devhunt.org/faq',
    '/product-hunt-alternative-ai-tools', '/category/ai-coding', '/tool/twain-acbdd2ad',
    '/indie-ai-tools-directory', '/submit-ai-tool', '/dofollow-policy', '/blog/launch-weekly-2026-11-29',
  ]) {
    assert.ok(main.includes(`href="${href}"`), href);
  }
  const related = await fetch(origin + '/product-hunt-alternative-ai-tools');
  assert.equal(related.status, 200);
  assert.ok((await related.text()).includes(`href="${path}"`));

  const sitemap = await fetch(origin + '/sitemap-pages.xml');
  assert.equal(sitemap.status, 200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(urls.filter(url => url === canonical || url === canonical + '/'), [canonical]);
});
