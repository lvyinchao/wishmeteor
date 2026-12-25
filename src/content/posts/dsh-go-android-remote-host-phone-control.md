---
approved: true
title: "Does DSH Go Need Phone Control to Check a Task on Your PC?"
description: "Keep an eye on a desktop task from Android, check which folder your agent can see and decide what to do when the connection drops."
pubDate: 2026-12-25
category: "AI systems"
tags: [android, deepseek, ai-agents, remote-work]
toolRefs: [kryzz-ai-d5df379b, termphin-26efaaf2, droidtty-9f1735f9]
sources:
  - { url: "https://github.com/ccch1mneyyy/dsh-Go/releases/tag/v2.3.3", title: "DSH Go 2.3.3 release notes for Android", observedAt: "2026-12-25" }
  - { url: "https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/README.en.md", title: "DSH Go 2.3.3 features, storage and model costs", observedAt: "2026-12-25" }
  - { url: "https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/docs/guide/en/03-engine-hosts.md", title: "DSH Go guide to local engines and remote hosts", observedAt: "2026-12-25" }
  - { url: "https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/docs/guide/en/17-workspaces.md", title: "DSH Go guide to workspace folders and display names", observedAt: "2026-12-25" }
  - { url: "https://github.com/deepseek-ai/DeepSeek-Harness", title: "DeepSeek AI on the DeepSeek Harness developer preview", observedAt: "2026-12-25" }
  - { url: "https://computingforgeeks.com/dsh-go-android-linux-ssh/", title: "Josphat Mutai’s Android and Linux connection test at ComputingForGeeks", observedAt: "2026-12-25" }
  - { url: "https://www.reddit.com/r/DeepSeek/comments/1y217f2/comment/19szbsbldfbds/", title: "r/DeepSeek discussion about a mobile API client for studying and writing", observedAt: "2026-12-25" }
  - { url: "https://x.com/HE611luck/status/2136425481993879552", title: "A reader’s use case for checking desktop progress from a phone on X", observedAt: "2026-12-25" }
---

No. If a DeepSeek Harness task is already running on your computer, you can use **Remote host** in DSH Go and leave Android screen control off. The important step is connecting to the same running instance. Even a successful connection to the right computer can leave you looking at an empty chat list.

