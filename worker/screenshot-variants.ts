export const SCREENSHOT_MAX=5*1024*1024;
export const SCREENSHOT_KEY=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(png|jpg|webp)$/;
export const screenshotPath=(key:string)=>'/api/product-screenshots/'+key;
export const PREVIEW_WIDTHS=[320,640] as const;
export type PreviewWidth=typeof PREVIEW_WIDTHS[number];

// The path is internal to R2. A new source ETag invalidates both sizes
// without changing or exposing the public screenshot identifier.
export function previewKey(key:string,httpEtag:string,width:PreviewWidth):string|null {
  const version=/^"([A-Za-z0-9][A-Za-z0-9._-]{0,127})"$/.exec(httpEtag);
  if(!version||!SCREENSHOT_KEY.test(key)||!PREVIEW_WIDTHS.includes(width))return null;
  return 'previews/v1/'+key+'/'+version[1]+'/'+width+'.webp';
}
