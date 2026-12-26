import test from 'node:test';
import assert from 'node:assert/strict';
import { publicScripts } from '../src/lib/public-shell.ts';
import {
  analyticsConfig, discoverySurface, excludeAnalytics, filterCount, observeSubmission,
  publicSlug, startAnalytics, submissionFeedback, trackLink, trackSearch,
} from '../public/discovery.js';

const origin = 'https://wishmeteor.net';
function browser(path) {
  const values = new Map(), tags = [];
  const sessionStorage = {
    getItem(key) { return values.get(key) ?? null; },
    setItem(key, value) { values.set(key, value); },
    removeItem(key) { values.delete(key); },
  };
  const win = Object.assign(new EventTarget(), { location:new URL(path, origin), navigator:{webdriver:false}, sessionStorage });
  const script = {dataset:{measurementId:'G-ISOLATED'}};
  let template = {
    content:{firstElementChild:{dataset:{site:'XrQzTmxC'}}},
    replaceWith(tag) { tags.push(tag); template = null; },
  };
  // Test doubles record the tag and arguments. No DOM, network or real analytics service.
  const doc = {
    querySelector:() => script, referrer:'https://example.org/',
    getElementById:id => id === 'pvuv-tag' ? template : null,
    importNode:node => ({...node, removeAttribute(name) { if (name === 'data-site') delete this.dataset.site; }}),
    createElement:() => ({dataset:{}}), head:{ append:tag => tags.push(tag) },
  };
  return {win, doc, tags, script};
}

test('PVUV is inert in public HTML, absent on private pages and activated once independently of GA', () => {
  assert.match(publicScripts(), /<template id="pvuv-tag"><script defer src="https:\/\/www\.pvuv\.ai\/f\.js" data-site="XrQzTmxC" data-api="https:\/\/in\.pvuv\.ai" data-ns="cmqzdel" data-spa="false" data-cookieless="always" data-sensors="off"><\/script><\/template>/);
  assert.doesNotMatch(publicScripts(undefined,true), /pvuv|XrQzTmxC/);
  for (const path of ['/', 'https://www.wishmeteor.net/new', '/?wm_test=0', '/tool/example?utm_source=wishmeteor&utm_medium=share&utm_campaign=listing']) {
    const {win,doc,script,tags} = browser(path);
    delete script.dataset.measurementId;
    startAnalytics(win,doc);
    startAnalytics(win,doc);
    assert.equal(tags.length, 1, path);
    assert.equal(tags[0].dataset.site, 'XrQzTmxC');
    assert.equal(win.dataLayer, undefined);
  }
});

test('PVUV skips free-form URLs and unsafe referrers while GA still uses its sanitized config', () => {
  for (const [path,referrer] of [
    ['/new?q=private'], ['/compare?slugs=one,two'], ['/#private'], ['/?utm_source=x&utm_medium=share&utm_campaign=private'],
    ['/?utm_source=x&utm_medium=share&utm_source=private'], ['/', origin + '/new?q=private'], ['/', origin + '/account'],
    ['/', 'https://example.org/private'], ['/', 'https://example.org/?token=private'], ['/', 'invalid'],
  ]) {
    const {win,doc,tags} = browser(path);
    doc.referrer = referrer ?? '';
    startAnalytics(win,doc);
    assert.deepEqual(tags.map(t=>t.dataset.wishmeteorGa), ['true'], path);
  }
});

test('an address change cancels a pending PVUV initialization, leaving a loaded tag alone', () => {
  for (const event of ['wishmeteor:catalog-navigation', 'popstate', 'hashchange']) {
    for (const loaded of [false,true]) {
      const {win,doc,tags} = browser('/');
      startAnalytics(win,doc);
      assert.equal(tags.length,2);
      const tag = tags.find(t=>t.dataset.site);
      if (loaded) tag.onload();
      win.dispatchEvent(new Event(event));
      assert.equal(tag.dataset.site,loaded ? 'XrQzTmxC' : undefined);
    }
  }
});

