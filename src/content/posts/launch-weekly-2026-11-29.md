---
approved: true
title: "Launch Weekly: From generated outputs to usable work"
description: "Five editorial picks from 70 listings added November 23–29: agent browsers, Roblox projects, image batches, subtitles and 3D assets, ranked by practical potential."
pubDate: 2026-11-30
updatedDate: 2026-12-26
category: "Launch Weekly"
tags: [launch-weekly, product-reviews, workflow-tools, creator-tools]
toolRefs: [easi-run, levelshaper, bulkimg-flow, geeklink, trellis2-com, jarvis-rescue-lab, ai-room-design-online]
sources:
  - { url: "https://wishmeteor.net/api/content?limit=48", title: "WishMeteor public listing dates and product categories", observedAt: "2026-11-30" }
  - { url: "https://easi.run", title: "easi.run public product overview", observedAt: "2026-11-30" }
  - { url: "https://docs.easi.run", title: "easi.run session control, deployment and API documentation", observedAt: "2026-11-30" }
  - { url: "https://levelshaper.com", title: "LevelShaper public map previews and Roblox export workflow", observedAt: "2026-11-30" }
  - { url: "https://bulkimgflow.com", title: "BulkIMG Flow task preparation, batch review and exports", observedAt: "2026-11-30" }
  - { url: "https://bulkimgflow.com/pricing", title: "BulkIMG Flow credit packs and recurring plans", observedAt: "2026-11-30" }
  - { url: "https://geeklink.dev", title: "GeekLink subtitle tools, platform support and license options", observedAt: "2026-11-30" }
  - { url: "https://trellis2.com", title: "trellis2.com public sample and image-to-3D workflow", observedAt: "2026-11-30" }
  - { url: "https://trellis2.com/pricing", title: "trellis2.com managed generation pricing", observedAt: "2026-11-30" }
  - { url: "https://whylieineed.beer/lab/proof-challenge/v1/", title: "JARVIS local Proof Challenge and declared limitations", observedAt: "2026-11-30" }
  - { url: "https://roomdesign-ai.online", title: "AI Room Design samples, trial limits and concept boundaries", observedAt: "2026-11-30" }
---

**November 23–29, 2026 · complete week · Beijing time**

WishMeteor added **70 currently public listing records** during this complete week, compared with **47** in the preceding complete week. **Image & Video accounts for 44 of 70 records (62.9%)**, versus 26 of 47 (55.3%) previously. That is a description of this directory's additions, not a measurement of customer demand or adoption. Listing dates can include older products newly added to WishMeteor, and related domains or language editions can appear separately.

The most useful question this week is what happens after the first output appears. Can a person interrupt the automation? Can a creator inspect a batch, edit the result in an existing tool, or identify what still needs fixing? Five products provide concrete ways to examine those questions.

The order below is an editorial assessment of **problem clarity, visible usability, differentiation, repeat-use potential and verifiable limits**. Votes, stars and popularity measurements are excluded. Potential is a hypothesis about a useful recurring job, not a prediction of commercial success. Public product pages, examples, documentation and pricing were reviewed on November 30; the reporting window is determined separately by listing dates.

## 1. easi.run — the clearest recurring operator problem

[easi.run](/tool/easi-run) gives an agent a Chrome session on a Linux server controlled by the operator, with a live view for a person who can take over and return control. Its documentation describes a control lease, saved session state, file transfer, recording, MCP access and an HTTP API.

This addresses a specific obstacle in repeated browser work: a task may need a person for one step without losing everything that came before it. Putting observation, intervention and continuation in the same session gives an engineering team something more useful to evaluate than an unattended demo. Source availability also makes the architecture inspectable.

**Current boundary.** Self-hosting still requires Docker, server operation and responsibility for sensitive sessions. Published redaction and isolation mechanisms are design claims, not a security assurance from this review. We did not deploy the server, test recovery under load or audit its isolation.

**Next useful measure:** across a small permitted task set, record successful resumptions after human takeover, failed resumptions and active human minutes per completed task. Repeat use becomes plausible when interruption is a manageable part of the workflow.

## 2. LevelShaper — a handoff a game creator can continue editing

