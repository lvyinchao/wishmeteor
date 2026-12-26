/**
 * Read public screenshot URLs from an approved directory snapshot. Write
 * locally only. See scripts/screenshot-previews.md for review and staging.
 */
import { mkdir,readFile,writeFile } from 'node:fs/promises';
import { dirname,join } from 'node:path';
import sharp from 'sharp';
import { PREVIEW_WIDTHS,SCREENSHOT_KEY,SCREENSHOT_MAX,previewKey,screenshotPath } from '../worker/screenshot-variants.ts';

const origin='https://wishmeteor.net';
async function save(directory,key,bytes){
  const path=join(directory,key);
  await mkdir(dirname(path),{recursive:true});
  await writeFile(path,bytes);
}

async function download(key){
  const response=await fetch(origin+screenshotPath(key),{redirect:'error',signal:AbortSignal.timeout(20000)});
  if(response.status!==200||!response.body||!response.headers.get('cache-control')?.includes('public'))
    throw new Error('Unavailable or private screenshot '+key+' ('+response.status+')');
  const httpEtag=response.headers.get('etag');
  if(!httpEtag||!previewKey(key,httpEtag,320))throw new Error('Unexpected source ETag for '+key);
  const chunks=[];
  let length=0;
  for await(const chunk of response.body){
    length+=chunk.byteLength;
    if(length>SCREENSHOT_MAX)throw new Error('Oversize screenshot '+key);
    chunks.push(chunk);
  }
  return {bytes:Buffer.concat(chunks),httpEtag};
}

export async function preparePreviews(snapshot,directory,limit,load=download){
  const rows=snapshot[0].results.filter(row=>{
    const t=JSON.parse(row.content_json);
    return t.approved===true&&t.status!=='archived';
  }).sort((a,b)=>b.published_at.localeCompare(a.published_at)||a.slug.localeCompare(b.slug));
  const images=[];
  for(const row of rows.slice(0,limit)){
    const {slug,coverImage}=JSON.parse(row.content_json);
    if(!coverImage?.startsWith(screenshotPath('')))continue;
    const key=coverImage.slice(screenshotPath('').length);
    if(!SCREENSHOT_KEY.test(key))throw new Error('Invalid screenshot reference for '+slug);
    const {bytes,httpEtag}=await load(key);
    if(!previewKey(key,httpEtag,320)||!bytes.length||bytes.length>SCREENSHOT_MAX)throw new Error('Invalid screenshot source for '+slug);
    const source=sharp(bytes,{limitInputPixels:40_000_000,failOn:'error'});
    const metadata=await source.metadata();
    if(!['png','jpeg','webp'].includes(metadata.format))throw new Error('Unsupported screenshot type for '+slug);
    const variants=[];
    for(const width of PREVIEW_WIDTHS){
      const derivedKey=previewKey(key,httpEtag,width);
      const {data,info}=await source.clone().rotate().resize({width,withoutEnlargement:true}).webp({quality:80}).toBuffer({resolveWithObject:true});
      await save(directory,derivedKey,data);
      variants.push({width,key:derivedKey,bytes:data.length,pixelWidth:info.width,pixelHeight:info.height});
    }
    await save(directory,key,bytes);
    images.push({slug,key,httpEtag,bytes:bytes.length,variants});
  }
  const manifest={images};
  await save(directory,'manifest.json',JSON.stringify(manifest,null,2)+'\n');
  return manifest;
}

if(import.meta.main){
  const [source,directory,count='12']=process.argv.slice(2);
  if(!source||!directory||!Number.isSafeInteger(Number(count))||Number(count)<1)
    throw new Error('Usage: node scripts/prepare-screenshot-previews.mjs public-catalog.json output/previews [limit]');
  const {images}=await preparePreviews(JSON.parse(await readFile(source,'utf8')),directory,Number(count));
  console.log(images.length+' public screenshots, '+images.reduce((n,img)=>n+img.variants.length,0)+' local WebP previews');
}