test('only allowlisted campaigns reach the queue, with native GA user and session identifiers untouched', () => {
  const {win,doc,tags} = browser('/new?q=secret%40example.org&utm_source=newsletter&utm_medium=email&utm_campaign=launch_weekly&utm_term=secret#key');
  doc.referrer = 'https://example.org/private?reset=secret#key';
  const track = startAnalytics(win, doc);
  assert.equal(tags.length, 1);
  const config = win.dataLayer.find(args => args[0] === 'config')[2];
  assert.equal(config.page_referrer, 'https://example.org/');
  assert.equal(config.page_location, origin + '/new');
  assert.equal(config.campaign_source, 'newsletter');
  assert.equal(config.campaign_medium, 'email');
  assert.equal(config.campaign_name, 'launch_weekly');
  win.location = new URL('/category/ai-coding?q=private', origin);
  track('catalog_search', {result_bucket:'0'});
  const events = win.dataLayer.filter(args => args[0] === 'event');
  assert.deepEqual(events.map(args => args[1]), ['discovery_view','catalog_search']);
  assert.equal(events[1][2].discovery_surface, 'category');
  assert.equal(events[1][2].page_location, origin + '/category/ai-coding');
  assert.ok(events[1][2].recommendation_version);
  assert.ok(win.dataLayer.every(args => Object.prototype.toString.call(args) === '[object Arguments]'));
  assert.doesNotMatch(JSON.stringify(win.dataLayer), /secret|private|#key|utm_|client_id|user_id|session_id/);
  for (const query of ['utm_source=arbitrary&utm_medium=share', 'utm_source=x&utm_source=maker&utm_medium=share', 'utm_source=maker&utm_medium=arbitrary']) {
    const result = analyticsConfig(new URL('/?' + query, origin),'data:text/plain,private');
    assert.equal(result.page_referrer, '');
    assert.equal(result.campaign_source, undefined);
    assert.equal(result.campaign_medium, undefined);
  }
});

test('a copied listing has a distinct return event, free-form campaign names do not', () => {
  for (const [campaign,returned] of [['listing',true],['unknown',false]]) {
    const {win,doc} = browser('/tool/one-tool?utm_source=wishmeteor&utm_medium=share&utm_campaign=' + campaign);
    startAnalytics(win,doc);
    const event = win.dataLayer.find(args => args[1] === 'listing_return');
    assert.equal(Boolean(event), returned);
    if (event) assert.equal(event[2].product_slug, 'one-tool');
    assert.doesNotMatch(JSON.stringify(win.dataLayer), /unknown/);
  }
});

test('a comparison uses the rendered collection, never raw task or slug parameters', () => {
  const {win,doc,script} = browser('/compare?task=secret&slugs=private,another');
  doc.querySelector = selector => selector.includes('data-task') ? {dataset:{task:'subtitle-timing'}} : script;
  const track = startAnalytics(win,doc);
  track('compare_open',{selection_count:2});
  const events = win.dataLayer.filter(args => args[0] === 'event');
  assert.deepEqual(events.map(args => args[1]), ['discovery_view','compare_open']);
  assert.ok(events.every(args => args[2].task_slug === 'subtitle-timing' && args[2].discovery_surface === 'compare'));
  assert.doesNotMatch(JSON.stringify(win.dataLayer), /secret|private|another/);
});

test('local, automated, internal, credential-bearing and private traffic never loads a tag', () => {
  for (const path of ['http://localhost:4321/new', 'https://other.example/new', '/admin', '/account?intent=save', '/oauth/consent', '/api/auth/me', '/?%72eset=secret', '/?token=secret', '/?oauth_request=secret', '/new?code=secret', '/?credential=secret']) {
    const {win,doc,tags} = browser(path);
    startAnalytics(win,doc)('discovery_view');
    assert.deepEqual(tags, [], path);
    assert.equal(win.dataLayer, undefined);
  }
  const {win,doc,tags,script} = browser('/?wm_test=1');
  startAnalytics(win,doc);
  win.location = new URL('/compare?slugs=one,two', origin);
  startAnalytics(win,doc);
  assert.deepEqual(tags, []);
  win.location = new URL('/?wm_test=0', origin);
  assert.equal(excludeAnalytics(win,script), false);
  win.navigator.webdriver = true;
  assert.equal(excludeAnalytics(win,script), true);
  win.navigator.webdriver = false;
  script.dataset.private = 'true';
  assert.equal(excludeAnalytics(win,script), true);
  script.dataset.private = 'false';
  Object.defineProperty(win, 'sessionStorage', {get() {throw Error('disabled');}});
  win.location = new URL('/?wm_test=1', origin);
  assert.equal(excludeAnalytics(win,script), true);
});

function link(href, attributes = [], dataset = {}) {
  return {
    href, hasAttribute:key => attributes.includes(key),
    closest:selector => {
      const match = selector.match(/^\[data-(\w+)\]$/);
      if (match && dataset[match[1]]) return {dataset};
      return null;
    },
  };
}

test('official links include placement and public product context, with no outbound URL or raw query', () => {
  const tracked = [];
  for (const [path,placement] of [['/new','catalog'],['/tool/alpha','detail'],['/tool/alpha','source'],['/tool/alpha','related'],['/compare','compare'],['/collections/audio','collection'],['/blog/issue','editorial']]) {
    const slug = placement === 'related' ? 'beta' : 'alpha';
    const anchor = link('https://maker.example/?token=secret',['data-outbound'],{slug,placement,task:'audio'});
    trackLink(anchor,new URL(path,origin), (...args) => tracked.push(args));
    assert.deepEqual(tracked.at(-1), ['outbound_click',{placement,product_slug:slug,task_slug:'audio'}]);
  }
  assert.equal(tracked.length,7);
  assert.equal(discoverySurface('/compare'),'compare');
  assert.equal(discoverySurface('/new/21'),'directory');
  assert.equal(discoverySurface('/'), 'home');
  assert.equal(discoverySurface('/submit'), '');
  assert.equal(publicSlug('test@example.com'), '');
  assert.equal(publicSlug('../tool'), '');
  const local = new URL('/tool/alpha',origin);
  const track = (...args) => tracked.push(args);
  trackLink(link('https://random.example'),local,track);
  trackLink(link('https://[invalid',['data-outbound']),local,track);
  trackLink(link('/about',['data-outbound']),local,track);
  trackLink(link('mailto:private@example.com',['data-outbound']),local,track);
  assert.equal(tracked.length,7);
  trackLink(link('/tool/beta',[],{placement:'unsafe',task:'?secret'}),local,track);
  trackLink(link('/tool/alpha/card.png',['download']),local,track);
  assert.deepEqual(tracked.slice(7), [
    ['listing_open',{placement:'detail',product_slug:'beta'}],
    ['card_download',{product_slug:'alpha',card_format:'png'}],
  ]);
});

test('search counts use buckets, including zero, and skip pagination and blank searches', () => {
  const calls = [];
  const params = new URLSearchParams('q=private&category=ai-coding&pricing=all&sort=&origin=');
  assert.equal(filterCount(params),1);
  params.set('sort','newest');
  const track = (...args) => calls.push(args);
  for (const total of [0,1,5,6,20,21,2004,-1,NaN]) trackSearch(params,total,track);
  params.set('page','2');
  trackSearch(params,21,track);
  trackSearch(new URLSearchParams('q=+'),0,track);
  assert.deepEqual(calls, ['0','1-5','1-5','6-20','6-20','21+','21+'].map(result_bucket =>
    ['catalog_search',{result_bucket,filter_count:2}]));
});

test('a browser submission receipt requires a recent submit and is consumed once', () => {
  const {win} = browser('/submit');
  const form = new EventTarget(), calls = [];
  const track = (...args) => calls.push(args);
  const url = new URL('/submit?status=queued&email=secret',origin);
  observeSubmission(form,win,track);
  submissionFeedback(url,win.sessionStorage,track);
  form.dispatchEvent(new Event('input'));
  form.dispatchEvent(new Event('input'));
  form.dispatchEvent(new Event('submit'));
  submissionFeedback(url,win.sessionStorage,track);
  submissionFeedback(url,win.sessionStorage,track);
  submissionFeedback(url,{getItem:() => String(Date.now()-601_000),removeItem(){}},track);
  form.dispatchEvent(new Event('submit'));
  submissionFeedback(new URL('/submit?status=secret',origin),win.sessionStorage,track);
  assert.deepEqual(calls, [['submission_start'],['submission_feedback',{outcome:'queued'}],['submission_feedback',{outcome:'error'}]]);
});