[LevelShaper](/tool/levelshaper) starts with a Roblox game idea and presents a browser map preview plus a downloadable .rbxlx place for Roblox Studio. Public examples cover obbies, tycoons and other familiar patterns, with the preview tied to a native project format.

The destination is the interesting product choice. A creator can use the generated place as a starting point inside the editor where the rest of the game work already happens. That creates a credible repeated job: try another layout, inspect its structure and refine it, rather than treating a generated preview as a finished release.

**Current boundary.** The site advertises a first-game offer alongside paid usage. Maps, scripts, saving and shops still need inspection and play-testing. We reviewed the public examples and export workflow without opening a generated place in Studio or verifying game purchases and persistence.

**Next useful measure:** correction minutes until a prototype is playable and understandable in Studio, compared with starting from a blank place. Include the time to find and fix unclear scripts, not only the time to produce a map.

## 3. BulkIMG Flow — coordination that can make a batch worth repeating

[BulkIMG Flow](/tool/bulkimg-flow) separates three inputs: different prompts, a group of photos to edit, and variations from a shared reference. Its public workflow accepts spreadsheet rows, moves tasks through review before generation, and describes individual retries plus ZIP export with prompt records.

The opportunity sits around the generation model. A catalog team or illustrator begins with a set of briefs and needs to keep the inputs, cost and output files aligned. Shared instructions with per-image changes can reduce repeated setup while preserving a reason to inspect each result separately.

**Current boundary.** Credit packs and recurring plans have different validity rules, and quotes depend on the selected model and settings. A price per attempted image is not the cost of an accepted final set. We reviewed the visible task flow, examples and pricing without running a paid batch, validating retries or checking a completed ZIP.

**Next useful measure:** total spend and review minutes per accepted image, including rejected outputs and retries. Also check whether filenames and prompt records remain complete when only part of a batch succeeds.

## 4. GeekLink — different subtitle problems get different starting points

[GeekLink](/tool/geeklink) distinguishes text burned into video frames, speech that needs transcription, and an existing subtitle file that needs translation. Its public desktop workflow includes editable lines and timing, with subtitle and video export routes.

This is a clear product decision because the three inputs require different kinds of recovery. An editor can choose the right starting route, then carry the result into a familiar post-production workflow. The value is in correction and handoff as much as initial recognition.

**Current boundary.** The Mac build targets supported Apple Silicon systems; the site also lists a Windows desktop build. A seven-day Pro trial is distinct from paid license options, and local and cloud-assisted features have different requirements. We did not install either build or benchmark recognition and translation.

**Next useful measure:** correction minutes for ten minutes of permitted footage, using difficult burned-in captions, proper names and more than one speaker. Verify exported timing as well as the first transcript.

## 5. TRELLIS 2 at trellis2.com — a useful inspection step before a 3D import

[TRELLIS 2 (trellis2.com)](/tool/trellis2-com) is a third-party workbench around image-to-3D generation. Its public page offers a sample GLB, a browser preview and a free route linked to Microsoft's hosted model demo, while managed generation is sold through the site's own credit plans.

The promising workflow is explicit about the next step: look at the mesh and materials before bringing the asset into Blender or a game engine. A product designer or game prototyper needs an inspectable file, not only a convincing rendered thumbnail. A preview can make early rejection cheaper if it reveals that a source image will not produce a useful asset.

**Current boundary.** The external free demo has its own availability and quota; it is separate from the commercial managed service. A supplied sample does not prove the quality of a new generation. We did not generate a paid model, validate its topology or import it into a downstream project.

**Next useful measure:** cleanup minutes per usable prototype, with notes on missing surfaces, material errors and scale corrections. Compare results from a fixed permitted reference set rather than selecting one attractive example.

## Two more products to watch

**[JARVIS Rescue Lab](/tool/jarvis-rescue-lab)** contributes a useful discipline: declare a small agent or MCP task, an acceptance rule, a cost limit and allowed human help before recording the outcome. Its linked Proof Challenge is a local browser scorecard, not an agent runner, certification or independent review. The wider site contains fictional satire and separate optional purchases; the scorecard should be judged on whether it produces a clearer evidence trail.

