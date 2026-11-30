---
title: Selvara Glass and window management
category: developers
keywords: [Glass, blur, contrast, shader, tokens, KWin, Wayland, X11, reduced transparency]
source: packages/distro-design, packages/distro-shell/src/glassarea.*, docs/decisions.md
---

# Selvara Glass and window management

Selvara Glass is split across the shared design package, the shell's `GlassArea` item and KWin's compositor interfaces. A translucent fill alone does not blur the desktop behind a panel; the shell has to send a blur region to the compositor.

## The visual stack

1. `distro-design` provides a QML module named `org.selvara.design`, shared design objects, controls, C++ helpers and the packaged shader resources.
2. `Tokens.qml` centralizes colors, surface values and scaling decisions; `Motion.qml` and C++ spring helpers provide shared animation timing behavior.
3. Shell components select the glass fill and overlay a `GlassArea` on the portion of a shell surface that needs compositor blur.
4. `GlassArea` combines the participating rounded regions in window coordinates, clips the result to the surface, and communicates the region to KWin.
5. KWin composes the window and applies the compositor-side blur and contrast behind that region.

This diagram summarizes the implementation boundary visible in CMake and source comments:

```text
Shell QML surface -- shared tokens, controls and motion (distro-design)
       `-- GlassArea item (distro-shell)
             `-- blur + contrast region --> KWin compositor --> display frame
```

## Wayland path

The shell build compiles KDE's blur and contrast Wayland protocol definitions. `GlassArea` binds the compositor managers, creates a Wayland region from the QRegion rectangles, and submits blur and contrast objects for a surface. The source comments explain why the update is synchronized with the scene: KWin should receive the region with the frame it belongs to. Empty or inactive regions are unset, and disappearing surfaces stop asking for blur as they fade away.

The code sets contrast and intensity to neutral values and saturation to `1.6` for the contrast request. This is a source-level value, not a measured guarantee about how every GPU or KWin version will render the result.

## X11 path

For X11, `GlassArea` uses KDE's `KWindowEffects` to enable blur-behind and background contrast over a window region. X11 window hints and input shapes live in a separate adapter. This is a distinct implementation path; Wayland protocol details must not be presented as the X11 mechanism.

## Rendering resources and reduced effects

The design CMake file embeds `assets/grain.png` and compiles `shaders/glass.frag` as shader resources. The QML design module also contains `Glass.qml`, shared shadows, popovers and focus blur. Reduced-transparency and animation choices are represented in design APIs and can deactivate glass requests. See [Appearance and visual settings](appearance.html).

The separate `distro-decoration` package owns the window decoration. `distro-window-motion` and `distro-rounded-corners` are also separate packages. They are related visual components; they are not all implemented by the `GlassArea` class.

## Developer checks

The design CMake project registers `glass-noise-addressing` and `glass-render-output` tests when `BUILD_TESTING` is enabled. The render test may return skip code 77 if the needed rendering support is unavailable. These tests are targeted checks; their presence does not establish smooth animation or correct materials on every real GPU. The release brief calls for frame pacing and hardware checks, which are separate evidence.

## Troubleshooting map

- **A panel is translucent but not blurred:** inspect whether that QML region has an active `GlassArea`, whether the session exposes the expected compositor protocol, and whether reduced-transparency settings disabled the request.
- **A blur region flickers or covers too much:** inspect region coordinates, rounded corners, surface clipping and synchronization in `glassarea.cpp`; do not change the shader first if the reported region is wrong.
- **Wayland and X11 differ:** trace the protocol-based path and the `KWindowEffects` path separately.
- **The visual looks wrong only in a VM:** record the VM renderer and compare with the project’s specified physical-hardware visual checks. A VM screenshot is not hardware evidence.

The suggestions are investigation order, not claims that a known defect has one of these causes.
