# BetaList alternative guide — November 30, 2026

- Added `/betalist-alternative-ai-tools` for builders choosing between BetaList’s paid editorial timeline and WishMeteor’s free AI directory. The indie directory hub links back to the guide, and both page sitemaps use its slashless canonical.
- Both the “betalist” and “betalist alternatives” Google Suggest queries returned “betalist alternatives” with subtype 512 on November 30. The supplied October 1–November 29 Search Console report showed little directory-query demand. [Google Suggest](https://suggestqueries.google.com/complete/search?client=firefox&q=betalist)
- Checked BetaList’s launch timeline, paid submission policy, automatic refund for declined submissions and newsletter terms on November 30. Current plan prices appear later in the submission process. [BetaList homepage](https://betalist.com/) · [FAQ](https://betalist.com/faq) · [Submission form](https://betalist.com/submit)
- Checked WishMeteor’s fee and review rules and the easi.run example against the live site. The November 23–29 issue opened with easi.run among five editorial picks from 70 public listing records added that week. [Submission guide](https://wishmeteor.net/submit-ai-tool) · [easi.run listing](https://wishmeteor.net/tool/easi-run) · [Launch Weekly](https://wishmeteor.net/blog/launch-weekly-2026-11-29)
- `pnpm test` passed 112/112, including rendered metadata, visible FAQ and schema agreement, links, indexability and Worker sitemap coverage. `pnpm build` produced 35 static pages. Local Miniflare served the built guide with HTTP 200, redirected its trailing-slash URL with HTTP 307, and served a built pages sitemap containing the canonical exactly once.

# Toolify alternative guide — November 29, 2026

| Field | Rendered value |
| --- | --- |
| Title | Toolify Alternative for Independent AI Tools \| WishMeteor |
| H1 | A Toolify alternative for independent AI tools |
| Meta description | Browse independent AI products on WishMeteor, a free Toolify.ai alternative. See what a listing tells you and how to submit your own tool for human review. |
| Canonical | `https://wishmeteor.net/toolify-alternative-ai-tools` |

- `src/pages/toolify-alternative-ai-tools.astro` adds the guide, matching Open Graph metadata, WebPage data and a FAQPage drawn from the visible answers. It links to the recent listings feed, indie directory, ImgBulk listing, Launch Weekly and its November 23–28 issue. Founders can follow the submission guide, editorial policy and dofollow policy. The TAAFT, Futurepedia and Product Hunt guides cover other discovery routes.
- `src/pages/indie-ai-tools-directory.astro` links back from its paid-placement section. `src/lib/sitemap.mjs` adds the slashless URL to the list used by both the static and Worker versions of `/sitemap-pages.xml`. The Worker also includes directory and category pagination at request time.
- `tests/toolify-alternative-ai-tools.test.mjs` checks rendered metadata, visible FAQ parity, links, robots, sitemap and route handling. `tests/sitemap.test.mjs` checks the new URL alongside paginated results. `pnpm test` passed all 109 tests. `pnpm build` generated 33 static pages. Local Miniflare served the built guide with HTTP 200 and redirected the trailing-slash request with HTTP 307. The built pages sitemap contained the canonical URL once.
- The November 29 rendered Toolify form displayed a **$99 total** and advertised a no-queue listing within 48 hours, dofollow links and permanent placement. The guide reports the displayed price without inferring billing frequency or independently verified results. Direct HTTP requests returned 403. The homepage figures (31,544 AIs and 459 categories) and daily ChatGPT update wording come from the supplied same-day homepage observation. Our second rendered view confirmed browsing by monthly visits but did not reproduce those figures or the update wording. [Toolify homepage](https://www.toolify.ai/) · [Toolify submission form](https://www.toolify.ai/submit)
- Confirmed ImgBulk’s batch features on its live listing and checked the editorial example against the approved November 23–28 issue. This section of `CODEX_SEO_REPORT.md` records local verification. [ImgBulk listing](https://wishmeteor.net/tool/imgbulk) · [Launch Weekly, November 23–28](https://wishmeteor.net/blog/launch-weekly-2026-11-28)

# There's An AI For That alternative guide — November 27, 2026

PR: https://github.com/lvyinchao/wishmeteor/pull/13 (against `main`; not merged or deployed).

- `src/pages/theres-an-ai-for-that-alternative-ai-tools.astro`: dated TAAFT comparison, task-based browsing example, submission advice, WebPage and FAQPage data.
- `src/pages/indie-ai-tools-directory.astro` and `src/lib/sitemap.mjs`: one reciprocal link and the slashless static sitemap entry.
- `tests/theres-an-ai-for-that-alternative-ai-tools.test.mjs` and `tests/sitemap.test.mjs`: rendered SEO, FAQ parity, official and internal links, hub discovery, robots and sitemap coverage.
- `CODEX_SEO_REPORT.md`: delivery record. `pnpm test` passed 106/106; `pnpm build` produced 31 pages. Local Miniflare served the built guide at `/theres-an-ai-for-that-alternative-ai-tools` with HTTP 200 and redirected the trailing-slash URL there with HTTP 307.
- Verification limits: TAAFT's homepage, launch and submit URLs returned HTTP 403 to direct re-fetches, so the guide uses the supplied November 27 observations. The live WishMeteor FullCastBook listing returned 200; live `/llms.txt` returned 404 and no file was added. The referenced `../.tessl/RULES.md` was absent. No delivery blocker; the new route has not been verified in production.

# Previous report: Futurepedia alternative guide

## Page metadata

| Field | Rendered value |
| --- | --- |
| Title | Futurepedia Alternative for AI Tools \| WishMeteor |
| H1 | A Futurepedia alternative for AI tools |
| Description | Looking for a Futurepedia alternative? Browse independent AI products on WishMeteor, see how listings are reviewed, or submit your own tool for free. |
| Canonical | `https://wishmeteor.net/futurepedia-alternative-ai-tools` |

## Files and discovery

- `src/pages/futurepedia-alternative-ai-tools.astro` adds the guide. Readers can browse `/new`, explore `/indie-ai-tools-directory` and `/category/audio-voice`, or start a listing at `/submit-ai-tool`. The score-to-MIDI example links to `/blog/launch-weekly` and its November 16–22 issue at `/blog/launch-weekly-2026-11-22`. The guide points to `/about` for editorial policy and `/product-hunt-alternative-ai-tools` for launch-day questions.
- `src/pages/indie-ai-tools-directory.astro` links back from its browsing section.
- `src/lib/sitemap.mjs` includes the slashless path in `SITEMAP_PAGES`. The static sitemap uses this list. In production the Worker handles `/sitemap-pages.xml` and adds directory and category pagination at request time.
- `tests/futurepedia-alternative-ai-tools.test.mjs` checks rendered metadata, indexability, WebPage and visible FAQPage parity, links, robots and the static sitemap. `tests/sitemap.test.mjs` checks the new URL alongside paginated Worker results.
- `CODEX_SEO_REPORT.md` records the changes and checks.

## Verification

- `pnpm test` passed all 103 tests. `pnpm build` produced 30 static pages, including the guide.
- A local Wrangler asset server served the production build using the repository’s HTML handling. The trailing-slash request returned 307 to the slashless URL, which returned 200 and declared the expected canonical. The built pages sitemap contained that URL once. Both local and live `/llms.txt` returned 404. The new guide’s production response remains unverified pending deployment.
- On November 26, 2026 (Asia/Shanghai), Futurepedia’s homepage featured a Personal AI Plan, its categories returned 200, and GET requests to `/submit-tool` and `/submit` returned 404. [Futurepedia homepage](https://www.futurepedia.io/) · [AI tool categories](https://www.futurepedia.io/ai-tools)
- Checked the editorial and submission claims against WishMeteor’s public pages and this checkout. The latest checked-in Launch Weekly issue covers November 16–22. [About](https://wishmeteor.net/about) · [Submission guide](https://wishmeteor.net/submit-ai-tool) · [November 16–22 issue](https://wishmeteor.net/blog/launch-weekly-2026-11-22)
- Google Suggest returned both “futurepedia alternative” and “futurepedia io alternative.” The supplied Search Console and Reddit observations were not independently rechecked. [Google Suggest response](https://suggestqueries.google.com/complete/search?client=firefox&q=futurepedia%20alternative)