**[AI Room Design](/tool/ai-room-design-online)** provides photo-based room concepts and virtual staging, with visible comparisons and explicit limits. Its samples are not measured plans, and furniture or structural details may change. The useful follow-up is whether a person can identify those changes before using a concept to guide a real purchase or renovation.

## Three patterns in this week's catalog

### 1. An output becomes more useful when it has somewhere to go

LevelShaper targets a native Roblox place; GeekLink carries recovered text into editable subtitles; trellis2.com presents a GLB and a preview before import. These are different creative jobs with a shared evaluation question: how much work remains before another tool or person can use the result? The handoff is visible; reliable downstream completion remains to be tested.

### 2. Control and review are part of a repeatable workflow

easi.run exposes human takeover inside a live session. BulkIMG Flow puts task and credit review before a batch starts. JARVIS asks a person to set the success rule before claiming completion. In this cohort, these are concrete alternatives to judging a product only by its first attractive result. The next evidence should be recoverability, correction time and human effort.

### 3. A free sample is a different product promise from finished work

The TRELLIS route distinguishes an external demo from managed generation. GeekLink distinguishes a trial from licenses. AI Room Design distinguishes saved examples and a small account trial from paid designs, while describing the output as a concept. These boundaries affect whether a tool fits a recurring job. They do not establish demand, but they give a reviewer practical choices to verify before committing to a workflow.

## Category changes

Both columns cover complete Monday-to-Monday weeks in Asia/Shanghai. Counts are records still public at collection. Category labels and listing decisions can affect the mix; a category increase is not evidence of increased customer demand.

| Category | Nov 23–29 | Nov 16–22 | Change |
| --- | ---: | ---: | ---: |
| Image & Video | 44 | 26 | +18 |
| Voice & Music | 8 | 7 | +1 |
| Education & Learning | 3 | 2 | +1 |
| Marketing & Growth | 3 | 0 | +3 |
| Writing & Research | 3 | 3 | 0 |
| Business Services | 2 | 0 | +2 |
| Maker Tools | 2 | 4 | -2 |
| Agents & Automation | 1 | 0 | +1 |
| Chat & Assistants | 1 | 0 | +1 |
| Search & RAG | 1 | 0 | +1 |
| Evals & Ops | 1 | 0 | +1 |
| Models & Inference | 1 | 0 | +1 |
| New discoveries | 0 | 5 | -5 |
| **Total** | **70** | **47** | **+23** |

## Every listing added during the week

<details>
<summary>Browse all 70 listings in publication order</summary>

Publication order, using Beijing dates. Domain-qualified names distinguish particular services; the list should not be read as 70 separate model developers or independently verified businesses. Beta entries remain marked as such.

