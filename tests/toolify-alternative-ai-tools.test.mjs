import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dev } from 'astro';
import { SITE } from '../src/lib/site.ts';
import { escapeHtml } from '../src/lib/html.ts';

process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.ASTRO_DISABLE_UPDATE_CHECK = 'true';

const path = '/toolify-alternative-ai-tools';
const canonical = SITE.url + path;
let server;
let origin;

before(async () => {
  server = await dev({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
  origin = `http://127.0.0.1:${server.address.port}`;
});
after(async () => {
  if (server) await server.stop();
});

test('the Toolify guide serves indexable English HTML with consistent metadata and visible FAQ answers', async () => {
  const response = await fetch(origin + path, { redirect: 'manual' });
  assert.equal(response.status, 200);
  assert.doesNotMatch(response.headers.get('x-robots-tag') ?? '', /noindex|nofollow|none/i);
  const html = await response.text();
  assert.match(html, /<html lang="en">/);
  assert.doesNotMatch(html, /<meta\s+name="(?:robots|googlebot)"[^>]*\b(?:noindex|nofollow|none)\b/i);
  assert.deepEqual([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map(match => match[1]), [canonical]);
  assert.match(html, /<h1\b[^>]*>[^<]*Toolify alternative[^<]*<\/h1>/i);

  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(match => JSON.parse(match[1]));
  const page = schemas.find(schema => schema['@type'] === 'WebPage');
  assert.equal(page?.url, canonical);
  assert.equal(page.inLanguage, 'en');
  assert.match(page.name, /Toolify alternative/i);
  assert.ok(page.description);
  assert.ok(html.includes(`<title>${escapeHtml(page.name)}</title>`));
  assert.ok(html.includes(`<meta name="description" content="${escapeHtml(page.description)}">`));
  for (const [key, value] of Object.entries({ title: page.name, description: page.description, url: canonical, type: 'website' })) {
    assert.ok(html.includes(`<meta property="og:${key}" content="${escapeHtml(value)}">`), key);
  }

  const faq = schemas.find(schema => schema['@type'] === 'FAQPage');
  const section = html.match(/<section\b[^>]*aria-labelledby="faq"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(section);
  const visibleFaq = [...section.matchAll(/<h3\b[^>]*>(.*?)<\/h3>\s*<p\b[^>]*>(.*?)<\/p>/gs)]
    .map(([, question, answer]) => ({
      '@type': 'Question',
      name: visibleText(question),
      acceptedAnswer: { '@type': 'Answer', text: visibleText(answer) },
    }));
  assert.ok(visibleFaq.length > 0);
  assert.deepEqual(faq?.mainEntity, visibleFaq);
});

function visibleText(html) {
  return html.replace(/<[^>]+>/g, '').replaceAll(/&#(?:39|x27);/gi, "'")
    .replaceAll('&quot;', '"').replaceAll('&amp;', '&').replace(/\s+/g, ' ').trim();
}

test('readers can check the dated Toolify sources and find the browse and submission routes', async () => {
  const html = await (await fetch(origin + path)).text();
  const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
  assert.match(main, /November 29, 2026/);
  assert.match(main, /toolify\.ai alternative/i);
  assert.doesNotMatch(main, /8M\+ page views|5\.1M\+ monthly visits/i);
  for (const href of [
    'https://www.toolify.ai/', 'https://www.toolify.ai/submit',
    '/indie-ai-tools-directory', '/about', '/blog/launch-weekly',
    '/product-hunt-alternative-ai-tools', '/futurepedia-alternative-ai-tools', '/theres-an-ai-for-that-alternative-ai-tools',
  ]) {
    assert.ok(main.includes(`href="${href}"`), href);
  }
  assert.match(main, /href="\/new(?:-ai-tools)?"/);
  assert.match(main, /href="\/submit(?:-ai-tool)?"/);
  const hub = await fetch(origin + '/indie-ai-tools-directory');
  assert.equal(hub.status, 200);
  assert.ok((await hub.text()).includes(`href="${path}"`));
});

test('robots permits the guide and the sitemap and asset routing use its slashless URL', async () => {
  const sitemap = await fetch(origin + '/sitemap-pages.xml');
  assert.equal(sitemap.status, 200);
  const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls.filter(url => url === canonical || url === canonical + '/'), [canonical]);
  const robots = await fetch(origin + '/robots.txt');
  assert.equal(robots.status, 200);
  const rules = await robots.text();
  assert.match(rules, /^User-agent: \*\s+Allow: \/$/m);
  for (const [, prefix] of rules.matchAll(/^Disallow:\s*(\/\S*)$/gm)) {
    assert.ok(!path.startsWith(prefix), prefix);
  }
  const slash = await fetch(origin + path + '/', { redirect: 'manual' });
  if (slash.status !== 404) {
    assert.ok([301, 302, 307, 308].includes(slash.status), `trailing-slash status ${slash.status}`);
    assert.equal(new URL(slash.headers.get('location'), origin).href, origin + path);
  }
  const { assets } = JSON.parse(await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8'));
  assert.equal(assets.html_handling, 'drop-trailing-slash');
  assert.ok(!assets.run_worker_first.includes(path));
  assert.ok(!assets.run_worker_first.includes(path + '/*'));
});
