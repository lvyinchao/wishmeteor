import test from 'node:test';
import assert from 'node:assert/strict';
import { environment,googleRequest,submit } from './harness.mjs';
import { call,tool,store } from './fixtures.mjs';
import { CatalogRepository } from '../worker/catalog.ts';
import { descriptionSummary,displaySummary } from '../src/lib/product-summary.ts';

function sandbox() {
  const env=environment();
  env.EMAIL=undefined;
  return env;
}
async function cookieFor(env,email) {
  const response=await googleRequest(env,email);
  assert.equal(response.status,200);
  return response.headers.get('set-cookie').split(';')[0];
}
const slugs=page=>page.tools.map(t=>t.slug);

test('directory searches resolve canonical sites, aliases and individual hosted projects',async()=>{
  const env=sandbox(),catalog=new CatalogRepository(env.DB);
  for(const [slug,url] of [
    ['source','https://docs.homepage.com/start'],
    ['one','https://github.com/developer/one'],
    ['two','https://github.com/developer/two'],
    ['app','https://apps.apple.com/us/app/name/id123'],
    ['other-app','https://apps.apple.com/us/app/name/id456'],
  ]) store(env,tool(slug,{url}));
  store(env,tool('private',{approved:false}));
  store(env,tool('archived',{status:'archived'}));
  env.DB.sqlite.prepare('INSERT INTO product_identity_aliases(alias_key,slug,source_url,reason,created_at) VALUES(?,?,?,?,?)')
    .run('formerly.com','source','https://formerly.com','original domain',new Date().toISOString());
  for(const [q,expected] of [
    ['homePage.com',['source']],['https://www.homepage.com/docs/?ref=reader#faq',['source']],
    ['formerly.com',['source']],['github.com/developer/one.git',['one']],
    ['https://github.com/developer/TWO/issues',['two']],['github.com/developer/three',[]],
    ['apps.apple.com/de/app/translated/id123',['app']],['private.com',[]],['archived.com',[]]
  ])assert.deepEqual(slugs(await catalog.list({q})),expected,q);
  assert.equal((await catalog.list({q:'github.com'})).total,2);
});

test('relevance sorts before pagination and both explicit sort modes are honored',async()=>{
  const env=sandbox(),catalog=new CatalogRepository(env.DB),q='Photo lab';
  const add=(slug,extra={})=>store(env,tool(slug,{publishedAt:'2026-06-02T00:00:00.000Z',...extra}));
  add('one',{name:'PhotoLab',publishedAt:'2026-06-01T00:00:00.000Z'});
  add('pro',{name:'Photo Lab Pro'});
  add('tagged',{tags:['photo lab']});
  for(const slug of ['beta','alpha'])add(slug,{summary:'A photo lab for documenting life through pictures.'});
  add('split',{name:'Photo Studio Lab'});
  add('latest',{description:'A photo lab for designers. '+tool().description,publishedAt:'2026-06-03T00:00:00.000Z'});
  add('popular',{description:'At this lab any photo can be developed. '+tool().description});
  add('missing-word',{name:'Photo editor',description:'A simple editor for pictures. '.repeat(12)});
  add('hidden',{name:'PhotoLab',approved:false});
  env.DB.sqlite.exec("UPDATE managed_tools SET trusted_star_count=12 WHERE slug='popular'");
  const expected=['one','pro','tagged','alpha','beta','split','latest','popular'];
  assert.deepEqual(slugs(await catalog.list({q})),expected);
  assert.equal(slugs(await catalog.list({q:'  PHOTO-Lab '}))[0],'one');
  assert.equal(slugs(await catalog.list({q,sort:'newest'}))[0],'latest');
  assert.equal(slugs(await catalog.list({q,sort:'popular'}))[0],'popular');
  for(const [order,first] of [['','one'],['&sort=newest','latest'],['&sort=popular','popular']]){
    const api=await (await call(env,'/api/content?q=Photo+lab&view=cards'+order)).json();
    assert.equal(slugs(api)[0],first);
    if(order)assert.ok(api.pageUrl.includes(order));
  }
  const first=await catalog.list({q,limit:2});
  assert.deepEqual(slugs(await catalog.list({q,limit:2,category:'all',pricing:'all',origin:'all',cursor:first.nextCursor})),expected.slice(2,4));
  for(const changes of [{q:'photo'},{q,category:'ai-coding'},{q,sort:'popular'}])
    await assert.rejects(()=>catalog.list({...changes,cursor:first.nextCursor}),/invalid-cursor/);
  const seen=[];
  let cursor;
  for(let page=1;page<=4;page++){
    const result=await catalog.list({q,limit:2,cursor});
    assert.equal(result.total,expected.length);
    assert.deepEqual(slugs(result),slugs(await catalog.list({q,limit:2,page})));
    seen.push(...slugs(result));
    cursor=result.nextCursor;
  }
  assert.equal(cursor,null);
  assert.deepEqual(seen,expected);
});

