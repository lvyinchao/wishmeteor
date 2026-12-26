# WishMeteor discovery measurement

## Local check and release

Run `node --test tests/discovery.test.mjs`. The test records tag activation and the Google tag queue in memory. It makes no analytics requests. Ship `site.js`, `discovery.js`, `catalog-navigation.js`, the matching templates and the project settings endpoint together.

- For ordinary acceptance visits start at `/?wm_test=1`. GA4 and PVUV stay off in that tab until `/?wm_test=0` or the tab closes. If session storage is unavailable, keep the flag on every URL. WebDriver, preview hosts, private templates, accounts, admin, OAuth and credential links also skip both tags.
- PVUV runs once per eligible document, independently of the GA4 ID. Its script reads both URLs directly. Skip it for fragments, unrecognized parameters, comparisons with a slug list, private referrers and external referrers beyond the origin. Only recognized campaigns and `wm_test=0` can appear in the query. Catalog navigation cancels a still-loading tag before changing the URL. Keep automatic history tracking off to avoid sending search terms.
- PVUV uses cookieless mode with motion sensors off. Compare traffic trends within each service separately. Unique counts and page views will differ from GA4. In browser tests intercept `https://in.pvuv.ai/in` and check for one `pageview` for site `XrQzTmxC`, then check that searching does not send the query. Confirm reporting separately in PVUV using organic traffic.
- Before production acceptance, check the GA4 stream’s [enhanced measurement settings](https://support.google.com/analytics/answer/9216061?hl=en). With approval, disable automatic site search and history tracking that may read full URLs, and check outbound click and form tracking separately. Verify query redaction on actual requests. The [Google tag configuration](https://developers.google.com/analytics/devguides/collection/ga4/reference/config) and custom events here remove queries and fragments, keep only the referrer origin and leave GA identifiers intact.
- After authorization, use a separate test stream or excluded developer traffic for DebugView. Check a search, a listing, a successful copy and a visit to an official site, then verify the next daily report. The local exclusion flag suppresses even DebugView. A local queue cannot prove ingestion.

## Weekly report

Use the GA4 property timezone and a complete Monday–Sunday window. Exclude internal, developer and known automated traffic. In an export, group by the existing pair `user_pseudo_id` and `ga_session_id` from event parameters. Keep sessions with missing keys separate. In GA4 Explorations use a session segment and the Sessions metric.

1. Start with sessions containing `discovery_view` on home, directory, category, detail, compare or collection pages. Keep editorial entries in a separate breakdown.
2. Count each session once if a later `outbound_click` has an identified placement and product. Divide by the first count for the discovery click rate. Tie the source breakdown to the first qualifying click. Count distinct `product_slug` across qualifying clicks separately. Never add the automatic `click` event or sum overlapping segment totals. A click establishes intent only.
3. Register event dimensions for `discovery_surface`, `placement`, `task_slug`, `recommendation_version`, `result_bucket`, `action` and `outcome`. Use export data for individual product slugs to avoid high cardinality. Check ten sample paths against the expected order each week.

| Event | Meaning |
| --- | --- |
| `listing_open`, `product_view`, `outbound_click` | Listing selection, rendered detail and official link activation. Placements are catalog, detail, source, related, compare, collection and editorial. |
| `catalog_search` | A completed first page with a query. Use bucket `0` for zero results. The other buckets are `1-5`, `6-20` and `21+`. No search string is sent. |
| `compare_selection`, `compare_open` | Add or remove a project, then view a populated comparison. |
| `card_download`, `share_listing`, `listing_return` | Download click, confirmed clipboard write and tagged listing visit. Return visits may include the original sender. |
| `project_save`, `project_follow`, `star_added` | Confirmed API changes. Returning after sign-in only focuses the control. Email verification can resume in another tab via a single-use, 24-hour local intent containing the action and optional public slug. |
| `submission_start`, `submission_feedback` | First input and one browser receipt within ten minutes of submission. A spam trap can also return `queued`. Count new rows and publication outcomes in D1. Retire the old `submission_success` series. |

Only listed campaign values in `public/discovery.js` are forwarded. Both source and medium must be recognized. Example links include `/tool/example?utm_source=wishmeteor&utm_medium=share&utm_campaign=listing` and `/collections/subtitle-timing?utm_source=newsletter&utm_medium=email&utm_campaign=subtitle-timing`. Never put personal data in campaign fields.
