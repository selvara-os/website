---
title: Component catalog and relationships
category: developers
keywords: [component, package, application, package catalog, architecture, relationships]
source: packages/*/debian/control, CMakeLists.txt, project README.md
---

# Component catalog and relationships

The rows below are source-package descriptions from the checked-out tree, grouped by the role their package metadata gives them. They help locate code; a package description is not a feature-completion claim. The checkout included uncommitted source changes, so verify a component against the tree and its tests before using this as an implementation audit.

## Source package inventory

| Source package | Package description in the project | Main relationship visible from the source layout |
|---|---|---|
| `distro-appchooser` | Application chooser for the desktop portal | Portal integration and desktop app selection. |
| `distro-artwork` | Logo, wallpapers, cursors and themes | Branding assets shared by desktop, Settings and installer. |
| `distro-base` | Base system identity and defaults | Distribution defaults, session setup, hardware and system integration. |
| `distro-crashreport` | Crash reports | Crash reporting and diagnostics; user controls are documented under Privacy. |
| `distro-decoration` | Window decoration | Window buttons and decoration around KWin-managed application windows. |
| `distro-design` | Design tokens | Shared QML components, controls, motion, glass and visual resources. |
| `distro-features` | Feature list and videos | Structured feature metadata consumed by the Welcome experience. |
| `distro-fonts` | Geist and Geist Mono typefaces | Fonts used by the product design. |
| `distro-groves` | Groves for apps of Groves not in use sleep | The package summary is not enough to explain its behavior; consult the package source and current feature documentation. |
| `distro-icons` | WhiteSur icon theme | Icon assets and theme packaging. The theme’s upstream origin and licence are recorded separately. |
| `distro-installer` | Installer settings | Distribution-specific installer configuration and integration. |
| `distro-migration` | Bring things from another system | Migration UI, core import logic and a separately installed helper. |
| `distro-panorama` | Panorama window and desktop overview | Window overview as a separate application/package. |
| `distro-preview` | Image and PDF viewer and editor | Preview application for image and PDF content. |
| `distro-quicklook` | Quick look at a file from Files | File-preview integration associated with Selvara Files. |
| `distro-rings` | Go back to how the system was before a change | Ring application plus a core library shared with its Settings module. |
| `distro-rounded-corners` | Rounded window corners | Window-shape integration separate from glass surfaces. |
| `distro-settings` | System Settings modules | Main Settings UI, KDE modules and page-specific controls. |
| `distro-shell` | Desktop shell and session | Shell process, QML desktop, models, KRunner plugins and Assistant client. |
| `distro-store` | App store for Flathub, Debian and its own apps | Shared store core with PackageKit, Flatpak and AppStream integrations; also includes file installation UI. |
| `distro-texteditor` | Plain text and code editor | Text editor application with KTextEditor integration. |
| `distro-tiling` | Tiled windows | Window tiling component and configuration. |
| `distro-twins` | Windows programs that have a version made for SelvaraOS | Windows-app compatibility and install/redirect entry points. |
| `distro-welcome` | Welcome app | First-run and feature-introduction UI. |
| `distro-window-motion` | Window motion | Window animation component separate from shell panel motion. |

## Important component relationships

- **Shell and design:** the shell imports shared design components and registers shell-owned C++ models for its QML. KWin remains the compositor/window manager.
- **Glass and KWin:** Glass regions are sent through compositor interfaces; they are not a window manager feature implemented wholly inside QML.
- **Settings and Search:** Settings pages declare IDs and install KCM metadata; a KRunner plugin indexes and launches pages through the Settings application.
- **Networking:** shell and Settings QML both use KDE Plasma NetworkManagement models and handlers.
- **Assistant:** Search and the standalone chat application share `selvara-assistant-core`; Settings controls provider configuration and key storage.
- **Store and package services:** `storecore` links AppStream, PackageKit and Flatpak; an installer core handles file inputs. Its build also links libappimage to inspect AppImages without running them.
- **Rings and Settings:** `ringscore` is a shared library used by the Rings app and a Settings module.
- **Migration:** `migrationcore` contains file utilities, selection, folder import, inspection, bookmark, Wi-Fi and browser import code; a helper is installed separately under `libexec` with a Polkit action.
- **Feature metadata and Welcome:** `distro-features` supplies a manifest, while Welcome consumes feature material. This is a source relationship; review its packaging and tests before assuming every feature is shown.

## Where a complete dependency graph is missing

CMake link targets and Debian package dependencies show compile-time and package relationships. They do not form a complete runtime data-flow or privilege-boundary specification. The repository would need explicit, maintained architecture diagrams and service contracts for that level of certainty. Where those are absent, this manual names the source files and marks the relationship as source-level rather than verified runtime behavior.
