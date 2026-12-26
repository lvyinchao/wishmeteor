import { SITE } from '../src/lib/site.ts';
import { collections,collectionLinks,reading,sampleCheck,type Collection } from './collections.ts';
import { publicDocument } from '../src/lib/public-shell.ts';
import { escapeHtml as e } from '../src/lib/html.ts';
import { CATEGORY_NAMES,PRICING,PRICING_LABELS,SLUG_RE,type Tool,type ToolSummary } from '../src/lib/tool-schema.ts';
import { outboundRel,linkPolicyMessage } from '../src/lib/link-policy.ts';
import { productCoverSources,productCoverLabel } from '../src/lib/product-covers.ts';
import { itemList,softwareApplication,website } from '../src/lib/jsonld.ts';
import { CatalogRepository,type CatalogFilters,type CatalogPage } from './catalog.ts';
import { HttpError,json } from './http.ts';
import type { Env } from './env.ts';
import { urlset,sitemapIndex,SITEMAP_PAGES,SITEMAP_TOOL_LIMIT,sitemapDate } from '../src/lib/sitemap.mjs';
import { directoryPageUrl,isDirectoryPath } from '../src/lib/directory-url.ts';

export function filtersFrom(url:URL):CatalogFilters {
  const p=url.searchParams,sort=p.get('sort') || undefined,pricing=p.get('pricing') ?? '',origin=p.get('origin') ?? '';
  let category=p.get('category') ?? '';
  const route=/^\/category\/([a-z0-9-]+)/.exec(url.pathname);if(route)category=route[1];
  if(category&&category!=='all'&&!Object.hasOwn(CATEGORY_NAMES,category))throw new HttpError('unknown-category',404);
  if(pricing&&pricing!=='all'&&!PRICING.includes(pricing as typeof PRICING[number]))throw new HttpError('invalid-pricing');
  if(origin&&!['all','submitted','curated'].includes(origin))throw new HttpError('invalid-origin');
  if(sort&&!['newest','popular'].includes(sort))throw new HttpError('invalid-sort');
  const routePage=/\/(\d+)\/?$/.exec(url.pathname),page=Number(p.get('page') ?? routePage?.[1] ?? 1);
  if(!Number.isSafeInteger(page)||page<1||page>100_000)throw new HttpError('invalid-page');
  const limit=Number(p.get('limit') ?? 12);if(!Number.isSafeInteger(limit)||limit<1||limit>48)throw new HttpError('invalid-limit');
  return {q:p.get('q') ?? '',category,pricing,origin,sort:sort as CatalogFilters['sort'],page,limit,cursor:p.get('cursor') ?? undefined};
}
export function directoryRedirect(url:URL):Response|null {
  if(!isDirectoryPath(url.pathname))return null;
  const filters=filtersFrom(url),target=directoryPageUrl(url,filters.page ?? 1);
  // Leave query-only changes alone; normalize aliases, page parameters and trailing slashes in one hop.
  if(target.pathname===url.pathname&&!url.searchParams.has('page')&&!url.searchParams.has('category'))return null;
  // Preserve tracking and search parameters when normalizing category and page aliases.
  target.search=url.search;target.searchParams.delete('page');target.searchParams.delete('category');
  return new Response(null,{status:308,headers:{location:target.pathname+target.search}});
}
const opt=(value:string,label:string,selected:string)=>`<option value="${e(value)}"${value===selected?' selected':''}>${e(label)}</option>`;
function preview(tool:Tool|ToolSummary,eager=false):string {
  const image=tool.coverImage ?? `/tool-previews/${tool.slug}.jpg`;
  const uploaded=image.startsWith('/api/product-screenshots/'),source=uploaded?undefined:productCoverSources[tool.slug];
  const sizes=eager?'(max-width: 760px) 95vw, 540px':'(max-width: 660px) 92vw, (max-width: 1000px) 46vw, 390px';
  const responsive=uploaded
    ? `<source srcset="${e(image)}?w=320 320w, ${e(image)}?w=640 640w" sizes="${sizes}">`
    : `<source srcset="${e(image.replace(/\.jpg$/,'.webp'))}" type="image/webp">`;
  const label=uploaded?'Submitted product screenshot':source?productCoverLabel(source):'Product cover';
  return `<picture${source||uploaded?' class="product-interface-cover"':''}>${responsive}<img src="${e(image)}" alt="${e(label)} for ${e(tool.name)}" width="640" height="400" loading="${eager?'eager':'lazy'}" decoding="async" data-preview></picture>`;
}

