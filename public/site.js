import { catalogLocation,catalogFormParams,updateCatalogMetadata } from './catalog-navigation.js';
import { filterCount,linkFields,observeSubmission,publicSlug,startAnalytics,trackLink,trackSearch } from './discovery.js';
const track = startAnalytics(window, document);
export async function api(path,payload,method='POST',options={}) {
 const response=await fetch(path,{method,credentials:'same-origin',headers:payload===undefined?{}:{'content-type':'application/json'},...(payload===undefined?{}:{body:JSON.stringify(payload)}),...options});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(data.error??'Request could not be completed'),{status:response.status,data});return data;
}
const menu=document.querySelector('[data-account-menu]'),accountLink=document.querySelector('[data-account-nav]');
function showAccount(account) {
 if(!menu||!account)return;const identity=account.name?.trim()||account.email||'Account';menu.querySelector('[data-account-identity]').textContent=identity;menu.querySelector('summary').setAttribute('aria-label',`Account menu for ${identity}`);menu.hidden=false;accountLink.hidden=true;
}
const session = api('/api/auth/me', undefined, 'GET').then(data => {
 showAccount(data.account);
 window.dispatchEvent(new CustomEvent('wishmeteor:session',{detail:data.account}));
 return data.account;
}).catch(() => undefined);
window.addEventListener('wishmeteor:account',event=>showAccount(event.detail));
document.addEventListener('click',event=>{if(menu?.open&&!menu.contains(event.target))menu.open=false;});
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&menu?.open){menu.open=false;menu.querySelector('summary').focus();}if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&document.querySelector('#catalog-search')){event.preventDefault();document.querySelector('#catalog-search').focus();}});
menu?.querySelector('[data-logout]')?.addEventListener('click',async event=>{event.target.disabled=true;try{await api('/api/auth/logout',{});location.reload();}catch{event.target.disabled=false;}});
function imageFallbacks(root=document) {
 root.querySelectorAll('img[data-preview]').forEach(img=>{const fallback=()=>{if(img.dataset.fallback)return;img.dataset.fallback='true';img.closest('picture')?.querySelectorAll('source').forEach(s=>s.remove());img.src='/preview-fallback.svg';img.alt='WishMeteor project';};img.addEventListener('error',fallback,{once:true});if(img.complete&&img.naturalWidth===0)fallback();});
}
imageFallbacks();
let identityPromise;
let challengeScript;
async function voterIdentity() {
 try{return await api('/api/stars/identity',{});}catch(error){
  if(error.data?.error!=='challenge-required'||!error.data.siteKey)throw error;
  challengeScript??=new Promise((resolve,reject)=>{if(window.turnstile){resolve();return;}const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.onload=resolve;script.onerror=()=>{challengeScript=undefined;reject(Error('challenge-unavailable'));};document.head.append(script);});
  await challengeScript;
  const dialog=document.createElement('dialog'),title=document.createElement('h2'),container=document.createElement('div'),cancel=document.createElement('button');title.textContent='Confirm your browser encouragement';title.id='star-challenge-title';dialog.setAttribute('aria-labelledby',title.id);cancel.textContent='Cancel';cancel.className='btn btn-quiet';cancel.type='button';dialog.append(title,container,cancel);document.body.append(dialog);dialog.showModal();let widget;
  try {const token=await new Promise((resolve,reject)=>{const stop=()=>reject(Error('challenge-cancelled'));cancel.onclick=stop;dialog.addEventListener('cancel',stop,{once:true});widget=window.turnstile.render(container,{sitekey:error.data.siteKey,action:'star_identity',callback:resolve,'error-callback':()=>reject(Error('challenge-failed')),'expired-callback':()=>reject(Error('challenge-expired'))});});return await api('/api/stars/identity',{challengeToken:token});}
  finally{if(widget!==undefined){window.turnstile.reset(widget);window.turnstile.remove(widget);}dialog.close();dialog.remove();}
 }
}
const starCache=new Map();
async function hydrateStars() {
 const cards=[...document.querySelectorAll('[data-slug]')].filter(c=>c.querySelector('[data-star-button]'));
 const slugs=[...new Set(cards.map(c=>c.dataset.slug))];if(!slugs.length)return;
 try {
  const missing=slugs.filter(slug=>!starCache.has(slug)||Date.now()-starCache.get(slug).time>30_000);
  await Promise.all(Array.from({length:Math.ceil(missing.length/40)},(_,i)=>missing.slice(i*40,(i+1)*40)).map(async batch=>{const data=await api('/api/stars?slugs='+encodeURIComponent(batch.join(',')),undefined,'GET');for(const slug of batch)starCache.set(slug,{count:data.counts[slug]??0,lit:data.lit?.includes(slug)??false,time:Date.now()});}));
  while(starCache.size>100)starCache.delete(starCache.keys().next().value);
  cards.forEach(card=>{const button=card.querySelector('[data-star-button]'),state=starCache.get(card.dataset.slug),lit=state?.lit??false;card.querySelector('[data-star-count]').textContent=state?.count??0;button.setAttribute('aria-pressed',String(lit));button.disabled=lit;card.querySelector('[data-star-label]').textContent=lit?'Your star is lit':'Light a star';});
 }catch{document.querySelectorAll('[data-star-status]').forEach(el=>el.textContent='Stars could not be loaded. Please try again later.');}
}
document.addEventListener('click',async event=>{
 const button=event.target.closest('[data-star-button]');if(!button||button.disabled)return;const card=button.closest('[data-slug]');button.disabled=true;
 try {
  identityPromise??=voterIdentity().catch(error=>{identityPromise=undefined;throw error;});await identityPromise;
  const result=await api('/api/stars',{slug:card.dataset.slug});starCache.set(card.dataset.slug,{count:result.count,lit:true,time:Date.now()});if(!result.alreadyLit)window.dispatchEvent(new CustomEvent('wishmeteor:star-added',{detail:{slug:card.dataset.slug}}));card.querySelector('[data-star-count]').textContent=result.count;button.setAttribute('aria-pressed','true');card.querySelector('[data-star-label]').textContent='Your star is lit';
  document.querySelectorAll('[data-star-status]').forEach(el=>el.textContent='Your browser’s encouragement is recorded.');
 }catch(error){button.disabled=false;document.querySelectorAll('[data-star-status]').forEach(el=>el.textContent=error.status===429?'Please wait before lighting another star.':'Your star could not be saved. Please try again.');}
});
void hydrateStars();
let comparison = [];
try {
 const saved = JSON.parse(sessionStorage.getItem('wishmeteor:compare') ?? '[]');
 comparison = [...new Set(saved.filter(publicSlug))].slice(0,3);
} catch { /* Comparisons still work on the current page without storage. */ }
const compareTray = document.createElement('div');
compareTray.className = 'compare-tray';
compareTray.setAttribute('role','group');
compareTray.setAttribute('aria-label','Selected comparison');
if (document.querySelector('[data-catalog], .product-hero[data-slug]')) document.body.append(compareTray);
function renderCompare() {
 if (!compareTray.isConnected) return;
 document.querySelectorAll('[data-compare]').forEach(button => {
  const selected = comparison.includes(button.dataset.compare);
  button.setAttribute('aria-pressed',String(selected));
  button.textContent = selected ? 'Remove from compare' : 'Compare';
 });
 compareTray.replaceChildren();
 compareTray.hidden = comparison.length === 0;
 if (!comparison.length) return;
 const label = document.createElement('span');
 label.textContent = `${comparison.length} / 3`;
 label.setAttribute('role','status');
 label.setAttribute('aria-label', `${comparison.length} of 3 projects selected`);
 const link = document.createElement('a');
 link.className = 'btn btn-primary';
 link.href = '/compare?slugs=' + encodeURIComponent(comparison.join(','));
 link.textContent = 'Compare';
 link.setAttribute('aria-label','Compare projects');
 const clear = document.createElement('button');
 clear.type = 'button';
 clear.className = 'btn btn-quiet';
 clear.textContent = 'Clear';
 clear.onclick = () => {comparison = []; saveCompare();};
 compareTray.append(label,link,clear);
}
function saveCompare(){try{sessionStorage.setItem('wishmeteor:compare',JSON.stringify(comparison));}catch{}renderCompare();}
document.addEventListener('click',event => {
 const button = event.target.closest('[data-compare]');
 if (!button || !compareTray.isConnected) return;
 const slug = publicSlug(button.dataset.compare);
 if (!slug) return;
 if (comparison.includes(slug)) comparison = comparison.filter(s => s !== slug);
 else if (comparison.length < 3) comparison.push(slug);
 else {
  const label = compareTray.querySelector('span');
  label.removeAttribute('aria-label');
  label.textContent = 'Limit 3. Remove one.';
  return;
 }
 saveCompare();
 track('compare_selection',{...linkFields(button,location.pathname),product_slug:slug,selection_count:comparison.length,action:comparison.includes(slug)?'add':'remove'});
});renderCompare();
const catalog = document.querySelector('[data-catalog]');
const form = catalog?.querySelector('[data-catalog-form]');
if (catalog && form) {
 const search = form.querySelector('[name=q]');
 const count = catalog.querySelector('[data-catalog-results]');
 const title = catalog.querySelector('#catalog-title');
 const grid = catalog.querySelector('[data-catalog-grid]');
 const pagination = catalog.querySelector('[data-catalog-pagination]');
 const counter = catalog.querySelector('[data-catalog-filters] [data-filter-count]');
 // The cards API always targets /new or a category. Keep the original homepage for Back.
 const home = location.pathname === '/' && {
  cards:grid.innerHTML, pagination:pagination.innerHTML,
  total:Number(count.dataset.total), pageUrl:'/', pageTitle:document.title, heading:title.textContent,
  itemList:[...document.querySelectorAll('script[type="application/ld+json"]')].map(script => {
   try {return JSON.parse(script.textContent);} catch {return null;}
  }).find(item => item?.['@type'] === 'ItemList'),
 };
 const cache = new Map();
 let timer, controller, serial = 0;
 const params = () => catalogFormParams(location, new FormData(form));
 const restore = p => {
  for (const field of form.elements) if (field.name) field.value = p.get(field.name) ?? '';
 };
 trackSearch(catalogLocation(location), Number(count.dataset.total), track);

 async function load(p, push = true) {
  clearTimeout(timer);
  controller?.abort();
  controller = new AbortController();
  const current = ++serial;
  const key = p.toString();
  catalog.setAttribute('aria-busy','true');
  try {
   let data = !push && location.pathname === '/' && home?.itemList ? home : cache.get(key);
   if (!data || (data !== home && Date.now() - data.time > 30_000)) {
    const response = await api('/api/content?' + key + (key ? '&' : '') + 'view=cards', undefined, 'GET', {signal:controller.signal});
    data = {...response, time:Date.now()};
    cache.set(key, data);
    if (cache.size > 20) cache.delete(cache.keys().next().value);
   }
   if (current !== serial || controller.signal.aborted) return;
   grid.innerHTML = data.cards;
   pagination.innerHTML = data.pagination;
   count.textContent = data.total.toLocaleString('en-US') + (data.total === 1 ? ' tool' : ' tools');
   count.dataset.total = String(data.total);
   catalog.querySelector('[data-catalog-empty]').hidden = data.total > 0;
   if (data.heading) title.textContent = data.heading;
   if (counter) counter.textContent = String(filterCount(p) || '');
   if (push && location.pathname + location.search !== data.pageUrl) {
    window.dispatchEvent(new Event('wishmeteor:catalog-navigation'));
    history.pushState(null, '', data.pageUrl);
    track('discovery_view');
    trackSearch(p, data.total, track);
   }
   updateCatalogMetadata(document, data.pageUrl, data.itemList, data.pageTitle);
   imageFallbacks(catalog);
   renderCompare();
   void hydrateStars();
  } catch (error) {
   if (current === serial && error.name !== 'AbortError') count.textContent = 'Tools could not be loaded. Your previous results remain available.';
  } finally {
   if (current === serial) catalog.removeAttribute('aria-busy');
  }
 }
 form.addEventListener('submit', event => {event.preventDefault(); void load(params());});
 search.addEventListener('input', () => {
  clearTimeout(timer);
  controller?.abort();
  timer = setTimeout(() => load(params()), 250);
 });
 form.querySelectorAll('select').forEach(select => select.addEventListener('change', () => void load(params())));
 catalog.addEventListener('click', event => {
  if (event.target.closest('[data-catalog-search-clear]')) {
   event.preventDefault();
   const empty = new URLSearchParams();
   restore(empty);
   search.focus();
   void load(empty);
   return;
  }
  const page = event.target.closest('[data-page]');
  if (!page || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  void load(catalogLocation(new URL(page.href)));
  count.setAttribute('tabindex','-1');
  count.focus({preventScroll:true});
  count.scrollIntoView({block:'start',behavior:'instant'});
 });
 window.addEventListener('popstate', () => {
  const p = catalogLocation(location);
  restore(p);
  void load(p, false);
 });
}

const product = document.querySelector('.product-hero[data-slug]');
if (product) {
 const slug = publicSlug(product.dataset.slug);
 const endpoint = '/api/account/projects/' + slug;
 const feedback = product.querySelector('[data-project-status]');
 const actions = [
  {key:'bookmarked', intent:'save', button:product.querySelector('[data-bookmark]'), off:'Save project', on:'Saved'},
  {key:'following', intent:'follow', button:product.querySelector('[data-follow]'), off:'Follow updates', on:'Following'},
 ];
 let state, confirmingFollow = false;
 const busy = flag => {for (const action of actions) action.button.disabled = flag;};
 function display() {
  for (const {key, button, on, off} of actions) {
   button.setAttribute('aria-pressed', String(state[key]));
   button.textContent = state[key] ? on : off;
  }
 }
 function confirmFollow(button) {
  confirmingFollow = true;
  button.textContent = 'Confirm email updates';
  feedback.textContent = 'Confirm to receive essential email updates when this listing changes. You can unfollow at any time.';
  button.setAttribute('aria-describedby', feedback.id ||= 'project-feedback');
 }
 function signIn(intent) {
  const link = document.createElement('a');
  link.href = '/account?' + new URLSearchParams({project:slug, intent});
  link.textContent = intent === 'save' ? 'Sign in to save this project' : 'Sign in to follow this project';
  feedback.replaceChildren(link, '. You will return here to confirm.');
  link.focus();
 }
 async function loadProject(initial = false) {
  busy(true);
  try {
   if (initial && (await session) === null) {
    state = null;
    return;
   }
   state = await api(endpoint, undefined, 'GET');
   display();
  } catch (error) {
   state = error.status === 401 ? null : undefined;
   if (state === undefined) feedback.textContent = 'Could not check your saved projects. Select an action to retry.';
  } finally {
   busy(false);
  }
 }
 for (const {key, intent, button} of actions) button.addEventListener('click', async () => {
  if (state === null) return signIn(intent);
  if (!state) {
   // A delayed/failed initial GET must never clear the other preference.
   await loadProject();
   if (state === null) return signIn(intent);
   if (state) feedback.textContent = 'Your current settings are shown. Select an action to change them.';
   return;
  }
  if (intent === 'follow' && !state.following && !confirmingFollow) return confirmFollow(button);
  confirmingFollow = false;
  display();
  busy(true);
  try {
   // Another tab may have changed the other preference since the initial GET.
   state = await api(endpoint, {[key]:!state[key]}, 'PUT');
   display();
   feedback.textContent = key === 'following'
    ? (state.following ? 'You will receive essential email updates while following this project.' : 'Project updates are turned off.')
    : (state.bookmarked ? 'Project saved.' : 'Removed from saved projects.');
   track(intent === 'save' ? 'project_save' : 'project_follow', {product_slug:slug, action:state[key] ? 'add' : 'remove'});
  } catch (error) {
   if (error.status === 401) {
    state = null;
    signIn(intent);
   } else {
    state = undefined;
    feedback.textContent = 'Could not confirm the change. Select an action to reload your settings.';
   }
  } finally {busy(false);}
 });
 const resume = actions.find(action => location.hash === '#' + action.intent + '-project');
 void loadProject(true).then(() => {
  if (!resume || !state) return;
  // A return link only focuses the control. Following always needs a fresh click.
  if (resume.intent === 'follow' && !state.following) confirmFollow(resume.button);
  else feedback.textContent = state[resume.key] ? 'You already have this setting enabled.' :
   'Select Save project to add this tool to your account.';
  resume.button.setAttribute('aria-describedby', feedback.id ||= 'project-feedback');
  resume.button.focus();
 });
}
document.querySelectorAll('[data-correction]').forEach(form=>form.addEventListener('submit',async event=>{event.preventDefault();const status=form.querySelector('[role=status]'),button=form.querySelector('button');button.disabled=true;try{await api('/api/account/corrections/'+form.dataset.correction,{message:new FormData(form).get('message')});status.textContent='Your correction request is waiting for review.';form.reset();}catch(error){status.textContent=error.status===401?'Sign in to send a correction request.':'The correction request could not be saved.';}finally{button.disabled=false;}}));
const detailSlug = publicSlug(product?.dataset.slug);
if (detailSlug) track('product_view', {product_slug:detailSlug});
if (location.pathname === '/compare') {
 const shown = new Set([...document.querySelectorAll('main [data-slug]')].map(item => publicSlug(item.dataset.slug)).filter(Boolean));
 if (shown.size) track('compare_open', {selection_count:shown.size});
}
function onLink(event) {
 const link = event.target.closest('a[href]');
 if (link && !event.defaultPrevented) trackLink(link, location, track);
}
document.addEventListener('click', onLink);
document.addEventListener('auxclick', event => {if (event.button === 1) onLink(event);});
document.addEventListener('click', async event => {
 const button = event.target.closest('[data-share]');
 const slug = publicSlug(button?.dataset.share);
 if (!slug) return;
 const link = location.origin + '/tool/' + slug + '?utm_source=wishmeteor&utm_medium=share&utm_campaign=listing';
 const feedback = document.querySelector('[data-project-status]');
 try {
  await navigator.clipboard.writeText(link);
  if (feedback) feedback.textContent = 'Listing link copied.';
  track('share_listing', {product_slug:slug, method:'copy_link'});
 } catch {
  if (feedback) feedback.textContent = 'Copy this link: ' + link;
 }
});
const submissionForm = document.querySelector('form[action="/api/submit"]');
if (submissionForm) observeSubmission(submissionForm, window, track);
window.addEventListener('wishmeteor:star-added', event => {
 const slug = publicSlug(event.detail.slug);
 if (slug) track('star_added', {product_slug:slug});
});