test('wildcards in search phrases are literal, empty input retains default ordering',async()=>{
  const env=sandbox(),catalog=new CatalogRepository(env.DB);
  store(env,tool('ordinary'));
  store(env,tool('symbol',{name:'10%_off'}));
  for(const q of ['%','_','%_off'])assert.deepEqual(slugs(await catalog.list({q})),['symbol']);
  assert.equal((await catalog.list({q:'   '})).total,2);
  assert.equal((await catalog.list({q:"' OR 1=1 --"})).total,0);
});

test('task nouns can match verbs in titles or tags without broadening incidental body mentions',async()=>{
  const env=sandbox(),catalog=new CatalogRepository(env.DB);
  store(env,tool('title',{name:'Speech Transcript'}));
  store(env,tool('tags',{tags:['speech','transcription']}));
  store(env,tool('literal',{name:'Transcribe Speech Online'}));
  store(env,tool('incidental',{name:'Transcript',description:'Mentions speech in passing. '+tool().description}));
  store(env,tool('translation',{name:'Document Translator'}));
  store(env,tool('generation',{tags:['icons','generation']}));
  assert.deepEqual(slugs(await catalog.list({q:'transcribe speech'})),['literal','title','tags']);
  assert.deepEqual(slugs(await catalog.list({q:'translate document'})),['translation']);
  assert.deepEqual(slugs(await catalog.list({q:'generate icons'})),['generation']);
});

test('six task words with filters and ranked cursor remain within the D1 limit of 100 parameters',async()=>{
  const env=sandbox(),catalog=new CatalogRepository(env.DB);
  const filters={q:'translate annotate generate transcribe audio documents',category:'ai-coding',pricing:'freemium',origin:'curated',limit:1};
  for(const slug of ['first','second'])store(env,tool(slug,{name:'Translation Annotation Generation Transcript Audio Documents'}));
  const page=await catalog.list(filters);
  assert.ok(page.nextCursor);
  const second=await catalog.list({...filters,cursor:page.nextCursor});
  assert.equal(second.tools.length,1);
  assert.notEqual(second.tools[0].slug,page.tools[0].slug);
  const query=env.DB.queries.findLast(row=>row.sql.includes('LIMIT ? OFFSET ?'));
  assert.match(query.sql,/relevance</);
  assert.ok(query.values.length<=100,'D1 parameter count: '+query.values.length);
  assert.ok(env.DB.queries.every(row=>row.values.length<=100));
});

test('generated summaries end on a sentence or clean continuation and preserve separate editorial copy',()=>{
  const first='Readers compare v2.1 on example.org and U.S. editions here.';
  assert.equal(descriptionSummary(first+'\n\n'+tool().description),first);
  const sentence='产品摘要应在语义完整的句子后结束，长段落可保留在产品详情页供读者进一步了解具体功能。';
  assert.equal(descriptionSummary(sentence.repeat(10)),sentence);
  const continuation=descriptionSummary('paper notes '.repeat(40));
  assert.match(continuation,/ (paper|notes)…$/);
  assert.ok(continuation.length<=160);
  const clause='A local file viewer can organize photos and quickly preview documents without uploading them';
  assert.equal(descriptionSummary(clause+', while '+'sorting the rest '.repeat(12)),clause+'…');
  assert.ok(descriptionSummary('and '.repeat(100)).length>=40);
  assert.ok(descriptionSummary('🌙'.repeat(100)).isWellFormed());
  const own='A'.repeat(160),exact='B'.repeat(159)+'.';
  assert.equal(displaySummary(own,tool().description),own);
  assert.equal(displaySummary(exact,exact+' '+tool().description),exact);
});