export function productCard(tool:ToolSummary,placement:'catalog'|'related'='catalog'):string {
  return `<article class="card tool-showcase-card" data-catalog-item data-slug="${tool.slug}">
    <a class="tool-showcase-card__preview" href="/tool/${tool.slug}">${preview(tool)}</a>
    <div class="tool-showcase-card__content">
      <h3><a class="card-title" href="/tool/${tool.slug}">${e(tool.name)}</a></h3>
      <p>${e(tool.summary)}</p>
      <div class="card-meta">
        <a class="pill" href="/category/${tool.category}">${e(CATEGORY_NAMES[tool.category] ?? tool.category)}</a>
        <span class="pill">${e(PRICING_LABELS[tool.pricing])}</span>
      </div>
      <div class="product-actions">
        ${visit(tool,placement)}
        <button class="btn btn-quiet" type="button" data-compare="${tool.slug}" aria-pressed="false">Compare</button>
        <button class="star-vote" type="button" data-star-button aria-label="Light a star for ${e(tool.name)}" aria-pressed="false">
          <span class="star-vote__icon" aria-hidden="true">✦</span><span data-star-count>${tool.stars}</span><span data-star-label>Light a star</span>
        </button>
      </div>
    </div>
  </article>`;
}
export function pageLinks(url:URL,page:CatalogPage):string {
  const link=(n:number,label:string)=>{const base=new URL(url);if(base.pathname==='/')base.pathname='/new';base.searchParams.delete('cursor');const u=directoryPageUrl(base,n);return `<a class="catalog-page" href="${e(u.pathname+u.search)}" data-page="${n}">${label}</a>`;};
  return `<nav class="catalog-pagination" aria-label="Product pages">${page.page>1?link(page.page-1,'← Previous'):''}<span>Page ${page.page} of ${Math.max(1,Math.ceil(page.total/page.limit))}</span>${page.page*page.limit<page.total?link(page.page+1,'Next →'):''}</nav>`;
}
const SKY=`<div class="wish-hero__sky" aria-hidden="true"><span class="sky-orbit sky-orbit--outer"></span><span class="sky-orbit sky-orbit--inner"></span><span class="sky-moon"></span><span class="sky-star sky-star--one">✦</span><span class="sky-star sky-star--two">✧</span><span class="sky-star sky-star--three">✦</span><span class="sky-star sky-star--four">✧</span><span class="sky-trail"></span></div>`;
function directoryTitle(filters:CatalogFilters,page:number,home=false) {
  const category=filters.category&&filters.category!=='all'?CATEGORY_NAMES[filters.category]:'';
  const heading=filters.q?.trim()?(category?`Search in ${category}`:'Search results'):(category?`${category} tools`:'Explore tools');
  const pageTitle=home?'WishMeteor — Find and compare AI tools':`${heading}${page>1?` · Page ${page}`:''} — WishMeteor`;
  return {heading,pageTitle};
}

