---
title: Settings and system search architecture
category: developers
keywords: [Settings, KCM, KRunner, search, plugin, QML, configuration, pages.tsv]
source: packages/distro-settings/app, packages/distro-settings/*, packages/distro-shell/src/settingsrunner.cpp
---

# Settings and system search architecture

Selvara Settings combines a project-owned QML window, KDE System Settings modules, and a KRunner plugin that exposes page names to system search. The window and the modules have separate jobs: the window organizes and loads modules; each module owns the controls and configuration logic for one topic.

## Application shell and page loading

`selvara-settings` starts a Qt `QApplication`, selects the shared Selvara Qt Quick Controls style, creates a QML engine and exposes a `SettingsBackend` singleton to `SettingsApp.Main`. It accepts a page ID as a positional argument, for example:

```bash
selvara-settings kcm_keyboard
```

The application uses `KDBusService::Unique`. A second launch can hand a requested page to the existing window rather than opening a second copy. If the requested page is not part of the main sidebar but matches an installed KDE module, the backend can open that module in its own dialog.

## Discovering modules

The backend has an explicit section and page layout in `settingsbackend.cpp`. It searches installed QML KCM metadata in the `plasma/kcms/systemsettings/` and `plasma/kcms/` namespaces, then checks the widget KCM namespace. A page is skipped when its plugin metadata is missing. The resulting section and page objects include the visible name, icon, symbol, keywords and whether the page is hidden.

This means the navigation is a combination of a project-owned ordering and the modules actually installed in the system. The metadata provides the module details; the layout code controls Selvara's grouping and page IDs.

## How Search opens Settings pages

The Settings build extracts declared page IDs, English names, symbols and hidden state into an installed `pages.tsv` table. The shell's `SettingsRunner` reads that table, skips hidden or uninstalled pages, combines page keywords with plugin metadata, scores a query and returns KRunner results. When a result is selected, it launches Settings with the page ID through `KIO::CommandLauncherJob`. The page ID then reaches the existing Settings process through its single-instance activation.

```text
Settings page declarations --build--> pages.tsv
SettingsRunner + installed KCM metadata --query--> KRunner result
selection --KIO launch with page ID--> selvara-settings
                                      `--> main window or module dialog
```

The table generated during the package build and the run-time metadata lookup are separate checks. If a page is missing, inspect both its entry in `layout()` and whether its KCM is installed and discoverable.

## Adding or changing a Settings page

1. Identify whether the control belongs in a dedicated KCM directory or in the main Settings application.
2. Review the matching package subdirectory, `debian/control`, and the page's dependencies.
3. Keep the page ID, plugin metadata, layout declaration, icon mapping and translated title consistent.
4. If the page should appear in system search, confirm the generated `pages.tsv` entry and `SettingsRunner` filtering.
5. Add or update a focused package test; run the Settings package tests and a UI check in the dev VM when the change affects the page layout or navigation.

The source build includes checks for parsing and generation in the project; the precise tests present for a page vary. Consult the current package tree rather than assuming this list is exhaustive.

## Internal API boundary

`SettingsBackend` exposes QML properties for sections and the start page plus methods such as `requestPage`, `module`, `openWidgetPage`, `apply`, `reset` and `restoreDefaults`. These are internal application methods. The repository does not define a versioned external Selvara Settings plugin SDK in the files reviewed for this chapter.

## Troubleshooting

- **A Settings page does not appear:** compare its page ID and visibility in `layout()` with the installed plugin metadata namespaces.
- **A page appears in Settings but not Search:** inspect the generated table, the runner’s hidden and installed-plugin filters, and the runner's keywords.
- **A command opens the wrong destination:** check the positional page ID and the special page-ID alias handling in `SettingsBackend::requestPage`.
- **Activation returns behind another window:** trace the launcher token and the KWindowSystem activation path in `main.cpp`; do not replace it casually with a direct activation request on Wayland.

Related: [Selvara Shell internals](shell-internals.html), [Spotlight search](spotlight.html), and [Settings pages in the source map](component-catalog.html).
