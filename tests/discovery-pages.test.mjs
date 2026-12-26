import test from 'node:test';
import assert from 'node:assert/strict';
import {environment} from './harness.mjs';
import {call,store,tool,admin} from './fixtures.mjs';
import {softwareApplication} from '../src/lib/jsonld.ts';

function setup() {
  const env=environment();
  env.EMAIL=undefined;
  for(const slug of ['timedsubs','geeklink','polylark-e8a39f24','unrelated'])store(env,tool(slug));
  return env;
}

test('category aliases normalize in one hop and filtered pages stay discoverable without being indexed', async()=>{
  const env=setup();
  for(const [from,to] of [
    ['/?category=ai-coding&utm_source=maker','/category/ai-coding?utm_source=maker'],
    ['/tools?category=ai-coding&page=2&pricing=free','/category/ai-coding/2?pricing=free'],
    ['/category/ai-coding?category=ai-chat','/category/ai-coding'],
    ['/new?category=all','/new'],
  ]){
    const response=await call(env,from);
    assert.equal(response.status,308);
    assert.equal(response.headers.get('location'),to);
  }
  for(const url of ['/new?q=absent-term','/new?pricing=paid','/category/ai-coding?origin=curated','/new?sort=popular','/new?limit=3','/compare?slugs=geeklink']){
    const html=await (await call(env,url)).text();
    assert.match(html,/content="noindex,follow"/,url);
    assert.match(html,/data-measurement-id=/,url);
    assert.doesNotMatch(html,/data-private="true"/,url);
    assert.doesNotMatch(html,/<title>[^<]*absent-term/);
  }
  for(const url of ['/','/category/ai-coding','/new?sort=newest&utm_source=test']){
    assert.doesNotMatch(await (await call(env,url)).text(),/name="robots"/);
  }
  const data=await (await call(env,'/api/content?view=cards&category=ai-coding&sort=newest&q=timedsubs')).json();
  assert.equal(data.pageUrl,'/category/ai-coding?q=timedsubs&sort=newest');
  assert.equal(data.heading,'Search in Coding');
  assert.ok(data.pageTitle.includes(data.heading));
  const error=await call(env,'/tool/missing');
  assert.match(await error.text(),/data-private="true"/);
});

test('a collection links to a real comparison, evidence and an attributed official visit for each visible product', async()=>{
  const env=setup(),path='/collections/subtitle-timing';
  for(const page of ['/','/collections','/sitemap-pages.xml','/tool/timedsubs']) {
    assert.ok((await (await call(env,page)).text()).includes(path),page);
  }
  const html=await (await call(env,path)).text();
  assert.equal((html.match(/data-placement="collection" data-task="subtitle-timing"/g)||[]).length,3);
  assert.match(html,/launch-weekly-2026-12-20/);
  assert.match(html,/href="\/compare\?slugs=timedsubs,polylark-e8a39f24,geeklink&amp;task=subtitle-timing"/);
  const compare=await (await call(env,'/compare?slugs=timedsubs,geeklink&task=subtitle-timing')).text();
  assert.equal((compare.match(/data-placement="compare" data-task="subtitle-timing"/g)||[]).length,2);
  assert.match(compare,/When to use it/);
  assert.match(compare,/rel="noopener nofollow ugc" target="_blank" data-outbound/);
  const wrong=await (await call(env,'/compare?slugs=unrelated&task=subtitle-timing')).text();
  assert.doesNotMatch(wrong,/data-task=|When to use it/);
});

test('a managed withdrawal wins over a baked-in guide and unlisted products disappear from all collection surfaces', async()=>{
  const env=setup(),path='/collections/subtitle-timing';
  const save=async approved=>{
    const response=await admin(env,'/api/admin'+path,{title:'Custom <test>',description:'Updated task description.',slugs:['geeklink','unrelated'],approved},{method:'PUT'});
    assert.equal(response.status,200);
  };
  await save(false);
  assert.equal((await call(env,path)).status,404);
  assert.ok(!(await (await call(env,'/sitemap-pages.xml')).text()).includes(path));
  await save(true);
  env.DB.sqlite.prepare("UPDATE managed_tools SET content_json=json_set(content_json,'$.approved',json('false')) WHERE slug='geeklink'").run();
  const page=await (await call(env,path)).text();
  assert.match(page,/Custom &lt;test&gt;/);
  assert.match(page,/href="\/tool\/unrelated"/);
  assert.doesNotMatch(page,/geeklink|timedsubs|<test>|Compare 2 tools/);
  env.DB.sqlite.prepare("UPDATE managed_tools SET content_json=json_set(content_json,'$.status','archived') WHERE slug='unrelated'").run();
  assert.equal((await call(env,path)).status,404);
  for(const url of ['/','/collections','/sitemap-pages.xml'])assert.ok(!(await (await call(env,url)).text()).includes(path),url);
});

test('product excerpts, responsive screenshots and outbound actions have the expected source', async()=>{
  const env=setup();
  const example=tool('showcase',{wish:{makerWish:'My private aspiration'},coverImage:'/api/product-screenshots/11111111-2222-3333-4444-555555555555.jpg'});
  store(env,example);
  const html=await (await call(env,'/')).text();
  assert.ok(html.includes(example.summary));
  assert.doesNotMatch(html,/My private aspiration/);
  assert.match(html,/\?w=320 320w,[^"]+\?w=640 640w/);
  assert.match(html,/data-placement="catalog"/);
  const detail=await (await call(env,'/tool/showcase')).text();
  for(const placement of ['detail','source','related'])assert.ok(detail.includes('data-placement="'+placement+'"'));
  assert.ok(detail.indexOf('Visit official site')<detail.indexOf('class="product-cover"'));
});

test('listing updates supply software dates, unsupported details stay absent',()=>{
  for(const [category,expected] of Object.entries({'sports-fitness':'SportsApplication','maker-tools':'UtilitiesApplication','education-learning':'EducationalApplication','business-services':'BusinessApplication','marketing-growth':'BusinessApplication',uncategorized:undefined})){
    const value=softwareApplication(tool('metadata',{category,pricing:'open-source',lastVerifiedAt:'2026-01-01',updatedAt:'2026-01-03 15:16:17'}),'/tool/metadata');
    assert.equal(value.applicationCategory,expected);
    assert.equal(value.dateModified,'2026-01-03');
    assert.equal(value.operatingSystem,undefined);
    assert.equal(value.offers,undefined);
  }
});

test('the PDF experiment is attached to the tested pair and respects withdrawal',async()=>{
  const env=setup();
  const page=async()=>await (await call(env,'/collections/pdf-to-markdown')).text();
  store(env,tool('pdf-to-md'));
  assert.doesNotMatch(await page(),/Both kept the footnote/);
  store(env,tool('pdf-to-markdown-org'));
  const html=await page();
  assert.match(html,/href="\/samples\/north-pier.pdf" download/);
  assert.match(html,/Both kept the footnote/);
  assert.equal((await call(env,'/collections/subtitle-timing')).status,200);
  assert.doesNotMatch(await (await call(env,'/collections/subtitle-timing')).text(),/north-pier.pdf/);
});