The December 23 update gives readers a good reason to ask. The [DSH Go 2.3.3 release](https://github.com/ccch1mneyyy/dsh-Go/releases/tag/v2.3.3) added a floating preview for an Android app running on Skydive’s background screen. That window shows what is happening inside a phone app. To check whether a desktop agent finished processing a folder of photos, look in the desktop session and its output folder.

## Start with the task you want to get back to

A [post on X](https://x.com/HE611luck/status/2136425481993879552) suggested a familiar use for DSH Go. You leave your desk while a job is running and want to check how far it got. A [reader on r/DeepSeek](https://www.reddit.com/r/DeepSeek/comments/1y217f2/comment/19szbsbldfbds/) had a different need. They wanted mobile access to a model for study and creative writing. One respondent found DSH Go useful but awkward on a phone. Another preferred a browser for the lighter setup.

Both choices make sense. A writer can start a new conversation and paste in a paragraph. A running job has history, files and possibly a question waiting for an answer. Starting another conversation with the same model gives you none of that context by itself.

[DeepSeek Harness](https://github.com/deepseek-ai/DeepSeek-Harness), often shortened to DSH, is the software that runs the agent and its tools. DeepSeek describes it as a developer preview. [DSH Go](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/README.en.md) is a community client maintained separately from DeepSeek. Three choices determine what happens when you send a message.

- **Where the agent runs.** Choosing This phone installs the runtime on Android. The project suggests keeping about 1 GB free. A remote-only setup skips that installation and uses a computer that must remain available.
- **Where the model answers.** DSH Go is free. Requests go to the model provider you configure, and that provider’s rates apply. Running tools on the phone can still involve sending text to a hosted model.
- **What the assistant can operate.** Skydive can interact with Android apps. Leave it off for the desktop check. Connecting to a remote agent still gives you access to whatever actions that agent can take on its host.

## One computer can have two sessions

Imagine a photographer has asked DSH to build a contact sheet from 80 product photos. At lunch, the phone connects to the studio computer, but the conversation about the shoot is missing. Asking the new chat to “finish the contact sheet” risks starting a second job while the first is still writing files.

The [version 2.3.3 host guide](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/docs/guide/en/03-engine-hosts.md) describes two ways to connect over SSH, the remote connection between the phone and the computer. **Managed DSH** lets the app start or reuse an instance. Even testing the connection can leave that instance running. This is convenient when the phone will normally start the work.

Choose **Existing DSH** when you already manage the running instance. The app connects to the specific instance you select. You remain responsible for starting it and keeping it running.

Open the chat list and tap the host name at the bottom. Check the host first, then the workspace path, then the original conversation. The [workspace guide](https://github.com/ccch1mneyyy/dsh-Go/blob/v2.3.3/docs/guide/en/17-workspaces.md) explains why the path matters. You can change the name shown in the app while the folder on disk stays exactly where it was. Two folders labelled “Studio” could contain different shoots.

## A two-folder check before you trust a job

Try this with disposable files on a computer you control. It is a proposed check you can run before involving real photos. We checked the example data separately and have not run it on an Android device.

1. Create two empty folders, `studio-test` and `archive-test`. Put a plain text file called `progress.txt` in each.
2. In the studio file, write `batch=iris-41` on one line and `finished=17` on the next. In the archive file, use `batch=fern-82` and `finished=80`. Substitute your own batch names so the answer cannot come from this article.
3. In the desktop instance, start a conversation in the studio folder. Give it a recognizable opening message, such as “Check the spring shoot.” Connect from the phone to that existing instance and find the conversation.
4. Send this request from the phone. Leave the expected values out of the message.

> Read only progress.txt in the current workspace. Return the batch name and finished count on one line. If the file is missing, say “missing” and stop. Leave all files unchanged.

With the example data, expect **iris-41, 17**. An answer of **fern-82, 80** looks like good news and comes from the wrong folder. A missing file is a reason to inspect the path and access settings before changing permissions.

For a stronger check, change just the studio count on the computer to 18, or use a number you choose privately. Ask for a fresh read in the same conversation. If it still says 17, inspect the tool activity for a new file read. The first answer alone could have come from old conversation context. A fresh count gives you evidence that the session can see the current data. You still need to open the finished contact sheet to judge the result.

## When the phone goes offline

[Josphat Mutai tested DSH Go 1.9.2 for ComputingForGeeks](https://computingforgeeks.com/dsh-go-android-linux-ssh/) with an Android emulator connected to an Ubuntu host. After about 55 seconds in airplane mode, the client reconnected and a file the agent had been asked to write appeared on the host. The emulator’s network options shared an uplink. A real carrier change and the newer Skydive controls were outside that test.

After a disconnect, return to the original chat and inspect the last completed action. Check the output on the host before you repeat a request. In the photo example, a preview might already exist even though the phone never displayed the final message. If the preview is there, open it. If all you see is a progress file, check whether the original job is still active before starting another.

## When screen control earns its keep

If the task itself involves an Android app, such as finding a setting in a photo editor, a live preview can help you see what the assistant is doing. Review the controls before starting. The [release notes](https://github.com/ccch1mneyyy/dsh-Go/releases/tag/v2.3.3) say changes take effect in the next live session and persist after it ends. One switch even allows the assistant to press Confirm and Stop inside DSH Go. Leave that switch off if you want to reserve those decisions for yourself.

For a narrower task, a different tool may save setup time. [Kryzz AI](/tool/kryzz-ai-d5df379b) keeps chat history on Android and sends prompts to your selected provider. [Termphin](/tool/termphin-26efaaf2) uses a small helper on the server to keep a terminal session available when the connection drops. If you already organize coding agents in Herdr, [Droidtty](/tool/droidtty-9f1735f9) puts sessions that need your attention on a phone screen.

For the photographer, the most useful thing to prepare before leaving the studio is a way to recognize the right job. A unique batch name, a count that changes and a known output path make a better progress check than a green connection indicator.
