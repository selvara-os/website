---
title: Networking and connectivity internals
category: developers
keywords: [NetworkManager, NetworkManagement, Wi-Fi, Ethernet, network, KDE, KCM, security]
source: packages/distro-shell/src/qml/NetworkPanel.qml, distro-settings/app/qml/NetworkPage.qml, package build files
---

# Networking and connectivity internals

Selvara's quick network panel and Settings Wi-Fi page use KDE Plasma NetworkManagement QML objects. The source reviewed does not contain a separate Selvara protocol stack for associating with access points. The system network service and KDE integration remain responsible for connection management.

## Shared UI and service boundary

Both QML pages import `org.kde.plasma.networkmanagement`. They use `AvailableDevices`, `EnabledConnections`, `NetworkModel`, `AppletProxyModel` and `Handler`. The shell also links `KF6::NetworkManagerQt` and has a `NetworkStatus` C++ singleton for status integration. The quick panel and full Settings page share the same KDE API family but are separate QML views.

```text
Top bar network icon --> Shell NetworkPanel.qml --\
                                                    +--> Plasma NetworkManagement API
Settings > Network --> NetworkPage.qml -----------/           |
                                                               v
                                                  system connection service
```

The diagram is limited to the relationship declared by the imports and component use. It does not describe daemon internals or how every wireless driver is selected.

## Connection-list behavior in the source

The panel separates wired devices, saved wireless connections (which have a UUID) and other visible networks. The model exposes connection state, security type, device path and specific network path. The QML calls the Handler to activate or deactivate a connection, or to add and activate one. A secured network without a saved UUID opens a password field and then passes the password to the Handler. The Settings page clears the field after join or cancel.

When Wi-Fi is available and enabled, both pages request scans on a timer while the corresponding panel/page is active. The source interval is ten seconds. The quick panel additionally gates repeated scans on its open state. The visible list therefore reflects a changing system model; it is not itself a network database.

## Settings route

Settings supports a dedicated Network page. Its “Advanced network settings” control opens the upstream `kcm_networkmanagement` module through the Settings backend. This provides a path to advanced settings without reimplementing all KDE network controls in Selvara's page.

## Authentication and failure handling

For an unknown secured network, the UI captures a password in a password-mode text field and passes it to the NetworkManagement handler. The inspected QML clears the field after the add-and-activate call or when the user cancels. Error text from the handler is shown in the page. Credential persistence and exact backend policy are owned by the system networking stack; this manual does not infer those details from the UI.

## Troubleshooting

1. Check whether a wireless adapter is present and whether its hardware switch is enabled; Settings presents separate messages for those states.
2. If the scan is empty, check that the page is visible and Wi-Fi is enabled, then compare the system model with the panel's filtering rules.
3. If activation fails, preserve the handler's returned error text and determine whether the failure is device, authentication, saved connection or service related.
4. Use Advanced network settings for the upstream network-management page.
5. If the adapter is missing, consult [No sound or no Wi-Fi](no-sound-no-wifi.html) and the project hardware support evidence; do not claim a Wi-Fi chipset works from package presence alone.

Source paths: `packages/distro-shell/src/qml/NetworkPanel.qml`, `packages/distro-settings/app/qml/NetworkPage.qml`, and both package CMake files. Current device and hardware support are covered separately in [Release status and evidence](release-status-and-evidence.html).
