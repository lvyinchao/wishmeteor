/**
 * Replay the review's public search cases against an isolated, migrated SQLite
 * catalog. Input 1 is a Wrangler JSON array of public {content_json, star_count,
 * trusted_star_count} rows. Input 2 is the review CSV with the five leading
 * columns type, query, expected slug, result count, and original rank.
 * No network or production writes.
 */
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {database} from '../tests/harness.mjs';
import {CatalogRepository} from '../worker/catalog.ts';
import {canonicalProductUrl} from '../src/lib/tool-schema.ts';

const [snapshot,cases] = process.argv.slice(2);
if(!snapshot||!cases) throw new Error('Usage: node scripts/evaluate-catalog.mjs public-catalog.json search-tests.csv');
const DB=database();
const source=JSON.parse(readFileSync(snapshot,'utf8'))[0].results;
const raw=new Map();
const insert=DB.sqlite.prepare('INSERT INTO managed_tools(slug,content_json,root_domain,dedupe_key,created_at,updated_at,star_count,trusted_star_count) VALUES(?,?,?,?,?,?,?,?)');
DB.sqlite.exec('BEGIN');
for(const row of source){
  const t=JSON.parse(row.content_json),target=canonicalProductUrl(t.url);
  assert.ok(t.approved && t.status!=='archived' && target, t.slug);
  raw.set(t.slug,t);
  insert.run(t.slug,row.content_json,target.domain,target.projectKey,row.published_at,row.updated_at,row.star_count,row.trusted_star_count);
}
DB.sqlite.exec('COMMIT; ANALYZE');
const repo=new CatalogRepository(DB);
const list=readFileSync(cases,'utf8').trim().split(/\r?\n/).slice(1);
const checks=[];
for(const line of list){
  const [kind,q,slug,,old]=line.split(',',5);
  assert.ok([kind,q,slug,old].every(s=>s && !s.includes('"')) && raw.has(slug),'Use unquoted review cases and a matching snapshot');
  const page=await repo.list({q,limit:12});
  const rank=page.tools.findIndex(t=>t.slug===slug)+1;
  checks.push({kind,q,slug,before:Number(old)||null,after:rank||null,total:page.total,first:page.tools.slice(0,3).map(t=>t.slug)});
}
let clippedWords=0,repairedWords=0,changed=0,continued=0,cursor;
const seen=new Set();
do {
  const page=await repo.list({limit:48,cursor});
  for(const t of page.tools) {
    assert.ok(!seen.has(t.slug) && !('description' in t) && !('summary_context' in t) && !('sources' in t));
    seen.add(t.slug);
    const prev=raw.get(t.slug);
    const clipped=prev.summary.length===160 && prev.description.startsWith(prev.summary) && /^[a-z]{2}$/i.test(prev.description.slice(159,161));
    if(clipped)clippedWords++;
    if(t.summary!==prev.summary){
      changed++;
      if(clipped)repairedWords++;
      if(t.summary.endsWith('…'))continued++;
      assert.equal(t.summary,(await repo.get(t.slug)).summary);
      assert.ok(t.summary.length>=40 && t.summary.length<=160 && t.summary.isWellFormed());
      assert.ok(prev.description.replace(/\s+/g,' ').startsWith(t.summary.replace(/…$/u,'')));
      assert.equal(t.contentVersion,prev.contentVersion);
    }
  }
  cursor=page.nextCursor;
} while(cursor);
assert.equal(seen.size,source.length);
assert.equal(clippedWords,repairedWords);
const results={size:seen.size,clippedWords,repairedWords,changed,continued,checks};
console.log(JSON.stringify(results,null,2));
DB.sqlite.close();
