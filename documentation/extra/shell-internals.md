---
title: Selvara Shell internals
category: developers
keywords: [shell, QML, C++, KWin, Wayland, X11, systemd, D-Bus, session]
source: packages/distro-shell/CMakeLists.txt, src/main.cpp, data/selvara-shell.service, src/qml/Shell.qml
---

# Selvara Shell internals

This chapter follows the current source layout. It explains the boundary between the Selvara Shell process, its QML surfaces, KWin and the services it calls. It does not claim that every surface or session path has passed interactive testing.

## Process and session lifetime

The package provides a session entry, a systemd user unit and the `selvara-shell` executable. The unit is conditioned on `DESKTOP_SESSION=selvara` or `selvara-x11`, is part of `graphical-session.target`, and starts after the Plasma session and wallet services listed in its unit file. It restarts after failure with a five-start limit in a one-minute window. The unit uses `Type=exec`; the executable registers `org.kde.plasmashell` on the session bus itself. A source comment explains that systemd must not race another unit for that shared Plasma bus name.

The shell also registers `org.selvara.Shell`, a project-specific session-bus name. The exact set of exported methods is defined in its C++ service classes; this manual does not describe that private bus as a stable external API.

## QML and C++ responsibilities

`src/qml/Shell.qml` is the root composition object. It connects top-bar requests to surfaces such as the network panel, Control Center, notifications, clipboard history and activity popovers. It creates wallpaper, panel and dock objects per display through Qt Quick `Instantiator` objects.

The C++ entry point creates service and model objects, registers many of them as QML singletons in the internal `ShellPrivate` module, registers reusable QML item types such as `GlassArea` and `DesktopModel`, and then loads the QML shell. The build file lists QML files in `qt_add_qml_module`, compiling them into the executable as part of the build. This gives QML access to C++ properties, signals and invokable methods without making `ShellPrivate` a public extension kit.

Examples of the bridge include:

| C++ side | QML side | Role supported by the source |
|---|---|---|
| `ShellSettings` | `Settings` | Shared shell preferences. |
| `NetworkStatus` | `NetworkStatus` | A shell-level network status object. The connection list UI separately uses KDE Plasma NetworkManagement QML objects. |
| `AskClient` | `AskClient` | The provider client used by Search's optional Ask mode. |
| `SpotlightEngine` | `SpotlightEngine` | Search runner management. |
| `ScreenGuard` | `ScreenGuard` | Screen enumeration used by per-screen shell objects. |
| `DesktopFiles`, `DesktopPrefs`, `DesktopActions` | same-named singleton objects | Desktop file model, preferences and action integration. |

These are implementation names from `main.cpp`; QML source and class headers define their specific properties and calls.

## Windows and surfaces

On Wayland, the shell depends on LayerShellQt and the KDE layer-shell QML integration so that panels and desktop surfaces can be placed as shell layers under KWin. KWin remains a separate compositor and window manager. Selvara Shell asks it to draw its own surfaces and handle window focus/stacking; the shell does not replace KWin.

The same package includes an X11 path. When `X11ShellWindows::isActive()` reports that session, the entry point creates the X11 window adapter and shell surfaces use the EWMH window route. Wayland-specific features, such as the blur protocol, have separate handling; consult the `GlassArea` chapter before assuming identical effects.

## Search and desktop integrations

The package builds KRunner plugins for Settings pages and other-system actions. It also integrates KDE Frameworks for global shortcuts, application services, file models, notifications, audio, NetworkManager, KIO and window management. These dependencies are visible in `packages/distro-shell/CMakeLists.txt`. A dependency declaration shows what the target links against; it does not prove that a given workflow works on every system.

## Failure and debugging boundaries

The systemd unit restarts the shell after a process failure, but a restart policy is not a crash fix. When investigating a shell issue, first decide which layer owns the symptom: session startup, a C++ model, QML composition, KWin surface behavior, a KDE service, or hardware. Use the package test tied to that layer and record whether the result came from a unit test, an offscreen QML test, a VM, or physical hardware. The project command list is in [Development, debugging and testing](developer-workflow.md).

## Source basis and limits

Read `packages/distro-shell/src/main.cpp`, `src/qml/Shell.qml`, the session unit and `CMakeLists.txt` together. The shell has many internal models; this chapter focuses on process and integration architecture, not a complete class-by-class API reference. The current source working copy included uncommitted changes when reviewed.
