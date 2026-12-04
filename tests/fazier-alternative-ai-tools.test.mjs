import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { dev } from 'astro';
import { escapeHtml } from '../src/lib/html.ts';
import { SITE } from '../src/lib/site.ts';

process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.ASTRO_DISABLE_UPDATE_CHECK = 'true';

const path = '/fazier-alternative-ai-tools';
const canonical = SITE.url + path;
let server;
let origin;

before(async () => {
  server = await dev({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  origin = `http://127.0.0.1:${server.address.port}`;
});
after(async () => { if (server) await server.stop(); });

test('Fazier guide has an indexable canonical, matching Open Graph and visible FAQ answers', async () => {
  const response = await fetch(origin + path, { redirect: 'manual' });
  assert.equal(response.status, 200);
  assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /noindex|nofollow|none/i);
  const html = await response.text();
  assert.doesNotMatch(html, /<meta name="(?:robots|googlebot)"[^>]*\b(?:noindex|nofollow|none)\b/i);
  assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [canonical]);
  assert.match(html, /<h1\b[^>]*>[^<]*Fazier alternative for AI tools[^<]*<\/h1>/i);

  const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map(m => JSON.parse(m[1]));
  const page = schemas.find(s => s['@type'] === 'WebPage');
  assert.equal(page?.url, canonical);
  assert.equal(page.inLanguage, 'en');
  assert.match(page.name, /Fazier alternative for AI tools/i);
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

test('the dated comparison distinguishes the link terms and points readers to sources and an example', async () => {
  const html = await (await fetch(origin + path)).text();
  const main = html.match(/<main\b[^>]*>(.*?)<\/main>/s)[1].replace(/\s+/g, ' ');
  assert.match(main, /<time\b[^>]*datetime="2026-12-04"[^>]*>December 4, 2026<\/time>/);
  const plans = Object.fromEntries([...main.matchAll(/<th\b[^>]*scope="row"[^>]*>([^<]+)<\/th>\s*<td\b[^>]*>(.*?)<\/td>/g)].map(m => m.slice(1)));
  assert.match(plans.Basic, /within 30 days.*embed badge.*homepage or footer/i);
  assert.match(plans.Lite, /\$29.*top three daily products/i);
  assert.match(plans.Premium, /\$49.*15 days.*guarantee/i);
  assert.match(plans.Super, /\$99.*\$139.*sponsor.*15 days.*dofollow/i);
  assert.ok(main.includes(`${SITE.perRoundCap} ordinary entries go live per review round and ${SITE.dailyLaunchCap} per day`));
  for (const href of [
    'https://fazier.com/', 'https://fazier.com/submit', '/tool/photo-to-gif-app', '/submit-ai-tool',
    '/dofollow-policy', '/indie-ai-tools-directory', '/uneed-alternative-ai-tools',
  ]) {
    assert.ok(main.includes(`href="${href}"`), href);
  }
});

test('the Uneed guide links in and the static sitemap contains the slashless Fazier URL once', async () => {
  const related = await fetch(origin + '/uneed-alternative-ai-tools');
  assert.equal(related.status, 200);
  assert.ok((await related.text()).includes(`href="${path}"`));
  const sitemap = await fetch(origin + '/sitemap-pages.xml');
  assert.equal(sitemap.status, 200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual(urls.filter(url => url === canonical || url === canonical + '/'), [canonical]);
});
