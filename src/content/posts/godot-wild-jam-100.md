---
approved: true
title: "Godot Wild Jam #100: Make Something Small, Finish It"
description: "Godot Wild Jam reaches its 100th edition. A look at the milestone, the nine-day schedule, the no-generative-AI rules, and a practical plan for finishing a small playable game."
pubDate: 2026-12-12
category: "community-events"
tags: [godot, game-jam, indie-games, creative-practice]
toolRefs: []
sources:
  - { url: "https://godotengine.org/article/godot-wild-jam-100/", title: "Godot Wild Jam #100 — Godot Engine", observedAt: "2026-12-12" }
  - { url: "https://itch.io/jam/godot-wild-jam-100", title: "Godot Wild Jam #100 — dates and entry rules", observedAt: "2026-12-12" }
  - { url: "https://godotwildjam.com/", title: "Godot Wild Jam — community and participation", observedAt: "2026-12-12" }
  - { url: "https://godotwildjam.com/news/godot-wild-jams-policy-on-generative-ai/", title: "Godot Wild Jam's Policy on Generative AI", observedAt: "2026-12-12" }
  - { url: "https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html", title: "Exporting projects — Godot documentation", observedAt: "2026-12-12" }
---

A small game that someone else can open, understand, and finish is a substantial creative achievement. Godot Wild Jam's hundredth edition is a timely invitation to make one.

In a [December 11 anniversary post on the Godot website](https://godotengine.org/article/godot-wild-jam-100/), founder Kati Baker looks back on eight years of the community event. At the time of that announcement, participants had submitted **9,686 games**. Baker invites the community to help bring that total past 10,000 during edition #100. That is a goal for this edition, not an already-achieved result.

The event's appeal is its repeatable rhythm: a monthly, nine-day period with two weekends, built around making something new without crunch. For a developer with a job, studies, or family commitments, that can be a more realistic invitation than an uninterrupted weekend sprint.

## The dates, with the time zone made explicit

The [#100 event page on itch.io](https://itch.io/jam/godot-wild-jam-100) lists a submission window of **December 11–20, 2026**. The community's published kickoff time is **4 p.m. in New York**, which in December corresponds to 21:00 UTC.

| Milestone | UTC | Beijing / Shanghai time |
| --- | --- | --- |
| Submission window opens | December 11, 21:00 | December 12, 05:00 |
| Submission deadline | December 20, 21:00 | December 21, 05:00 |

Check the live event page for the current countdown and any organizer updates. A deadline should be something you can meet while rested, rather than the exact minute you plan to finish building.

## Read the rules before choosing your workflow

The event requires a new game made in Godot during the jam. Solo entries and teams of up to six are allowed. The rules permit templates and existing assets you have the rights to use, while keeping the emphasis on making a new work. Check licenses and retain credits as you go. [Source: the current entry rules.](https://itch.io/jam/godot-wild-jam-100)

There is a particularly important boundary for readers who discover creative tools through WishMeteor: **this jam prohibits generative-AI content**. The organizers' [dedicated policy](https://godotwildjam.com/news/godot-wild-jams-policy-on-generative-ai/) covers code, images, sound, writing, and marketing material. The entry rules explicitly extend that restriction to the game's itch.io page. An asset does not become eligible simply because someone else generated it or sold it to you.

For this event, plan around your own work, clearly licensed eligible resources, and human collaboration. If the origin of a resource is uncertain, ask the organizers before putting it into an entry.

## What the optional Wildcards add

Alongside the main theme, Godot Wild Jam offers optional **Wildcards**: extra constraints or ideas that can push a familiar mechanic in a new direction. The [community FAQ](https://godotwildjam.com/) explains that ignoring them does not affect the score. Pick none, one, or more according to what helps your idea.

The useful design question is whether a constraint makes the game easier to describe. A restriction that produces one memorable interaction can be valuable. Three restrictions that require three extra systems may simply consume the time you needed for testing. Check the current theme and Wildcards on the live event page rather than carrying over an older edition's prompts.

## A nine-day plan built around a playable loop

The following is an editorial planning suggestion, not an official schedule or a promise about judging.

**Days 1–2: find the smallest interesting action.** Write one sentence about what the player does. For example: guide a light through a dark room while its battery fades. Prototype the input, the immediate response, and a simple success or failure condition. If that interaction is unclear with plain shapes, postpone the larger world and investigate the interaction first.

**Days 3–4: finish one complete round.** Add a beginning, a short sequence of decisions, an ending, and a restart. Let a person who has not seen your editor try it. Watch where they hesitate. A single room that communicates its goal is a stronger foundation than a large map whose rules only its creator understands.

**Days 5–6: make the feedback readable.** Work on movement, collisions, contrast, sound levels, and the signals that explain success or danger. Keep the controls visible. Consider readable text, a mute option, and avoiding information conveyed by color alone. Remove a feature if it repeatedly makes the central action harder to understand.

**Days 7–8: test the build someone else will receive.** Export, upload, and open the game through the intended player path. Check the first launch, input focus, restart, missing resources, and the actual ending. Ask a teammate or friend to test without your spoken instructions. Give them a specific question, such as whether they understood why a round ended.

**Day 9: package and submit with time in reserve.** Prepare your own screenshots, credits, controls, and a concise description of the game. Confirm that the right file is attached and the jam submission is complete. Use the remaining time for a short final playthrough and essential fixes, rather than a new progression system.

## Export early enough to discover the boring problems

Godot's [export documentation](https://docs.godotengine.org/en/stable/tutorials/export/exporting_projects.html) explains that a playable export needs a platform preset and the appropriate export templates. Exporting only a PCK or ZIP resource pack is different from producing a playable desktop build.

An early export is therefore a useful design milestone. It can reveal a missing resource, an input assumption, or a platform setup problem while there is still room to respond. The community also [encourages testing both in the editor and on the uploaded itch.io page](https://godotwildjam.com/).

Treat the published build as the product. The editor is where you make it; another person's first minute with the game is where you learn whether it communicates.

## A hundredth edition is a good reason to begin

Godot Wild Jam is a community event, [independent of the Godot Foundation](https://godotwildjam.com/). Its longevity offers something useful for a first-time participant: a place to find teammates, ask questions, and learn from other people's small finished games.

There is no need to make your dream game in nine days. Choose an interaction you can explain, finish a version another person can play, and leave yourself enough time to hear what they experienced.

[Open Godot Wild Jam #100 on itch.io](https://itch.io/jam/godot-wild-jam-100) for joining, the current theme, and the authoritative rules. The [community site](https://godotwildjam.com/) links to Discord for team formation and organizer support.
