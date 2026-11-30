---
title: What's new in Nightly 3
category: whats-new
keywords: [nightly 3, release, new, changes, release notes, canopy beta 1]
settings_page: kcm_{id}_about
related: [updates.md, rings.md, window-tiling.md]
---

# What's new in Nightly 3

Nightly 3 is the test release of SelvaraOS Canopy Beta 1. It is meant for trying things and telling us what breaks, not yet for a computer you depend on.

## Updates you can read

1. Software Update now shows three kinds of update instead of a number: Selvara Update, Selvara Quick Fix and Security Update.
2. Each one has a name, short notes and its own button, so you know what you are installing and why.
3. Nothing is ever shown as a count of parts, and app updates moved to the Store, where the badge lives.
4. Driver updates arrive the same way, tested first, with a one-click way back.

## Windows that fit the screen

1. Drag a window to an edge or a corner to snap it to a half or a quarter; the menu on the zoom button gives halves, quarters and thirds with a preview.
2. Automatic tiling can be turned on in Settings or in the Control Center, and off again when you want windows to float.
3. Every window action has a keyboard shortcut that follows your scheme.

## The desktop

1. The Activity Island can now stay in sight while a window is full screen, and shows which app is playing when several do.
2. Widgets: World Clock, Calendar, System Monitor, Batteries, Timer and Stopwatch, Disk Space, Photos and Calculator are new, and every widget can be added more than once.
3. Settings has a new Storage page: what fills each disk, what you can clear, and what you can do with a drive you plug in.
4. The Store has a new home with one large feature and a few rows to browse, and its app pages show pictures, size, what's new and permissions.

{{screenshot: whats-new-about}}

## Fixes worth knowing

1. Migration Assistant now copies the files you tick, and the summary matches what you chose.
2. Quick Look is installed with the system, so previewing a file with the space bar always works.
3. The Settings sidebar and the window buttons follow our design in every app, in light and in dark.
4. This guide is new: it is on the computer, it works without internet, and it opens the exact page it describes.

## About this release

1. Nightly 3 is a test build: expect small problems, and say so when you find one.
2. It is in English and Italian only for now.
3. To read the exact version, open Settings, then About.
4. To send a report, open Settings, then About, and press Create Hardware Report; nothing is sent by itself.

## If something goes wrong

If the update to this release stops, or the computer does not start afterwards, see [When something goes wrong](troubleshooting.md).

```steps
# Machine-readable steps for the walkthrough harness, not shown in the app.
# Names stay in English: the harness looks them up in the Italian translations.
open kcm_{id}_about
wait 5
screenshot whats-new-about
```
