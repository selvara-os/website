---
title: Architecture and source map
category: developers
keywords: [architecture, source code, packages, shell, Debian, Qt, QML, KWin, Wayland]
source: Project README.md, docs/brief.md, package tree
---

# Architecture and source map

SelvaraOS is a Debian-based distribution with a custom desktop shell and a collection of packages. The checked-in README names Debian stable (trixie), KWin on Wayland, Qt/QML for the project’s own apps, and a one-source-package-per-directory layout. The package tree shows the code organization; it does not by itself prove runtime integration or release readiness.

## A supported high-level view

![Source-based relationships among the shell, Settings search, network controls, Glass and Assistant. These are implementation boundaries, not release-verification claims.](assets/architecture-dataflows.svg)

```text
SelvaraOS system
|-- Debian base and system services
|-- KWin window management and the Wayland session
|-- Selvara Shell and shared Selvara design components
|-- Settings, Welcome, installer and other Selvara packages
|-- Forked/upstream applications and portal integrations
`-- Build scripts, package definitions, tests and documentation
```

This is a conceptual map based on the repository README and directory structure. It is not a process diagram, dependency graph or claim that each component has passed integration testing.

## Where to look in the source tree

| Area | Source location | What the location supports |
|---|---|---|
| Distribution identity | `branding.env` | Shared distribution name, identifier, version and colors are described in the README. |
| Build and live image | `build/` | Container, scripts and live-build configuration. |
| Selvara packages | `packages/` | One Debian source package per project directory, according to the README. |
| Automated checks | `tests/` | Smoke, privacy, performance and virtual machine checks are present in the project layout. |
| User and feature guides | `docs/guide/` and `docs/features/` | User guides and feature specifications. |
| Decisions and release work | `docs/decisions.md`, `docs/release-checklist.md`, `local/canopy-beta1-rc/ledger.md` | Recorded decisions and current work/evidence state. |
| Third-party notices | `THIRD-PARTY-NOTICES.md` and package copyright files | Attribution and licensing information. |

## How to read component status

A package directory proves only that source is organized there. To assess a component, read its build files, implementation, tests, integration points, documentation and ledger findings. The project distinguishes code that exists from behavior that is verified and from readiness for a release. This manual does not replace that review.

## Diagrams and limits

The diagram above shows only repository-supported layers. The available documentation does not provide a complete runtime call graph, service dependency map, security boundary diagram or formal architecture specification, so this edition does not invent one.
