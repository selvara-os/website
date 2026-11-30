---
title: Store, Rings and Migration internals
category: developers
keywords: [Store, PackageKit, Flatpak, AppStream, AppImage, Ring, migration, import, Polkit]
source: packages/distro-store/CMakeLists.txt, packages/distro-rings/CMakeLists.txt, packages/distro-migration/CMakeLists.txt
---

# Store, Rings and Migration internals

This chapter documents the division of code visible in three package build files. It does not infer a storage format, snapshot driver, migration write plan or package transaction policy where those details are not established by the sources summarized here.

## Selvara Store

The Store package builds a shared static library named `storecore`. Its source list includes app records, app lists, AppStream loading, the catalog, Flatpak and PackageKit backends. Its build dependencies include Qt networking and concurrency, KDE service/configuration components, AppStream, PackageKit-Qt and libflatpak. Those dependencies show that the catalog and installation adapters are kept below a QML UI; they do not prove which catalog data is currently reachable.

The QML `storeui` module provides the Store pages. A separate `installercore` uses `storecore` plus archive and AppImage inspection libraries. The CMake comment lists file inputs handled by the file installer: `.deb`, AppImage, `.flatpakref`, `.flatpak` and archives. `libappimage` is used to inspect an AppImage without running it. Separate executables are built for the Store and the “install file” dialog.

```text
Store QML --> storecore --> AppStream catalog
                       |--> PackageKit backend
                       `--> Flatpak backend

selected local file --> installercore --> file metadata / install path
```

Use the [Store guide](store.html) for the documented user path. Consult `packages/distro-store/src/installer/` and its focused tests for file validation details; this chapter intentionally does not promise that arbitrary files are safe to install.

## Rings

The Rings package has a `ringscore` library linked to Qt Core and D-Bus. CMake says this core is shared by the app and the Settings page, and the package builds both the Rings application and its own KCM. The application source list includes `ringfiles.cpp` and a notice watcher. This establishes that the feature has separate UI, shared core and notification-related source files. It does not identify a complete underlying snapshot implementation or retention policy; use the [Rings guide](rings.html) and inspect the matching backend before making those claims.

## Migration Assistant

The migration package separates `migrationcore` from the Qt Quick application. The core contains file utilities, selection models, folder import, inspection, bookmark import, Wi-Fi import and browser import. The UI target links to that core and includes disk scanning. A separate `migration-helper` executable is installed under `libexec`; a Polkit action is installed alongside it. The CMake comment on the helper says it reads saved Wi-Fi connections of another system as administrator.

That privilege boundary deserves careful review: the normal application, helper request, Polkit authorization, selected source data and copy destination are separate pieces. Read the helper and filesystem utilities before explaining how a transfer is authorized or what it preserves. Never use a user's real disk as a migration test source; the project guidance calls for disposable virtual-machine disks.

The `migrationcore` library links Qt SQL, so structured migration state can use SQL facilities. The CMake file alone does not establish a specific schema, data-retention duration or transaction guarantee. See [Migration Assistant](migrating.html) for documented user steps and the current source tests for implementation evidence.

## Package test entry points

The Store package registers checks named `glrefscheck` and `archivekindcheck`, and builds a `storecheck` test harness. Migration builds `coretest`; Rings has its own app and KCM but the CMake excerpt reviewed here does not list a top-level test. A test target's name is a starting point: inspect its assertions and run result before claiming a behavior is covered.
