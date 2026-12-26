import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { dev } from 'astro';
import { checkPostLinks, publicTools, toolLinks, toolPaths } from '../scripts/check-post-links.mjs';
import { reading } from '../worker/collections.ts';
import { SITE } from '../src/lib/site.ts';

process.env.ASTRO_TELEMETRY_DISABLED = '1';
process.env.ASTRO_DISABLE_UPDATE_CHECK = 'true';

let server;
before(async () => {
  server = await dev({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'silent' });
});
after(async () => {
  if (server) await server.stop();
});
async function page(path) {
  const response = await fetch(`http://127.0.0.1:${server.address.port}${path}`);
  assert.equal(response.status, 200, path);
  return response.text();
}

test('all published articles render without the reviewed dead links, including sidebar references', async () => {
  const sitemap = await page('/sitemap-posts.xml');
  const articles = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  const retired = new Set(['suno', 'runway', 'elevenlabs', 'heygen', 'claude-code', 'cursor', 'whisper', 'cline', 'qwen', 'langchain', 'crewai', 'foleyix']);
  assert.ok(articles.includes('/blog/foleyix-free-bgm-generator'));
  for (const path of articles) {
    const html = await page(path);
    const links = toolLinks(html, path);
    assert.deepEqual(links.filter(link => retired.has(link.split('/').at(-1))), [], path);
    if (/\/(foleyix-free-bgm-generator|github-trending-2026-10-1[4-8]|from-clicks-to-completed-work)$/.test(path)) {
      assert.match(html, />Archive\.<\/strong>/, path);
      assert.doesNotMatch(html, /aria-labelledby="refs"/, path);
    }
    if (path.endsWith('/foleyix-free-bgm-generator')) {
      assert.match(html, /website has closed/);
      assert.doesNotMatch(html, /foleyix\.com|<audio\b/i);
      assert.match(html, /href="\/category\/audio-voice"/);
    }
  }
});

test('the discovery pages point to the same dated picks, working sections and a full issue', async () => {
  const guide = await page('/new-ai-tools');
  const archive = await page('/blog/launch-weekly');
  const picks = html => html.match(/<ol class="picks"[^>]*>([\s\S]*?)<\/ol>/)?.[1] || '';
  const links = html => toolLinks(picks(html), '/new-ai-tools');
  assert.equal(new Set(links(guide)).size, 5);
  assert.deepEqual(links(guide), links(archive));
  assert.match(guide, /Latest issue[^<]+<time datetime="\d{4}-\d\d-\d\d"/);
  const sections = [...picks(guide).matchAll(/href="(\/blog\/[^"#]+)#([^"]+)"/g)];
  assert.equal(sections.length, 5);
  const issue = await page(sections[0][1]);
  if (sections[0][1] === '/blog/launch-weekly-2026-12-20') {
    assert.match(picks(guide), /one check digit/);
    assert.match(picks(archive), /86 to 43 DPI/);
  } else {
    assert.doesNotMatch(picks(guide), /The preview dropped from 86 to 43 DPI/);
  }
  for (const [, path, id] of sections) {
    assert.equal(path, sections[0][1]);
    assert.ok(issue.includes(`id="${id}"`), id);
  }
  assert.match(issue, /aria-label="Jump to an editorial pick"/);
  const previous = await page('/blog/launch-weekly-2026-11-28');
  assert.match(previous, /href="\/blog\/launch-weekly-2026-11-29"/);
  assert.match(previous, /<details[^>]*>[\s\S]*?<a href="\/tool\/[a-z0-9-]+"[\s\S]*?<\/details>/);
  const news = await page('/news');
  assert.match(news, /News archive/);
  assert.match(news, /href="\/blog\/launch-weekly"/);
});

test('listing guidance separates ordinary reviews, batch exceptions, auto-publication and verified links', async () => {
  for (const path of ['/about', '/submit', '/submit-ai-tool', '/free-dofollow-backlinks', '/dofollow-policy', '/new-ai-tools', '/indie-ai-tools-directory']) {
    const html = await page(path);
    assert.ok(html.includes(`${SITE.perRoundCap} ordinary entries go live per review round and ${SITE.dailyLaunchCap} per day (UTC)`), path);
    assert.match(html, /batch exceptions/, path);
    assert.match(html, /authorized for automatic publication/, path);
    assert.doesNotMatch(html, /a human reads each|nothing goes public that a person/i, path);
    if (path.startsWith('/submit')) assert.match(html, /href="\/account\?intent=submit"/);
  }
  const guide = await page('/free-dofollow-backlinks');
  assert.doesNotMatch(guide, /\b0 (live )?entries|Recently launched links|No wishes yet/);
  assert.match(guide, /href="\/new"/);
  const policy = await page('/dofollow-policy');
  assert.match(policy, /including those with nofollow links/);
  assert.ok(policy.includes(`less than ${SITE.staleAfterDays} days`));
  assert.ok(policy.includes(`at least ${SITE.minDescriptionChars} characters`));
  assert.doesNotMatch(policy, /dropped from the\s+sitemap/);
});

test('publication check follows all tool sitemaps and reports broken body and sidebar links separately', async () => {
  const xml = path => `<urlset><url><loc>${SITE.url}${path}</loc></url></urlset>`;
  const catalog = await publicTools(async url => {
    if (url.endsWith('/sitemap.xml')) return `<sitemapindex><loc>${SITE.url}/sitemap-tools.xml</loc><loc>${SITE.url}/sitemap-tools-2.xml</loc></sitemapindex>`;
    return xml(url.endsWith('-2.xml') ? '/tool/second' : '/tool/first');
  });
  assert.throws(() => toolPaths('<urlset/>'), /empty/);
  assert.deepEqual([...catalog], ['/tool/first', '/tool/second']);
  const dir = mkdtempSync(join(tmpdir(), 'editorial-test-'));
  try {
    const article = '/blog/sample';
    const folder = join(dir, article);
    mkdirSync(folder, { recursive: true });
    writeFileSync(join(dir, 'sitemap-posts.xml'), xml(article));
    writeFileSync(join(folder, 'index.html'), `
      <script>const demo = '<a href="/tool/ignore">';</script>
      <a href="https://elsewhere.com/tool/ignore">external</a>
      <details><a href="/tool/first?from=issue">valid</a><a href='/tool/stale'>body</a></details>
      <aside><a href="${SITE.url}/tool/stale#price">sidebar</a><a href="/tool/second/">second page</a></aside>`);
    const report = checkPostLinks(dir, catalog);
    assert.equal(report.posts, 1);
    assert.equal(report.links, 4);
    assert.deepEqual(report.broken, Array(2).fill({ page: article, path: '/tool/stale' }));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('detail and collection evidence links open a published section', async()=>{
  const issue=await page('/blog/launch-weekly-2026-12-20');
  for(const slug of ['barcodeworkbench','sciloom','timedsubs','photo2manual','tiled-printing']){
    const id=reading(slug).match(/href="\/blog\/launch-weekly-2026-12-20#([^"]+)"/)?.[1];
    assert.ok(id&&issue.includes(`id="${id}"`),slug);
  }
  assert.match(await page('/blog/polylark-video-translation'),/PolyLark/);
});
