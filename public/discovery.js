// Only public catalog identifiers and predefined dimensions belong in discovery events.
const placements = new Set(['catalog', 'detail', 'source', 'related', 'compare', 'collection', 'editorial']);
const campaigns = {
  source: ['maker', 'wishmeteor', 'newsletter', 'reddit', 'hackernews', 'producthunt', 'linkedin', 'github', 'x'],
  medium: ['share', 'email', 'social', 'referral', 'community'],
  name: ['listing', 'blessing_card', 'launch_weekly', 'subtitle-timing', 'pdf-to-markdown', 'speech-cleanup'],
};
const testKey = 'wishmeteor:exclude-analytics';
const pendingKey = 'wishmeteor:submission-pending';
const recommendationVersion = 'directory_v2';
const productionOrigins = new Set(['https://wishmeteor.net', 'https://www.wishmeteor.net']);
const privatePath = /^\/(?:admin|account|oauth|api)(?:\/|$)/;

export function publicSlug(value) {
  return typeof value === 'string' && value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : '';
}

export function discoverySurface(path) {
  if (path === '/') return 'home';
  if (/^\/new(?:\/\d+)?$/.test(path)) return 'directory';
  if (path.startsWith('/category/')) return 'category';
  if (path.startsWith('/tool/')) return 'detail';
  if (path === '/compare') return 'compare';
  if (/^\/collections(?:\/|$)/.test(path)) return 'collection';
  if (/^\/blog(?:\/|$)/.test(path) || path === '/new-ai-tools') return 'editorial';
  return '';
}

function campaignFields(params) {
  const fields = {};
  for (const [field, allowed] of Object.entries(campaigns)) {
    const values = params.getAll(field === 'name' ? 'utm_campaign' : 'utm_' + field);
    if (values.length === 1 && allowed.includes(values[0])) fields['campaign_' + field] = values[0];
  }
  return fields.campaign_source && fields.campaign_medium ? fields : {};
}

// Never pass a full referrer, free text, comparison list, or raw query to gtag.
export function analyticsConfig(url, referrer) {
  let from = '';
  if (referrer) {
    try {
      const ref = new URL(referrer);
      if (['http:', 'https:'].includes(ref.protocol)) from = ref.origin + '/';
    } catch { /* Omit a malformed referrer. */ }
  }
  return {
    anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false,
    page_location: url.origin + url.pathname, page_referrer: from,
    ...(url.searchParams.has('q') ? {page_title:'Find tools — WishMeteor'} : {}),
    ...campaignFields(url.searchParams),
  };
}

export function excludeAnalytics(win, script) {
  const url = new URL(win.location.href);
  const test = url.searchParams.get('wm_test');
  let excluded = test === '1';
  try {
    if (test === '1') win.sessionStorage.setItem(testKey, '1');
    if (test === '0') win.sessionStorage.removeItem(testKey);
    excluded ||= win.sessionStorage.getItem(testKey) === '1';
  } catch { /* Ignore blocked storage. The explicit flag still works for this page. */ }
  return excluded || win.navigator.webdriver || script?.dataset.private === 'true' ||
    !productionOrigins.has(url.origin) || privatePath.test(url.pathname) ||
    ['reset', 'token', 'oauth_request', 'credential', 'code'].some(k => url.searchParams.has(k));
}

// PVUV reads location.href and document.referrer directly, outside GA's config.
function publicAnalyticsUrl(url) {
  if (url.username || url.password || url.hash) return false;
  if (!productionOrigins.has(url.origin)) {
    return ['http:', 'https:'].includes(url.protocol) && url.pathname === '/' && !url.search;
  }
  if (privatePath.test(url.pathname)) return false;
  const fields = campaignFields(url.searchParams);
  for (const [name, value] of url.searchParams) {
    if (name === 'wm_test' && value === '0') continue;
    if (name === 'utm_source' && value === fields.campaign_source) continue;
    if (name === 'utm_medium' && value === fields.campaign_medium) continue;
    if (name === 'utm_campaign' && value === fields.campaign_name) continue;
    return false;
  }
  return true;
}

function startPvuv(win, doc, url) {
  const template = doc.getElementById('pvuv-tag');
  const source = template?.content?.firstElementChild;
  if (!source || !publicAnalyticsUrl(url)) return;
  if (doc.referrer) {
    try {
      if (!publicAnalyticsUrl(new URL(doc.referrer))) return;
    } catch { return; }
  }
  // A slow download can finish after a search changed the URL. Without a site
  // ID the pending script exits before reading the new address.
  const tag = doc.importNode(source, true);
  const pending = new AbortController();
  const cancel = () => tag.removeAttribute('data-site');
  for (const event of ['wishmeteor:catalog-navigation', 'popstate', 'hashchange']) {
    win.addEventListener(event, cancel, {signal:pending.signal});
  }
  tag.onload = tag.onerror = () => pending.abort();
  template.replaceWith(tag);
}