async function directory(request:Request,env:Env,repo:CatalogRepository):Promise<Response> {
  const url=new URL(request.url),filters=filtersFrom(url),page=await repo.list(filters);
  if(page.page>Math.max(1,Math.ceil(page.total/page.limit))){
    return html(publicDocument({title:'Directory page not found — WishMeteor',description:'This directory page does not exist.',path:'/404',noindex:true},
      '<section class="section"><h1>Directory page not found</h1><a href="/new">Browse projects</a></section>',env.GA_MEASUREMENT_ID),404);
  }
  const home=url.pathname==='/';
  const [categories,groups]=await Promise.all([repo.categories(),home?collections(repo):[]]);
  const pageUrl=directoryPageUrl(url,page.page),canonical=pageUrl.pathname+pageUrl.search;
  const {heading,pageTitle}=directoryTitle(filters,page.page,home&&!pageUrl.search);
  const count=[filters.category,filters.pricing,filters.sort,filters.origin].filter(f=>f&&f!=='all').length;
  const search=`<div class="search-row">
    <label class="catalog-search" for="catalog-search">
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
      <input id="catalog-search" name="q" type="search" value="${e(filters.q)}" maxlength="120" aria-label="Search tools by name, task or domain" placeholder="Name, task or domain" autocomplete="off">
      <kbd>⌘ K</kbd>
    </label>
    <button class="btn btn-primary" type="submit">Search</button>
  </div>`;
  const body=`<div class="catalog-section" id="wish-wall" data-catalog${home?' data-home':''}>
    <form class="catalog-controls" method="get" action="/new" data-catalog-form>
      ${home?`<section class="wish-hero" aria-labelledby="hero-title">
        ${SKY}
        <div class="wish-hero__copy">
          <h1 id="hero-title">Find the right AI tool<br><em>for your next project.</em></h1>
          ${search}
          ${collectionLinks(groups)}
        </div>
      </section>`:search}
      <div class="catalog-toolbar">
        <div class="catalog-heading">
          <${home?'h2':'h1'} id="catalog-title">${e(heading)}</${home?'h2':'h1'}>
          <p class="catalog-results" data-catalog-results data-total="${page.total}" role="status" aria-live="polite">${page.total.toLocaleString('en-US')} ${page.total===1?'tool':'tools'}</p>
        </div>
        <details data-catalog-filters${count?' open':''}>
          <summary>Filters <span data-filter-count>${count||''}</span></summary>
          <div class="catalog-selects">
            <label>Category<select name="category">${opt('','All categories',filters.category ?? '')}${categories.map(c=>opt(c.id,`${c.name} (${c.count})`,filters.category ?? '')).join('')}</select></label>
            <label>Pricing<select name="pricing">${opt('','Any pricing',filters.pricing ?? '')}${PRICING.map(p=>opt(p,PRICING_LABELS[p],filters.pricing ?? '')).join('')}</select></label>
            <label>Order<select name="sort">${opt('','Best match',filters.sort ?? '')}${opt('newest','Newest first',filters.sort ?? '')}${opt('popular','Most starred',filters.sort ?? '')}</select></label>
            <label>Source<select name="origin">${opt('','All sources',filters.origin ?? '')}${opt('submitted','Maker submissions',filters.origin ?? '')}${opt('curated','Editorial picks',filters.origin ?? '')}</select></label>
            <div class="filter-actions"><a href="/new" data-catalog-search-clear>Reset</a><button class="btn btn-quiet" type="submit">Apply</button></div>
          </div>
        </details>
      </div>
    </form>
    <div class="grid grid-cards" id="catalog-grid" data-catalog-grid>${page.tools.map(tool=>productCard(tool)).join('')}</div>
    <p class="catalog-empty" data-catalog-empty${page.tools.length?' hidden':''}>No tools found. Try a shorter name or <a href="/new" data-catalog-search-clear>clear the filters</a>.</p>
    <div data-catalog-pagination>${pageLinks(url,page)}</div>
    <p class="wish-wall__note" data-star-status role="status" aria-live="polite">Light a star to encourage a maker. Each browser can add one star per tool.</p>
  </div>
  <section class="closing-wish"><span class="closing-wish__spark" aria-hidden="true">✦</span>
    <div><h2>Building something?</h2><p>Share your tool with readers and make a wish for its launch.</p></div>
    <a class="btn btn-primary" href="/submit">Submit a tool ↗</a>
  </section>`;
  return html(publicDocument({
    title:pageTitle,description:home?SITE.description:`${heading} on WishMeteor. Compare features, pricing and sources, then visit the official site.`,
    path:canonical,noindex:!!pageUrl.search,privatePage:false,
    jsonLd:[itemList(page.tools,canonical,heading),...(home?[website('/')]:[])],
  },body,env.GA_MEASUREMENT_ID));
}

