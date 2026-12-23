---
title: Your desktop at a glance
category: getting-started
keywords: [desktop, wallpaper, taskbar, top bar, dock, windows, first steps, where to start]
settings_page: kcm_landingpage
related: [taskbar.md, activity-pill.md, dock.md, top-bar.md, widgets.md, troubleshooting.md]
---

# Your desktop at a glance

New installs and new user accounts start with the taskbar. If you already use SelvaraOS, updating keeps your chosen layout.

## Use the taskbar

- Select the Selvara button to open the app menu. Search for an app or open the full-screen launcher.
- Select an app icon to open it or return to its window.
- Open [Control Center](control-center.md) for Wi-Fi, sound, brightness and other quick controls.
- Select the [Activity Pill](activity-pill.md) when a timer, a download or music is under way to see its controls.

[The taskbar](taskbar.md) guide covers the rest: volume for each app, widgets, and moving the bar to another side.

## Choose a different layout

Settings offers three layouts: Taskbar, Dock with top bar, and Dock without top bar. The [Dock](dock.md) and [Top Bar](top-bar.md) guides cover those optional layouts.

## Move between windows

1. Click a window to bring it to the front.
2. Press Alt+Tab to jump to the window you used before this one.
3. Press Meta+W to see every window and every desktop at once, then click the one you want. That is Panorama.

## Put your own things on the desktop

1. Drag a file from the Files app onto the desktop to keep a copy there.
2. Right-click an empty part of the desktop to change the wallpaper, add a widget or open a new window.

## Make it yours

1. Open Settings, then Appearance, to choose light or dark and the accent color.
2. Open Settings, then Desktop, then Taskbar, to move the taskbar, hide it or change its size.
3. Open Settings, then Appearance, then Wallpaper, to put your own picture behind the windows.

{{screenshot: desktop-appearance-page}}

Nothing you change here needs a restart: the desktop follows at once.

## If something goes wrong

If the screen stays black, or a window does not answer, see [When something goes wrong](troubleshooting.md).

```steps
# Machine-readable steps for the walkthrough harness, not shown in the app.
# Names stay in English: the harness looks them up in the Italian translations.
wait 3
screenshot desktop-overview
open kcm_{id}_appearance
expect "Light or dark"
screenshot desktop-appearance-page
```
