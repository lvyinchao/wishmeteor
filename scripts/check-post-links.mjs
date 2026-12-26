#!/usr/bin/env node
/**
 * Run after an Astro build. Checks both article links (including collapsed
 * tables) and toolRefs rendered by the sidebar against the public D1 sitemap.
 * Offline replay: node scripts/check-post-links.mjs --dist=dist --sitemap=tools.xml
 * Supply comma-separated copies of all tool sitemaps if there are multiple pages.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from './lib/cli.mjs';

const origin = 'https://wishmeteor.net';
const locations = xml => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(match => match[1]);

export function toolPaths(xml) {
  const paths = locations(xml).filter(url => /^https:\/\/wishmeteor\.net\/tool\/[a-z0-9-]+$/.test(url))
    .map(url => new URL(url).pathname);
  if (!paths.length || !xml.includes('</urlset>')) throw new Error('Incomplete or empty tool sitemap');
  return paths;
}

async function readPublicMap(url) {
  const response = await fetch(url, {
    redirect: 'error', headers: { 'cache-control': 'no-cache' }, signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Sitemap request failed (${response.status}) for ${url}`);
  return response.text();
}

export async function publicTools(readMap = readPublicMap) {
  const index = await readMap(origin + '/sitemap.xml');
  const maps = locations(index).filter(url => /^https:\/\/wishmeteor\.net\/sitemap-tools(?:-\d+)?\.xml$/.test(url));
  if (!maps.length || !index.includes('</sitemapindex>')) throw new Error('Missing tool sitemaps in the public index');
  const paths = new Set();
  for (const url of maps) for (const path of toolPaths(await readMap(url))) paths.add(path);
  return paths;
}

export function toolLinks(html, page) {
  const links = [];
  const visible = html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  for (const [, , href] of visible.matchAll(/<a\s[^>]*?\bhref\s*=\s*(["'])([^"']+)\1/gi)) {
    const url = new URL(href, origin + page);
    if ([origin, 'https://www.wishmeteor.net'].includes(url.origin) && url.pathname.startsWith('/tool/')) {
      links.push(url.pathname.replace(/\/$/, ''));
    }
  }
  return links;
}

export function checkPostLinks(directory, catalog) {
  const files = readdirSync(directory, { recursive: true }).filter(file => file.endsWith('.html'));
  const posts = locations(readFileSync(join(directory, 'sitemap-posts.xml'), 'utf8')).map(url => new URL(url).pathname);
  if (!posts.length || !catalog.size) throw new Error('Expected published posts and tool listings');
  const seen = new Set();
  const broken = [];
  let links = 0;
  for (const file of files) {
    const page = ('/' + file).replace(/\/index\.html$/, '').replace(/\.html$/, '') || '/';
    seen.add(page);
    const html = readFileSync(join(directory, file), 'utf8');
    for (const path of toolLinks(html, page)) {
      links++;
      if (!catalog.has(path)) broken.push({ page, path });
    }
  }
  for (const post of posts) if (!seen.has(post)) throw new Error(`Missing built article ${post}`);
  if (!links) throw new Error('Found no tool links in the build');
  return { pages: files.length, posts: posts.length, tools: catalog.size, links, broken };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = parseArgs();
  const catalog = args.sitemap
    ? new Set(args.sitemap.split(',').flatMap(path => toolPaths(readFileSync(path, 'utf8'))))
    : await publicTools();
  const result = checkPostLinks(args.dist ?? 'dist', catalog);
  console.log(JSON.stringify(result, null, 2));
  if (result.broken.length) process.exitCode = 1;
}
