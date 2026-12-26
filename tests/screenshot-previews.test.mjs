import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp,readFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { environment,googleRequest,screenshotBytes,submit } from './harness.mjs';
import { call,store,tool } from './fixtures.mjs';
import { previewKey,screenshotPath } from '../worker/screenshot-variants.ts';
import { preparePreviews } from '../scripts/prepare-screenshot-previews.mjs';

async function listed(){
  const env=environment(),email='picture-test@gmail.com';
  env.EMAIL=undefined;
  const cookie=(await googleRequest(env,email)).headers.get('set-cookie').split(';')[0];
  const response=await submit(env,{name:'Screenshot',url:'https://screenshot-project.com',email,category:'ai-coding',notes:tool().description,own:'yes'},{cookie});
  assert.equal(response.status,201);
  const {screenshot_key:key}=env.DB.sqlite.prepare('SELECT screenshot_key FROM submissions').get();
  const url=screenshotPath(key),bucket=env.PRODUCT_SCREENSHOTS;
  env.DB.sqlite.exec("UPDATE submissions SET verdict='approved',approved_slug='screenshot-project'");
  store(env,tool('screenshot-project',{coverImage:url}));
  const original=bucket.get,history=[];
  const info={httpEtag:'"r2-v1"'};
  bucket.get=async k=>{
    history.push(['get',k]);
    const object=await original(k);
    if(object&&k===key)object.httpEtag=info.httpEtag;
    return object;
  };
  bucket.head=async k=>{
    history.push(['head',k]);
    return bucket.objects.has(k)?info:null;
  };
  const put=async(width,contentType='image/webp')=>{
    const derived=previewKey(key,info.httpEtag,width);
    await bucket.put(derived,Buffer.from('preview-'+width),{httpMetadata:{contentType}});
    return derived;
  };
  return {env,url,key,cookie,bucket,info,history,put};
}

test('only versioned public previews use R2 variants, with source fallback and conditional HEAD',async()=>{
  const {env,url,key,bucket,info,history,put}=await listed();
  const derived=await put(320);
  const full=await call(env,url);
  assert.equal(full.headers.get('content-type'),'image/png');
  assert.deepEqual(history,[['get',key]]);
  assert.deepEqual(Buffer.from(await full.arrayBuffer()),screenshotBytes);
  const small=await call(env,url+'?w=320');
  assert.equal(small.headers.get('content-type'),'image/webp');
  assert.match(small.headers.get('cache-control'),/must-revalidate/);
  assert.equal(await small.text(),'preview-320');
  assert.deepEqual(history.slice(-2),[['head',key],['get',derived]]);
  const etag=small.headers.get('etag');
  assert.notEqual(etag,info.httpEtag);
  const head=await call(env,url+'?w=320',undefined,{method:'HEAD'});
  assert.equal(head.headers.get('etag'),etag);
  assert.equal(await head.text(),'');
  assert.equal((await call(env,url+'?w=320',undefined,{headers:{'if-none-match':etag}})).status,304);
  const fallback=await call(env,url+'?w=640');
  assert.equal(fallback.headers.get('etag'),info.httpEtag);
  assert.deepEqual(Buffer.from(await fallback.arrayBuffer()),screenshotBytes);
  await put(640,'text/html');
  assert.equal((await call(env,url+'?w=640')).headers.get('content-type'),'image/png');
  await put(640);
  assert.equal(await (await call(env,url+'?w=640')).text(),'preview-640');
  info.httpEtag='"r2-v2"';
  const replaced=await call(env,url+'?w=320',undefined,{headers:{'if-none-match':etag}});
  assert.equal(replaced.status,200);
  assert.equal(replaced.headers.get('etag'),info.httpEtag);
  assert.deepEqual(Buffer.from(await replaced.arrayBuffer()),screenshotBytes);
  info.httpEtag='"r2-v1"';
  await bucket.delete(key);
  assert.equal((await call(env,url+'?w=320')).status,404);
});

test('preview access is revoked before R2 lookup, including conditional requests, while owners retain private originals',async()=>{
  const {env,url,key,history,cookie,put}=await listed();
  await put(320);
  const etag=(await call(env,url+'?w=320')).headers.get('etag');
  for(const sql of [
    "UPDATE managed_tools SET content_json=json_set(content_json,'$.approved',json('false'))",
    "UPDATE managed_tools SET content_json=json_set(content_json,'$.approved',json('true'),'$.status','archived')",
    "UPDATE managed_tools SET content_json=json_remove(json_set(content_json,'$.status','active'),'$.coverImage')",
    "UPDATE managed_tools SET content_json=json_set(content_json,'$.coverImage','"+url+"'); UPDATE submissions SET verdict='rejected'",
  ]){
    env.DB.sqlite.exec(sql);
    history.length=0;
    for(const method of ['GET','HEAD'])
      assert.equal((await call(env,url+'?w=320',undefined,{method,headers:{'if-none-match':etag}})).status,404);
    assert.deepEqual(history,[]);
    const mine=await call(env,url+'?w=320',undefined,{cookie});
    assert.equal(mine.headers.get('cache-control'),'private, no-store');
    assert.equal(mine.headers.get('content-type'),'image/png');
    assert.deepEqual(history,[['get',key]]);
  }
});

test('untrusted request values cannot construct R2 paths or arbitrary widths',async()=>{
  const {env,url,key,history}=await listed();
  for(const value of ['','0','-320','10000','0320','320.0','320&w=640','320&w=320','320%2F..','320px']){
    assert.equal((await call(env,url+'?w='+value)).status,400,value);
  }
  assert.equal(previewKey(key,'"../v1"',320),null);
  assert.equal(previewKey(key,'"v1"',1280),null);
  assert.equal((await call(env,'/api/product-screenshots/previews%2Fv1%2Ffoo.webp?w=320')).status,404);
  assert.deepEqual(history,[]);
});

test('isolated preview generation skips private and external covers, preserves the source and strips metadata',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'wm-previews-'));
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const key=crypto.randomUUID()+'.png',coverImage=screenshotPath(key);
  const bytes=await sharp({create:{width:1200,height:600,channels:3,background:'#101627'}}).withMetadata().png().toBuffer();
  const rows=[
    tool('archived',{coverImage,status:'archived'}),tool('pending',{coverImage,approved:false}),
    tool('offsite',{coverImage:'https://example.com/example.png'}),tool('visible',{coverImage}),
  ].map(value=>({slug:value.slug,published_at:value.publishedAt,content_json:JSON.stringify(value)}));
  const loaded=[];
  const manifest=await preparePreviews([{results:rows}],dir,10,async k=>{
    loaded.push(k);return {httpEtag:'"source-1"',bytes};
  });
  assert.deepEqual(loaded,[key]);
  assert.deepEqual(JSON.parse(await readFile(join(dir,'manifest.json'),'utf8')),manifest);
  assert.deepEqual(await readFile(join(dir,key)),bytes);
  assert.deepEqual(manifest.images[0].variants.map(v=>v.width),[320,640]);
  for(const v of manifest.images[0].variants){
    assert.equal(v.key,'previews/v1/'+key+'/source-1/'+v.width+'.webp');
    const result=await sharp(join(dir,v.key)).metadata();
    assert.equal(result.format,'webp');
    assert.equal(result.width,v.width);
    assert.equal(result.height,v.width/2);
    assert.equal(result.exif,undefined);
  }
});