export function startAnalytics(win, doc) {
  const script = doc.querySelector('script[src="/site.js"]');
  if (excludeAnalytics(win, script) || !script) return () => {};
  const url = new URL(win.location.href);
  startPvuv(win, doc, url);
  const id = script.dataset.measurementId;
  if (!/^G-[A-Z0-9]+$/.test(id ?? '')) return () => {};

  const config = analyticsConfig(url, doc.referrer);
  win.dataLayer ??= [];
  win.gtag = function () { win.dataLayer.push(arguments); };
  win.gtag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied', ad_user_data:'denied', ad_personalization:'denied'});
  win.gtag('js', new Date());
  win.gtag('config', id, config);
  const tag = doc.createElement('script');
  tag.async = true;
  tag.dataset.wishmeteorGa = 'true';
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
  doc.head.append(tag);
  // The server adds a task only after checking the collection and its members.
  const surface = discoverySurface(win.location.pathname);
  const task = (surface === 'compare' || surface === 'collection') &&
    publicSlug(doc.querySelector('main [data-outbound][data-task]')?.dataset.task);
  const track = (event, fields = {}) => {
    const {origin, pathname, search} = win.location;
    win.gtag('event', event, {
      page_location: origin + pathname,
      ...(new URLSearchParams(search).has('q') ? {page_title:'Find tools — WishMeteor'} : {}),
      discovery_surface: discoverySurface(pathname) || 'other',
      recommendation_version: recommendationVersion,
      ...(task ? {task_slug:task} : {}),
      ...fields,
    });
  };
  if (surface) track('discovery_view');
  if (config.campaign_medium === 'share' && config.campaign_name === 'listing') {
    const slug = publicSlug(win.location.pathname.match(/^\/tool\/([^/]+)$/)?.[1]);
    if (slug) track('listing_return', {product_slug:slug});
  }
  return track;
}

export function linkFields(link, path) {
  const surface = discoverySurface(path);
  const placement = link.closest('[data-placement]')?.dataset.placement;
  const task = publicSlug(link.closest('[data-task]')?.dataset.task);
  let fallback = 'catalog';
  if (surface === 'detail') {
    fallback = link.closest('[data-catalog-item]') ? 'related' : link.closest('.product-story') ? 'source' : 'detail';
  } else if (placements.has(surface)) fallback = surface;
  return {
    placement: placements.has(placement) ? placement : fallback,
    ...(task ? {task_slug:task} : {}),
  };
}

export function trackLink(link, location, track) {
  let target;
  try {target = new URL(link.href, location.href);} catch {return;}
  const fields = linkFields(link, location.pathname);
  const detail = publicSlug(location.pathname.match(/^\/tool\/([^/]+)$/)?.[1]);
  if (link.hasAttribute('data-outbound')) {
    const slug = publicSlug(link.closest('[data-slug]')?.dataset.slug) || detail;
    if (slug && target.origin !== location.origin && ['http:', 'https:'].includes(target.protocol)) {
      track('outbound_click', {...fields, product_slug:slug});
    }
  } else if (target.origin === location.origin) {
    const slug = publicSlug(target.pathname.match(/^\/tool\/([^/]+)$/)?.[1]);
    const format = target.pathname.match(/\/card\.(svg|png)$/)?.[1];
    if (slug) track('listing_open', {...fields, product_slug:slug});
    if (detail && format && link.hasAttribute('download')) {
      track('card_download', {product_slug:detail, card_format:format});
    }
  }
}

export function filterCount(params) {
  return ['category', 'pricing', 'origin', 'sort'].filter(key => params.get(key) && params.get(key) !== 'all').length;
}

export function trackSearch(params, total, track) {
  if (!params.get('q')?.trim() || Number(params.get('page') ?? 1) !== 1 ||
      !Number.isInteger(total) || total < 0) return;
  const result_bucket = total === 0 ? '0' : total <= 5 ? '1-5' : total <= 20 ? '6-20' : '21+';
  track('catalog_search', {result_bucket, filter_count:filterCount(params)});
}

// A redirect describes what the browser saw. Count actual queued and published rows in D1.
export function submissionFeedback(url, storage, track) {
  const status = url.searchParams.get('status');
  if (!status) return;
  const pending = Number(storage.getItem(pendingKey));
  storage.removeItem(pendingKey);
  const age = Date.now() - pending;
  if (!Number.isFinite(age) || age < 0 || age > 600_000) return;
  let outcome = 'error';
  if (['queued','published','duplicate','throttled','rejected'].includes(status)) outcome = status;
  track('submission_feedback', {outcome});
}

export function observeSubmission(form, win, track) {
  form.addEventListener('input', () => track('submission_start'), {once:true});
  form.addEventListener('submit', () => {
    try { win.sessionStorage.setItem(pendingKey, String(Date.now())); } catch { /* Storage is optional. */ }
  });
  try { submissionFeedback(new URL(win.location.href), win.sessionStorage, track); } catch { /* Storage is optional. */ }
}