test('legacy summaries agree across public projections without changing stored descriptions, events, or versions',async()=>{
  const env=sandbox(),catalog=new CatalogRepository(env.DB),value=tool('existing');
  value.summary=value.description.slice(0,160);
  store(env,value);
  env.DB.sqlite.prepare('INSERT INTO tool_events(slug,kind,name,summary,category,created_at) VALUES(?,?,?,?,?,?)')
    .run(value.slug,'published',value.name,value.summary,value.category,value.publishedAt);
  const expected=descriptionSummary(value.description);
  assert.notEqual(expected,value.summary);
  const before=await catalog.version();
  const api=await (await call(env,'/api/content')).json();
  const recent=(await catalog.events())[0];
  for(const row of [api.tools[0],(await catalog.list()).tools[0],recent]){
    assert.equal(row.summary,expected);
    for(const field of ['description','sources','summary_context','relevance'])assert.ok(!(field in row),field);
  }
  for(const row of [await catalog.get(value.slug),(await catalog.bySlugs([value.slug]))[0]]){
    assert.equal(row.summary,expected);
    assert.equal(row.description,value.description);
    assert.equal(row.contentVersion,value.contentVersion);
  }
  const html=await (await call(env,'/tool/'+value.slug)).text();
  assert.ok(html.includes('name="description" content="'+expected+'"'));
  assert.ok(html.includes('property="og:description" content="'+expected+'"'));
  assert.equal((await catalog.adminPage()).tools[0].summary,value.summary);
  assert.deepEqual(await catalog.get(value.slug,true),value);
  assert.equal(env.DB.sqlite.prepare('SELECT summary FROM tool_events').get().summary,value.summary);
  assert.deepEqual(await catalog.version(),before);
});

test('account flags are private per account and follow current product visibility',async()=>{
  const env=sandbox(),path='/api/account/projects',value=tool('shared');
  value.summary=value.description.slice(0,160);
  store(env,value);
  store(env,tool('private',{approved:false}));
  const read=(cookie,slug='shared')=>call(env,path+'/'+slug,undefined,{cookie});
  assert.equal((await read()).status,401);
  const cookie=await cookieFor(env,'catalog-user@gmail.com');
  for(const slug of ['private','absent'])assert.equal((await read(cookie,slug)).status,404);
  const defaults={bookmarked:false,following:false};
  assert.deepEqual(await (await read(cookie)).json(),defaults);
  const flags={bookmarked:true,following:false};
  assert.equal((await call(env,path+'/shared',flags,{method:'PUT',cookie})).status,200);
  const response=await read(cookie);
  assert.match(response.headers.get('cache-control'),/no-store/);
  assert.deepEqual(await response.json(),flags);
  assert.deepEqual(await (await read(await cookieFor(env,'unrelated-user@gmail.com'))).json(),defaults);
  const saved=(await (await call(env,path,undefined,{cookie})).json()).projects;
  assert.equal(saved[0].tool.summary,descriptionSummary(value.description));
  const put=payload=>call(env,path+'/shared',payload,{method:'PUT',cookie});
  for(const input of [{},{following:null},{bookmarked:1},{following:false,bookmarked:'true'}])
    assert.equal((await put(input)).status,400);
  assert.deepEqual(await (await put({following:true})).json(),{ok:true,bookmarked:true,following:true});
  assert.deepEqual(await (await put({following:false})).json(),{ok:true,...flags});
  assert.deepEqual(await (await put({bookmarked:false})).json(),{ok:true,...defaults});
  assert.deepEqual(await (await read(cookie)).json(),defaults);
  env.DB.sqlite.exec("UPDATE managed_tools SET content_json=json_set(content_json,'$.status','archived') WHERE slug='shared'");
  assert.equal((await read(cookie)).status,404);
  assert.equal((await put({following:true})).status,404);
});

test('automatic publishing saves a complete generated sentence and preserves the submitted notes',async()=>{
  const env=sandbox(),email='lvyinchao@gmail.com',cookie=await cookieFor(env,email);
  const input={name:'Automated catalog sample',url:'https://catalog-sample.net',email,category:'ai-coding',notes:tool().description,own:'yes'};
  const response=await submit(env,input,{cookie});
  assert.equal(response.status,201);
  assert.equal((await response.json()).status,'published');
  const published=JSON.parse(env.DB.sqlite.prepare('SELECT content_json FROM managed_tools').get().content_json);
  assert.equal(published.summary,descriptionSummary(input.notes));
  assert.equal(published.description,input.notes);
  assert.equal(env.DB.sqlite.prepare('SELECT summary FROM tool_events').get().summary,published.summary);
});