| Date | Listing | Focus | Status |
| --- | --- | --- | --- |
| 11-23 | [CoverTune](/tool/covertune) | Rework an uploaded song into a different musical style, with lyric choices and downloadable MP3 takes. | Public listing |
| 11-23 | [FloofVid](/tool/floofvid) | Turn one or two pet photos into short dancing, singing, talking or birthday videos with scene controls. | Public listing |
| 11-23 | [TranscribeBolt](/tool/transcribebolt) | Convert audio or video recordings into editable text, timestamped transcripts and downloadable SRT or VTT subtitles. | Public listing |
| 11-23 | [ChipmunksDanceAI.app](/tool/chipmunks-dance-ai-app) | Cast one to three photos in a fixed trio dance routine and export a short portrait MP4 with sound or a silent copy. | Public listing |
| 11-24 | [TextImageEdit](/tool/textimageedit) | Replace words already inside a photo or graphic, using the original lettering and surroundings as a visual reference. | Public listing |
| 11-24 | [Auteo](/tool/auteo) | Explore video, image, voiceover and music ideas in a creative workspace with model choices and credit quotes. | Public listing |
| 11-24 | [Whisper Web](/tool/whisper-web) | Transcribe audio with a free on-device browser mode or an optional paid cloud workflow for larger recordings. | Public listing |
| 11-24 | [Live Face Swap](/tool/live-face-swap) | Preview webcam face swapping, scene restyling or outfit effects in a browser studio with cloud video processing. | Public listing |
| 11-24 | [Imgraft](/tool/imgraft) | Restyle a photo with visual presets or a written instruction, compare results and branch from earlier editing steps. | Public listing |
| 11-25 | [PasteQuill](/tool/pastequill) | Read video captions as timestamped transcripts, copy clean text, or download TXT and SRT files from public links. | Public listing |
| 11-25 | [EveryGen AI](/tool/everygen-ai) | Plan a visual idea, create a starter image and compare credit-priced text-to-video or image-to-video workflows. | Public listing |
| 11-25 | [LevelShaper](/tool/levelshaper) | Describe a Roblox game idea, preview its map in the browser and export an editable .rbxlx place for Roblox Studio. | Public listing |
| 11-25 | [Buzzsift](/tool/buzzsift) | Research public brand conversations with linked-source reports, sentiment summaries and optional AI assistant access. | Public listing |
| 11-25 | [Pet Tarot Cards](/tool/pet-tarot-cards) | Turn a pet photo into personalized tarot artwork, with a free first card and paid decks, guidebooks and print files. | Public listing |
| 11-25 | [GenderSwapApp](/tool/genderswapapp) | Explore more feminine or masculine portrait styling from a photo, with two free images and optional prepaid credits. | Public listing |
| 11-25 | [DLSS 5 Guide](/tool/dlss-5-guide) | Look up GPU names against an independent DLSS compatibility guide and read links to published NVIDIA information. | Public listing |
| 11-25 | [How Attractive Am I](/tool/how-attractive-am-i) | Explore photo-based facial proportion measurements and hairstyle ideas through a free browser tool with an optional paid report. | Public listing |
| 11-25 | [Luvvoice](/tool/luvvoice) | Convert text or documents into downloadable speech, with standard voices, audiobook tools and optional voice cloning. | Public listing |
| 11-25 | [Multiple Face Swap AI](/tool/multiple-face-swap-ai) | Assign different replacement faces to people in group photos, videos or GIFs through a browser workspace. | Public listing |
| 11-26 | [Tellreel](/tool/tellreel) | Create narrated vertical videos from a topic, combining scripts, illustrations and animated captions in one workflow. | Public listing |
| 11-26 | [Magi2AI](/tool/magi2ai) | Create short audiovisual clips from scene prompts and reference images through an independent MAGI-2 web studio. | Public listing |
| 11-26 | [Voiceslab](/tool/voiceslab) | Create speech from scripts with standard voices or a permitted voice sample, with free allowances and paid usage options. | Public listing |
| 11-26 | [WelchesLLM](/tool/welchesllm) | Explore local LLM hardware fit, model comparisons and GPU offers through the German-language edition of the QuelLLM project. | Public listing |
| 11-26 | [RegulIA](/tool/regulia) | Use a French-language AI Act questionnaire to identify topics to review, with optional personalized documentation packs. | Public listing |
| 11-26 | [Hand On Web AI Visibility Checker](/tool/hand-on-web-ai-visibility-checker) | Request a human-reviewed report on how selected AI assistants mention a business, with sources and suggested improvements. | Public listing |
| 11-26 | [easi.run](/tool/easi-run) | Run Chrome sessions on your own Linux server for AI agents, with live viewing, human takeover and saved browser profiles. | Public listing |
| 11-27 | [Ghost Mannequin Tool](/tool/ghost-mannequin-tool) | Turn existing clothing photos into invisible-mannequin, flat-lay, recolored or on-model catalog images. | Public listing |
| 11-27 | [H3Img](/tool/h3img) | Generate still images or edit reference photos in an independent MiniMax H3 Image browser studio with visible credit quotes. | Public listing |
| 11-27 | [IAPRO](/tool/iapro) | Explore AI workflow scenarios with a free French-language calculator, alongside paid deployment, training and consulting services. | Public listing |
| 11-27 | [La Gazette IA](/tool/la-gazette-ia) | Read French-language AI news, practical guides and editorial tool roundups before exploring the linked services yourself. | Public listing |
| 11-27 | [GistMint](/tool/gistmint) | Turn video captions into searchable transcripts and subtitle exports, with optional paid transcription and summarization tools. | Public listing |
| 11-27 | [DataXAPI](/tool/dataxapi) | Connect software or AI assistants to structured public social, creator, advertising and commerce data through REST or MCP. | Public listing |
| 11-27 | [SkipperGrowth](/tool/skippergrowth) | Explore website SEO and AI-search readiness through a browser console with free checks and optional paid monitoring or reviews. | Public listing |
| 11-27 | [ImgBulk](/tool/imgbulk) | Organize multiple image prompts or reference tasks in one batch, review credit estimates and download completed results together. | Public listing |
| 11-27 | [LoveImage](/tool/loveimage) | Explore prompt-based image and video creation with reference workflows, editing tools and a limited no-signup image trial. | Public listing |
| 11-27 | [PNGMaker](/tool/pngmaker) | Create prompt-based PNG assets with transparency options, style presets and a background-removal tool for existing images. | Public listing |
| 11-27 | [LoreTypes](/tool/loretypes) | Explore free themed quizzes for self-reflection, including aura colors, archetypes, alignment and fictional past-life stories. | Public listing |
| 11-28 | [ViewMax AI Tone Rewriter](/tool/viewmax-ai-tone-rewriter) | Explore a planned tone-rewriting workflow for scripts and captions inside the ViewMax creative suite. | Beta / check availability |
| 11-28 | [PSL Ratings](/tool/psl-ratings) | Explore photo-based facial proportion estimates with a free basic rating and links to more detailed reports. | Public listing |
| 11-28 | [PayForGPT](/tool/payforgpt) | Browse a third-party subscription storefront with published prices, order lookup and assisted activation procedures. | Public listing |
| 11-28 | [Meigen AI (ai-meigen.com)](/tool/meigen-ai-ai-meigen) | Create images or short videos from prompts and references through the ai-meigen.com browser workspace. | Public listing |
| 11-28 | [EaseMate AI (easemate.net)](/tool/easemate-ai-easemate-net) | Explore image generation, short-video tools and photo transformations in the easemate.net browser suite. | Public listing |
| 11-28 | [Genjutsu AI (genjutsu.video)](/tool/genjutsu-video) | Recast a source video with reference characters using a browser-based motion-transfer workflow. | Public listing |
| 11-28 | [Wan3 AI (wan3.io)](/tool/wan3-io) | A submitted text-and-image video-generation service whose browser accessibility remains unverified. | Beta / check availability |
| 11-28 | [Bulin 47 AI (bulinaivideo.org)](/tool/bulin-ai-video-org) | Place an authorized portrait into a fictional music-performance clip using a focused browser video workflow. | Public listing |
| 11-28 | [Tesla Roadster AI (teslaroadsterai.org)](/tool/tesla-roadster-ai-org) | Turn a vehicle or subject photo into a fictional stunt clip using ready-made ramp and flying-car scenes. | Public listing |
| 11-28 | [ConsistentCharacterAI (.com)](/tool/consistentcharacterai-com) | Develop reference-led character images and explore related portrait or style workflows in a browser. | Public listing |
| 11-28 | [Opus 5.5 Video (opusvideogen.com)](/tool/opusvideogen) | Turn a written brief or product idea into a code-rendered motion-graphics video through a browser workspace. | Public listing |
| 11-28 | [Tiny Desk AI (tinydeskvideo.org)](/tool/tiny-desk-ai-org) | Transform a permitted portrait or group image into a fictional miniature live-band performance clip. | Public listing |
| 11-28 | [AI Manga Translator (.net)](/tool/ai-manga-translator-net) | Translate text in manga-page images with a browser workflow for page uploads, language choices and reviewed output. | Public listing |
| 11-28 | [Live Face Swap (.online)](/tool/live-face-swap-online) | Preview cloud-based webcam transformations and create themed photos or short character clips in a browser. | Public listing |
| 11-28 | [Image Describer (.app)](/tool/image-describer-app) | Turn images into editable descriptions, alt-text drafts, extracted text or creative prompts through a free browser tool. | Public listing |
| 11-28 | [MAGI-2 Studio (magi-2ai.org)](/tool/magi-2ai-studio) | Plan short visual scenes from prompts and reference media in the magi-2ai.org creative workspace. | Public listing |
| 11-28 | [QuelLLM](/tool/quelllm) | Browse a French local-model catalog, hardware-fit resources and public data interfaces from the QuelLLM project. | Public listing |
| 11-28 | [Imagelier](/tool/imagelier) | Replace text in flattened images through a focused editor for screenshots, menus, posters and product visuals. | Public listing |
| 11-28 | [ImgLoop](/tool/imgloop) | Combine prompt-based photo edits with local canvas tools for cleanup, restoration, background changes and relighting. | Public listing |
| 11-28 | [Vidloop](/tool/vidloop) | Create short videos from prompts, source images or references in a multi-model workbench with quoted credit costs. | Public listing |
| 11-28 | [GeekLink](/tool/geeklink) | Extract burned-in subtitles, transcribe speech and translate subtitle files in a desktop editing and export workflow. | Public listing |
| 11-28 | [Doodara](/tool/doodara) | Turn a story idea into an illustrated picture book with age, language and style choices and an online reading preview. | Public listing |
| 11-28 | [Remove Text From Video](/tool/remove-text-from-video-net) | Preview removal of burned-in captions or text overlays from authorized clips before paying to process the full video. | Public listing |
| 11-29 | [No Restrictions AI](/tool/no-restrictions-ai) | Create images from prompts or reference photos in a browser workspace with model choices and credit previews. | Public listing |
| 11-29 | [Bild zu Bild (bild-zu-bild.de)](/tool/bild-zu-bild-de) | Edit reference photos with German-language prompts, model choices and format controls in a browser studio. | Public listing |
| 11-29 | [KI Bilder Erstellen](/tool/ki-bilder-erstellen-im) | Create images from German text prompts and edit reference photos with model and output controls shown before generation. | Public listing |
| 11-29 | [BulkIMG Flow](/tool/bulkimg-flow) | Prepare image batches from prompts, spreadsheets or photos, review task costs, and export completed files together. | Public listing |
| 11-29 | [CloneCut](/tool/clonecut) | Plan video variations from permitted reference clips and images, with edit instructions, model choices and credit previews. | Public listing |
| 11-29 | [Raphael AI (raphaelai.pl)](/tool/raphael-ai-pl) | Generate and edit images through a Polish-language studio with model choices, photo tools and optional video workflows. | Public listing |
| 11-29 | [EzRemove.pl](/tool/ezremove-pl) | Remove image backgrounds, clean up permitted photo material and explore upscaling tools in a Polish-language studio. | Public listing |
| 11-29 | [TRELLIS 2 (trellis2.com)](/tool/trellis2-com) | Explore image-to-3D workflows with a public sample GLB, browser previews and paid managed generation options. | Public listing |
| 11-29 | [JARVIS Rescue Lab](/tool/jarvis-rescue-lab) | Record a scoped agent or MCP task, its evidence, cost and human intervention in a private browser scorecard. | Public listing |
| 11-29 | [AI Room Design (roomdesign-ai.online)](/tool/ai-room-design-online) | Explore room restyling and virtual staging from your own photo, then compare concept images against the original space. | Public listing |

</details>

## Scope and method

The reporting interval is **November 23, 2026 at 00:00 through November 30 at 00:00, Asia/Shanghai**, with the right boundary excluded. In UTC: **2026-11-22T16:00:00.000Z** through **2026-11-29T16:00:00.000Z**. The preceding complete week starts at **2026-11-15T16:00:00.000Z**. Membership uses publishedAt, not submission dates or a vendor's original release date. Today's new listings therefore belong to the next issue.

The collection read **31 consistent-version pages containing 1463 unique public records**, at **2026-11-30T02:28:54.236Z**. Only product information, dates, status and categories were retained for the cohort. Public interfaces, samples, documentation and pricing inform the editorial judgments. Paid outputs, authenticated API coverage, desktop execution, server isolation and downstream file imports were not independently tested. Each pick names a practical next test rather than implying those checks have already passed.

This complete-week issue follows the [November 28 progress edition](/blog/launch-weekly-2026-11-28). The additional records reflect its later reporting boundary. [Browse Launch Weekly](/blog/launch-weekly) for the previous complete issue and future editions.
