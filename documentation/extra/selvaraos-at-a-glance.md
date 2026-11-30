---
title: SelvaraOS at a glance
category: overview
keywords: [introduction, SelvaraOS, Debian, desktop, privacy, Canopy]
source: Project README.md and docs/brief.md
---

# SelvaraOS at a glance

SelvaraOS is a desktop operating system built on Debian stable (trixie). Its own desktop experience is built around the taskbar, app launcher, search, Control Center, notifications and system apps. The Dock and top bar are available in alternate layouts. The project brief puts privacy, transparency, ease of use, security, consistency and performance among its goals.

## What this manual covers

The user guides explain documented workflows for the desktop, settings, apps, networking, updates, privacy, migration and troubleshooting. The technical articles explain the source tree, build workflow and the limits of the available evidence. They are an orientation guide; the source code, tests, decision records and current findings ledger remain necessary for a complete engineering understanding.

## Version and status

This edition describes the SelvaraOS Canopy project as represented by the checked-out project sources on 30 November 2026. The project README identifies Canopy Beta 1 as a beta. The execution ledger separately marks the Beta 1 release candidate as **not ready**. Those labels refer to different stages and neither means that every feature is release-ready.

The build identity in `branding.env` is `0.1.0~beta1`, release name `Canopy`, channel `beta`. The repository working copy used for this edition contains uncommitted changes. Treat the identity as the configured project build context, not proof that this exact tree produced a published image.

## The project’s evidence labels

- **Implemented** means relevant code exists. It does not show that the feature was tested.
- **Verified** means there is a specific recorded test or observed result. The test scope matters: source inspection, automated test, VM and physical hardware are different kinds of evidence.
- **Provisional** means the information is based on a plan, incomplete investigation or evidence with a stated limitation.
- **Planned** means it appears in the project plan but is not confirmed as complete.
- **Undocumented** means this manual does not have enough source material to explain the behavior reliably.

The user guides are documentation snapshots, not test reports. Check the linked project sources and current findings ledger before relying on behavior for a release decision.

## What the public release page says

The project README describes an amd64 ISO, UEFI or legacy BIOS startup, APT updates from the Selvara repository, and bug reports through GitHub Issues or Discord. These are project-repository statements. This manual does not independently check whether a release asset, repository endpoint or support channel is reachable today.
