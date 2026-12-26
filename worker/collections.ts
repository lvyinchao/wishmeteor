import { escapeHtml as e } from '../src/lib/html.ts';
import type { CatalogRepository } from './catalog.ts';

interface Guide {
  slug:string; title:string; short:string; description:string; check:string;
  picks:Record<string,string>;
}

const guides:Guide[]=[
  {
    slug:'subtitle-timing',title:'Time and translate subtitles',short:'Subtitles',
    description:'Start with what you have in hand. An existing subtitle file, a recording and a video with burned-in captions call for different workflows.',
    check:'Use the same one-minute clip with ten cues, two voices and a proper name. Check the first and last cue against the audio, then open the export in a second player.',
    picks:{
      timedsubs:'For a finished script, align the lines to speech and review the cue boundaries.',
      'polylark-e8a39f24':'For a translated walkthrough, check whether the labels on screen also need translation.',
      geeklink:'For captions already rendered into the video, start with desktop OCR.',
    },
  },
  {
    slug:'pdf-to-markdown',title:'Convert a PDF to Markdown',short:'PDF to Markdown',
    description:'Decide whether you need selectable text, OCR for scanned pages or a repeatable workflow for a folder of documents.',
    check:'Check the column order on page one. On page two, see whether the scanned receipt includes the seal number ZK-8042. A separate OCR step may be needed. Check the upload settings before using private files.',
    picks:{
      'pdf-to-markdown-org':'To fix a single document, compare the original page with the rendered Markdown.',
      'pdf-to-md':'For selectable text, try local extraction first. Check page credits before switching to cloud OCR.',
      'sygal-c6444760':'For repeated conversions, review the desktop and command-line options and the choice of OCR provider.',
    },
  },
  {
    slug:'speech-cleanup',title:'Remove background noise from speech',short:'Audio cleanup',
    description:'Choose between cleaning up a recording, extracting speech from video and processing a live conversation.',
    check:'Use a recording with five seconds of room tone and a quiet sentence. Listen at matched volume for missing consonants, changes in voice and cuts between words.',
    picks:{
      'audio-cleaner-io':'For recorded speech, compare standard cleanup with voice isolation.',
      'background-noise-remover':'For video, preview the audio result and check which parts of the file leave the device.',
      'clarity-1-by-kugelaudio':'For live voice agents, check speech clarity and delay on an actual call.',
    },
  },
];

export interface Collection {
  slug:string; title:string; description:string; slugs:string[]; guide?:Guide;
}

// A managed collection always takes precedence, including an explicit withdrawal.
// Resolve membership once in D1 so the hub, shortcuts and sitemap never advertise empty groups.
export async function collections(repo:CatalogRepository):Promise<Collection[]> {
  const defaults=guides.map(g=>({slug:g.slug,slugs:Object.keys(g.picks)}));
  const rows=await repo.db.prepare(`WITH groupset AS (
    SELECT slug,title,description,tool_slugs_json AS ids,0 AS builtin,updated_at FROM collections WHERE approved=1
    UNION ALL
    SELECT json_extract(value,'$.slug'),'','',json_extract(value,'$.slugs'),1,''
    FROM json_each(?) WHERE NOT EXISTS (SELECT 1 FROM collections WHERE slug=json_extract(value,'$.slug'))
  )
  SELECT g.slug,g.title,g.description,g.builtin,t.slug AS member
    FROM groupset g JOIN json_each(g.ids) i JOIN managed_tools t ON t.slug=i.value
    WHERE t.approved=1 AND t.status!='archived' ORDER BY g.builtin DESC,g.updated_at DESC,g.slug,i.key`)
    .bind(JSON.stringify(defaults)).all<{slug:string;title:string;description:string;builtin:number;member:string}>();
  const result=new Map<string,Collection>();
  for(const row of rows.results){
    const guide=row.builtin?guides.find(g=>g.slug===row.slug):undefined;
    const group=result.get(row.slug) ?? {slug:row.slug,title:guide?.title ?? row.title,description:guide?.description ?? row.description,slugs:[],guide};
    group.slugs.push(row.member);
    result.set(row.slug,group);
  }
  return [...result.values()];
}

const weekly='/blog/launch-weekly-2026-12-20';
const tests=new Map([
  ['barcodeworkbench','1-barcodeworkbench-catches-the-bad-row-and-still-prints-the-rest'],
  ['sciloom','2-sciloom-shows-where-a-count-stopped-making-sense'],
  ['timedsubs','3-timedsubs-takes-a-reviewer-back-to-the-original-sentence'],
  ['photo2manual','4-photo2manual-keeps-a-correction-small'],
  ['tiled-printing','5-tiled-printing-makes-the-cost-of-a-bigger-poster-visible'],
]);
export function reading(slug:string):string {
  const fragment=tests.get(slug);
  if(fragment)return `<a href="${weekly}#${fragment}">Read the Launch Weekly test</a>`;
  if(slug==='polylark-e8a39f24')return '<a href="/blog/polylark-video-translation">Read the PolyLark walkthrough</a>';
  return '';
}

export function collectionLinks(groups:Collection[],slug?:string):string {
  const links=groups.filter(group=>!slug||group.slugs.includes(slug)).slice(0,3)
    .map(group=>`<a href="/collections/${e(group.slug)}">${e(slug?group.title:group.guide?.short ?? group.title)}</a>`);
  const article=slug&&reading(slug);
  if(article)links.push(article);
  return links.length?`<nav class="task-links" aria-label="Related guides"><span>${slug?'Explore':'Try'}</span>${links.join('')}</nav>`:'';
}

/** Findings are tied to the tested entries and fixture, never to a future replacement. */
export function sampleCheck(group:Collection):string {
  if(group.guide?.slug!=='pdf-to-markdown')return '';
  const observed=group.slugs.includes('pdf-to-markdown-org')&&group.slugs.includes('pdf-to-md');
  return `<section class="sample-check" id="sample-check">
    <p class="eyebrow">Two-page sample${observed?' · Tested December 26, 2026':''}</p>
    <h2>Can you tell an empty cell from a zero?</h2>
    <p>Our fictional ferry log leaves the passenger count blank for Silver Tern. The harbor launch has a recorded zero. Look for that difference in the converted table.</p>
    ${observed?`<p>We tried the free browser modes on the same file. PDFToMarkdown’s Local Fast mode warned about the layout and mixed the two columns line by line. PDF to MD kept the two sections in order but joined some words across line breaks.</p>
    <p>Both kept the footnote text and page break, lost the table structure and missed the seal number in the scanned receipt. If empty cells matter, compare the result with the original before importing it into a spreadsheet. This test covered one document and excluded cloud OCR.</p>`:''}
    <a class="text-link" href="/samples/north-pier.pdf" download>Download the test PDF (33 KB) ↓</a>
  </section>`;
}
