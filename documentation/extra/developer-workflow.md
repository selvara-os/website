---
title: Development, debugging and testing
category: developers
keywords: [developer, contributor, make, build, debug, test, smoke, VM, package]
source: project README.md, Makefile, AGENTS.md, package CMake files
---

# Development, debugging and testing

This is the contributor entry point for the source checkout. It collects commands that the project documents and explains what kind of evidence each can produce. It does not claim that those commands were run during this website documentation work.

## Before changing code

1. Read the root `AGENTS.md`, `docs/decisions.md`, the product brief and the component specification.
2. Review `git status` and preserve existing uncommitted edits. This matters because the current Canopy checkout is a working tree with outstanding changes.
3. Find the owning source package and its `debian/control`, CMake targets, tests and installed files.
4. Keep changes scoped to the package and identify related consumers (for example QML importers or a KRunner plugin).
5. Separate source presence, a passing test, VM behavior and physical-hardware results in your report.

The project's engineering guidance says to use disposable VMs for installer, storage, migration, driver and rollback testing, and to keep evidence artifacts identifiable.

## Build and VM commands

The project README documents this basic flow:

```bash
make container        # build the Debian trixie build container
make packages         # build every package into out/packages/
make repo             # build packages and the signed local APT repository
make vm-create        # create and provision the development VM
make vm-start
make vm-status
make vm-ssh
make vm-install PKG=distro-shell
make vm-screenshot
```

`make help` is the source of truth for the current target list. `make vm-destroy` deletes the VM disk; confirm the target is disposable before using it. The ISO path has separate host/container requirements, so read `build/scripts/build-iso.sh` and `make help` before attempting it.

## Focused checks

The Makefile currently documents these checks:

```bash
make test-shell
make test-actions
make lint-strings
make lint-consistency
make lint-accessibility
make lint-contrast
make lint-features
make smoke
make privacy
make perf
make test-boot ARCH=amd64
make test-install
```

The checks cover different questions:

- **Package CMake tests** test the components compiled into that package. Look at the exact `add_test` and `ecm_add_test` lines to see the cases.
- **Lint targets** inspect source or screenshots for named rules such as accessible control names, design consistency or contrast.
- **Smoke tests** exercise selected apps and shell behavior in the project development VM.
- **Privacy tests** report outbound network activity in a controlled environment.
- **Performance checks** measure only the budgets described by the test and the referenced decision.
- **Boot and install tests** cover the named emulated paths; they do not prove all real hardware works.

Use the narrowest relevant test first, then the required broader checks for the change. A successful package test is not a release gate unless the release policy says it is.

## Debug by layer

Start from the user-visible failure and trace one layer at a time:

1. **Build/package:** inspect the package recipe and generated log under `out/`.
2. **Session startup:** inspect the matching session entry, systemd user unit and its conditions.
3. **C++/QML boundary:** find the registered QML type or singleton in `main.cpp`, then follow its QML consumer and properties/signals.
4. **System integration:** identify whether the component calls KWin, NetworkManager, KRunner, KIO, PackageKit, Flatpak, KWallet or another service.
5. **Evidence environment:** note whether the result came from offscreen rendering, QEMU, or physical hardware.

The checked-in documentation does not define one universal log-capture command or a stable public diagnostics API. Use the project test script or the relevant platform tool, and record the exact command and environment instead of implying a standard Selvara logging interface exists.

## Extending the project

There is no general external plugin SDK documented in the inspected source. Extension points currently visible in the tree are specific to their component: KDE KCM metadata for Settings pages, KRunner plugins, `.action` files for the shell Actions menu, MIME/desktop entries and Qt QML modules. Each has its own lifecycle, dependencies and tests. Do not treat internal `ShellPrivate` registrations as a compatibility promise.

For a Settings page, see [Settings and system search architecture](settings-and-search-architecture.html). For visual components, see [Selvara Glass and window management](glass-and-window-management.html). For system behavior and implementation evidence, see [Component catalog and relationships](component-catalog.html) and [Release status and evidence](release-status-and-evidence.html).