function visit(tool:Tool|ToolSummary,placement:string,task=''):string {
  return `<a class="btn btn-primary" aria-label="Visit ${e(tool.name)} official site" href="${e(tool.url)}" rel="${outboundRel(tool)}" target="_blank" data-outbound data-slug="${tool.slug}" data-placement="${placement}"${task?` data-task="${e(task)}"`:''}>${placement==='catalog'||placement==='related'?'Visit':'Visit official site'} ↗</a>`;
}

function comparisonLink(group:Collection):string {
  return group.slugs.length>1?`<a class="btn btn-ghost" href="/compare?slugs=${group.slugs.slice(0,3).join(',')}&amp;task=${e(group.slug)}">Compare ${group.slugs.length>3?'first ':''}${Math.min(group.slugs.length,3)} tools →</a>`:'';
}

async function collectionPage(env:Env,repo:CatalogRepository,path:string):Promise<Response> {
  const groups=await collections(repo);
  if(path==='/collections'){
    const cards=groups.map((group,i)=>`<article class="card collection">
      <p class="eyebrow">${String(i+1).padStart(2,'0')} / ${group.slugs.length} ${group.slugs.length===1?'tool':'tools'}</p>
      <h2><a href="/collections/${group.slug}">${e(group.title)} →</a></h2><p>${e(group.description)}</p>
      ${comparisonLink(group)}
    </article>`).join('');
    return html(publicDocument({title:'AI tool collections by task — WishMeteor',description:'Choose a workflow, check the inputs and compare tools side by side.',path},
      `<div class="page-head"><p class="eyebrow">Collections</p><h1>What do you want to do?</h1><p class="lede">Choose a task to compare tools, pricing and source notes.</p></div>
      <div class="grid grid-cards">${cards||'<p>Explore the <a href="/new">full directory</a> while we prepare more collections.</p>'}</div>`,env.GA_MEASUREMENT_ID));
  }
  const group=groups.find(g=>path==='/collections/'+g.slug);
  if(!group)return notFound(env);
  const tools=await repo.bySlugs(group.slugs);
  if(!tools.length)return notFound(env);
  const cards=tools.map(t=>`<article class="card collection" data-slug="${t.slug}" data-task="${group.slug}">
    <a class="tool-showcase-card__preview" href="/tool/${t.slug}">${preview(t)}</a>
    <h2><a href="/tool/${t.slug}">${e(t.name)}</a></h2>
    <span class="pill">${e(PRICING_LABELS[t.pricing])}</span>
    <p>${e(group.guide?.picks[t.slug] ?? t.summary)}</p>
    ${reading(t.slug)}
    <div class="collection-actions">${visit(t,'collection',group.slug)}<a href="/tool/${t.slug}">Details</a></div>
  </article>`).join('');
  const body=`<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/collections">Collections</a> / ${e(group.title)}</nav>
    <div class="collection-head"><h1>${e(group.title)}</h1><p class="lede">${e(group.description)}</p>${comparisonLink(group)}</div>
    <div class="grid grid-cards">${cards}</div>
    ${sampleCheck(group)}
    ${group.guide?`<section class="section"><h2>How to compare them</h2><p>${e(group.guide.check)}</p></section>`:''}
    <p class="section-intro">Tool descriptions come from public listings. We label hands-on tests separately. Check current pricing and file limits on each official site.</p>`;
  return html(publicDocument({title:group.title+' — WishMeteor',description:group.description,path,jsonLd:[itemList(tools,path,group.title)]},body,env.GA_MEASUREMENT_ID));
}
async function detail(env:Env,repo:CatalogRepository,slug:string):Promise<Response> {
  const tool=await repo.get(slug);if(!tool)return notFound(env);
  const [related,groups]=await Promise.all([repo.related(tool),collections(repo)]);
  const version=encodeURIComponent(tool.contentVersion ?? tool.updatedAt ?? ''),image=`/tool/${tool.slug}/card.png?v=${version}`;
  const description=tool.description.split(/\n\s*\n/).map(p=>`<p>${e(p).replace(/\n/g,'<br>')}</p>`).join('');
  const submittedScreenshot=tool.coverImage?.startsWith('/api/product-screenshots/');
  const coverSource=submittedScreenshot?undefined:productCoverSources[tool.slug];
  const coverCaption=submittedScreenshot?'<p class="product-cover-source">Submitted product screenshot</p>':coverSource?`<p class="product-cover-source">${e(productCoverLabel(coverSource))} · <a href="${e(coverSource.sourcePage)}" target="_blank"${coverSource.sourcePage===tool.url?' data-outbound data-placement="source"':''} rel="${coverSource.sourcePage===tool.url?outboundRel(tool):'noopener nofollow'}">Source</a></p>`:'';
  const body=`<nav class="breadcrumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/category/${tool.category}">${e(CATEGORY_NAMES[tool.category])}</a> / ${e(tool.name)}</nav>
    <section class="product-hero" data-slug="${tool.slug}">
      <div><p class="eyebrow">${e(CATEGORY_NAMES[tool.category])} · ${e(PRICING_LABELS[tool.pricing])}</p>
        <h1>${e(tool.name)}</h1>
        <p class="lede">${e(tool.summary)}</p>
        <div class="hero-cta">
          ${visit(tool,'detail')}
          <button type="button" class="btn btn-quiet" data-bookmark aria-pressed="false">Save project</button>
          <button type="button" class="btn btn-quiet" data-follow aria-pressed="false">Follow updates</button>
          <button class="btn btn-quiet" type="button" data-compare="${tool.slug}" aria-pressed="false">Compare</button>
          <button class="btn btn-quiet" type="button" data-share="${tool.slug}">Copy listing link</button>
        </div><p class="section-intro">${linkPolicyMessage(tool)} ${tool.lastVerifiedAt?`Last checked ${e(tool.lastVerifiedAt.slice(0,10))}.`:'No successful check recorded.'}</p>
        <p class="product-feedback" data-project-status role="status" aria-live="polite"></p>
      </div><div class="product-cover">${preview(tool,true)}${coverCaption}</div>
    </section>
    ${collectionLinks(groups,slug)}
    <dl class="product-facts">
      <div><dt>Category</dt><dd><a href="/category/${tool.category}">${e(CATEGORY_NAMES[tool.category])}</a></dd></div>
      <div><dt>Pricing</dt><dd>${e(PRICING_LABELS[tool.pricing])}</dd></div>
      <div><dt>Published</dt><dd>${e(tool.publishedAt?.slice(0,10) ?? tool.firstSeenAt)}</dd></div>
      <div><dt>Status</dt><dd>${e(tool.status)}</dd></div>
    </dl>
    <div class="product-story">
      <section><p class="eyebrow">${tool.origin==='submitted'?'Maker submission':'Editorial listing'}</p><h2>About the project</h2>${description}<div class="tag-list">${tool.tags.map(tag=>`<span class="pill">${e(tag)}</span>`).join('')}</div>
      </section>
      <aside><h2>Sources</h2><ul>${tool.sources.map(s=>`<li><a href="${e(s.url)}" target="_blank"${s.url===tool.url?' data-outbound data-placement="source"':''} rel="${s.url===tool.url?outboundRel(tool):'noopener nofollow'}">${e(s.title ?? s.type)}</a><br><small>${s.observedAt?`Observed ${e(s.observedAt)}`:'Observation date not recorded'}</small></li>`).join('')}</ul></aside></div>
    ${tool.wish?.blessingApproved?`
      <section class="blessing-section"><p class="eyebrow">A blessing for the next chapter</p><h2>${e(tool.wish.blessingShort)}</h2>
        <blockquote>${e(tool.wish.blessingLong)}</blockquote>
        ${tool.wish.makerWish?`<p><strong>The maker’s wish:</strong> ${e(tool.wish.makerWish)}</p>`:''}
        <a class="btn btn-quiet" href="${image}" download="${tool.slug}-blessing.png">Download blessing card</a>
        <a class="btn btn-quiet" href="/tool/${tool.slug}/card.svg?v=${version}" download>Download SVG</a><p class="section-intro">Card and blessing version ${e(tool.contentVersion ?? 'original')}.</p>
    </section>`:''}
    <section class="section"><h2>Help this listing stay accurate</h2>
      <details><summary>Request a correction</summary>
        <form data-correction="${tool.slug}">
          <label>What should change?<textarea name="message" required minlength="10" maxlength="2000" rows="4"></textarea></label>
          <button class="btn btn-primary" type="submit">Send correction request</button>
          <p role="status" aria-live="polite"></p>
        </form>
      </details>
    </section>
    <section class="section"><h2>More projects to explore</h2>
      <div class="grid grid-cards">${related.map(t=>productCard(t,'related')).join('')}</div>
    </section>`;
  return html(publicDocument({title:`${tool.name} — WishMeteor`,description:tool.summary,path:`/tool/${tool.slug}`,image,jsonLd:[softwareApplication(tool,`/tool/${tool.slug}`,image),{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:'https://wishmeteor.net'},{'@type':'ListItem',position:2,name:CATEGORY_NAMES[tool.category],item:`https://wishmeteor.net/category/${tool.category}`},{'@type':'ListItem',position:3,name:tool.name}]}]},body,env.GA_MEASUREMENT_ID));
}
async function comparison(request:Request,env:Env,repo:CatalogRepository):Promise<Response> {
  const query=new URL(request.url).searchParams,raw=(query.get('slugs') ?? '').split(',').filter(Boolean);
  if(raw.length>3||raw.some(s=>!SLUG_RE.test(s)))throw new HttpError('compare-up-to-three');
  const tools=await repo.bySlugs(raw);
  const group=query.has('task')?(await collections(repo)).find(g=>g.slug===query.get('task')&&tools.every(t=>g.slugs.includes(t.slug))):undefined;
  const rows:[string,(t:Tool)=>string][]=[
    ['Pricing',t=>e(PRICING_LABELS[t.pricing])],
    ['What it does',t=>e(t.summary)],
    ['Category',t=>e(CATEGORY_NAMES[t.category])],
    ['Status',t=>e(t.status)],
    ['Published',t=>e(t.publishedAt?.slice(0,10) ?? t.firstSeenAt)],
    ['Last link check',t=>e(t.lastVerifiedAt?.slice(0,10) ?? 'No successful check recorded')],
    ['Sources',t=>t.sources.map(s=>`${e(s.type)} · ${e(s.observedAt ?? 'undated')}`).join('<br>')],
  ];
  if(group?.guide)rows.splice(1,0,['When to use it',t=>e(group.guide?.picks[t.slug])]);
  const body=`<section class="compare-page"><p class="eyebrow">${e(group?.title ?? 'Side by side')}</p><h1>Compare tools</h1>
    <p class="lede">Compare up to three listings. Check each official site for current prices and limits.</p>
    ${tools.length?`<div class="compare-grid" style="--tools:${tools.length};--rows:${rows.length+1}">
      ${tools.map(t=>`<article class="compare-tool" data-slug="${t.slug}">
        <header><h2><a href="/tool/${t.slug}">${e(t.name)}</a></h2>${visit(t,'compare',group?.slug)}</header>
        ${rows.map(([label,value])=>`<div><h3>${label}</h3><p>${value(t)}</p></div>`).join('')}
      </article>`).join('')}
    </div>`:'<p>Use Compare on a tool card to add it here.</p>'}
    ${tools.length<new Set(raw).size?'<p>Some tools are no longer available.</p>':''}
    <p>${group?`<a href="/collections/${group.slug}">← Back to collection</a> · `:''}<a href="/new">Browse all tools</a></p>
  </section>`;
  return html(publicDocument({title:'Compare AI tools — WishMeteor',description:'Compare published tools by pricing, purpose and dated source evidence.',path:'/compare',noindex:true,privatePage:false},body,env.GA_MEASUREMENT_ID));
}
async function updates(request:Request,env:Env,repo:CatalogRepository):Promise<Response> {
  const week=new URL(request.url).searchParams.get('week') ?? '';
  if(week&&(!/^\d{4}-\d{2}-\d{2}$/.test(week)||new Date(week).toISOString().slice(0,10)!==week))throw new HttpError('invalid-week');
  const events=await repo.events(100,week),group=new Map<string,typeof events>();
  for(const event of events) {const date=new Date(event.created_at),weekday=(date.getUTCDay()+6)%7;date.setUTCDate(date.getUTCDate()-weekday);const key=date.toISOString().slice(0,10);group.set(key,[...(group.get(key) ?? []),event]);}
  return html(publicDocument({title:'Weekly project changes — WishMeteor',description:'Dated publications, listing updates and verification changes from the WishMeteor directory.',path:'/updates'},`<section class="section"><p class="eyebrow">The weekly sky</p><h1>Project changes</h1><p class="lede">New publications, edited listings and link checks, grouped by week in UTC.</p><p><a href="/rss.xml">Subscribe with RSS</a></p>${[...group].map(([key,rows])=>`<section class="change-week"><h2><a href="/updates?week=${key}">Week of ${key}</a></h2><ol>${rows.map(r=>`<li><time datetime="${e(r.created_at)}">${e(r.created_at.slice(0,10))}</time> · ${e(r.kind)} · <a href="/tool/${r.slug}">${e(r.name)}</a><p>${e(r.summary)}</p></li>`).join('')}</ol></section>`).join('') || '<p>No project changes recorded yet.</p>'}</section>`,env.GA_MEASUREMENT_ID));
}
function xml(body:string):Response {return new Response(body,{headers:{'content-type':'application/xml; charset=utf-8'}});}
async function sitemap(request:Request,repo:CatalogRepository):Promise<Response> {
  const url=new URL(request.url);
  const site=new URL('https://wishmeteor.net');
  if(url.pathname==='/sitemap-pages.xml'){
    const groups=await repo.sitemapGroups(),total=groups.reduce((n,g)=>n+g.count,0);
    const latest=groups.map(g=>sitemapDate(g.updated_at)).filter((d):d is string=>!!d).sort().at(-1);
    const items:{path:string;lastmod?:string}[]=SITEMAP_PAGES.map(path=>({path,...(['/', '/new'].includes(path)&&latest?{lastmod:latest}:{})}));
    items.push({path:'/collections'});
    for(const group of await collections(repo))items.push({path:'/collections/'+group.slug});
    for(let page=2;page<=Math.ceil(total/12);page++)items.push({path:'/new/'+page,lastmod:latest});
    for(const group of groups)for(let page=1;page<=Math.ceil(group.count/12);page++)items.push({path:'/category/'+group.category+(page>1?'/'+page:''),lastmod:sitemapDate(group.updated_at)??undefined});
    return xml(urlset(site,items));
  }
  const match=/^\/sitemap-tools(?:-(\d+))?\.xml$/.exec(url.pathname);
  const count=await repo.list({limit:1}),pages=Math.ceil(count.total/SITEMAP_TOOL_LIMIT);
  if(match){
    const page=Number(match[1]??1);
    if(!Number.isSafeInteger(page)||page<1||page>pages||(match[1]&&(page===1||String(page)!==match[1])))throw new HttpError('sitemap-not-found',404);
    const rows=await repo.sitemap(page);return xml(urlset(site,rows.map(r=>({path:'/tool/'+r.slug,lastmod:r.updated_at}))));
  }
  return xml(sitemapIndex(site,[{path:'/sitemap-pages.xml'},{path:'/sitemap-posts.xml'},...Array.from({length:pages},(_,i)=>({path:`/sitemap-tools${i?'-'+(i+1):''}.xml`}))]));
}
async function rss(repo:CatalogRepository):Promise<Response> {
  const events=await repo.events(50);
  return new Response(`<?xml version="1.0"?><rss version="2.0"><channel><title>WishMeteor project changes</title><link>https://wishmeteor.net/updates</link><description>Dated directory changes</description>${events.map(r=>`<item><title>${e(r.name+' · '+r.kind)}</title><link>https://wishmeteor.net/tool/${r.slug}</link><guid isPermaLink="false">wishmeteor-event-${r.id}</guid><pubDate>${new Date(r.created_at).toUTCString()}</pubDate><description>${e(r.summary)}</description></item>`).join('')}</channel></rss>`,{headers:{'content-type':'application/rss+xml; charset=utf-8'}});
}
export async function handlePublic(request:Request,env:Env):Promise<Response|null> {
  const path=new URL(request.url).pathname.replace(/\/$/,'') || '/',repo=new CatalogRepository(env.DB);
  if(path==='/api/content') {
    const url=new URL(request.url),filters=filtersFrom(url),page=await repo.list(filters);
    const base=new URL(url);base.pathname='/new';base.searchParams.delete('view');
    const pageUrl=directoryPageUrl(base,page.page),relative=pageUrl.pathname+pageUrl.search;
    const {heading,pageTitle}=directoryTitle(filters,page.page);
    return json({...page,categories:await repo.categories(),...(url.searchParams.get('view')==='cards'?{
      heading,pageTitle,cards:page.tools.map(tool=>productCard(tool)).join(''),pagination:pageLinks(pageUrl,page),
      pageUrl:relative,itemList:itemList(page.tools,relative,heading),
    }:{})});
  }
  if(path==='/'||/^\/(tools|new)(\/\d+)?$/.test(path)||/^\/category\/[a-z0-9-]+(\/\d+)?$/.test(path))return directory(request,env,repo);
  const tool=/^\/tool\/([a-z0-9]+(?:-[a-z0-9]+)*)$/.exec(path);if(tool)return detail(env,repo,tool[1]);
  if(path==='/compare')return comparison(request,env,repo);
  if(path==='/collections'||path.startsWith('/collections/'))return collectionPage(env,repo,path);
  if(path==='/updates')return updates(request,env,repo);
  if(path==='/rss.xml')return rss(repo);
  if(path==='/sitemap.xml'||path==='/sitemap-pages.xml'||/^\/sitemap-tools(?:-\d+)?\.xml$/.test(path))return sitemap(request,repo);
  return null;
}
export function html(body:string,status=200):Response {return new Response(body,{status,headers:{'content-type':'text/html; charset=utf-8','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});}
export function notFound(env:Env):Response {return html(publicDocument({title:'Project not found — WishMeteor',description:'This project is not publicly listed.',path:'/404',noindex:true},'<section class="section"><h1>This project is not publicly listed.</h1><a href="/new">Explore other projects</a></section>',env.GA_MEASUREMENT_ID),404);}
