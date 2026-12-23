---
title: Spotlight search
category: getting-started
keywords: [spotlight, search, find, apps, files, settings, calculator, keyboard]
settings_page: kcm_{id}_spotlight
related: [desktop.md, shortcut-schemes.md]
---

# Spotlight search

Spotlight finds an app, a file, a settings page or a sum without opening anything else. One key combination and you type.

## Find something

1. Press Meta+Space. With the macOS shortcuts turned on it is Cmd+Space; see [Linux or macOS shortcuts](shortcut-schemes.md).
2. Type part of the name of the app, file or settings page you want. The list narrows as you type.
3. Press the up and down arrows to move through the results, then Enter to open the one you chose.
4. Press Escape to close Spotlight without opening anything.

## What it looks in

1. Type a sum such as 24*7 and the answer shows as the first result.
2. Type a measurement such as 12 km in miles to convert it.
3. Type the name of a settings page, such as Bluetooth, to open it.
4. Type the beginning of a note, a reminder or an event to reach it.
5. Type words that are inside a file to find the file by its content, if file search is turned on.

## Keep it private

1. Open Settings, then Apps & search, then Search.
2. Leave "Search inside files" off if you prefer that Spotlight looks only at names; when it is on, an index of your own files is kept on this computer.
3. Leave Ask off unless you want it: Ask sends the words you type to the AI provider whose key you enter, and that provider sees them.
4. Read the note on the page: Selvara itself collects nothing from what you search.

{{screenshot: spotlight-settings}}

## Good to know

1. Spotlight remembers the app you opened last from it, so a repeated search takes fewer letters.
2. Press Tab to move the highlight from the search field to the results.
3. A result named after a settings page opens that page, not the main window of an app.

## If something goes wrong

If Spotlight does not open, or a file you know is missing from the results, see [When something goes wrong](troubleshooting.md).

```steps
# Machine-readable steps for the walkthrough harness, not shown in the app.
# Names stay in English: the harness looks them up in the Italian translations.
# Spotlight opens from the keyboard, and the harness needs that step before
# the window itself can be captured; the settings page is captured here.
open kcm_{id}_spotlight
expect "Search"
screenshot spotlight-settings
```
