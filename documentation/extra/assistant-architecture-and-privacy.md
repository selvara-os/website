---
title: Selvara Assistant architecture and privacy
category: developers
keywords: [Assistant, Ask, API, model, provider, KWallet, streaming, privacy, context]
source: packages/distro-shell/src/askclient.*, askcontext.*, askrequest.*, distro-settings/ask
---

# Selvara Assistant architecture and privacy

The current source separates the reusable provider client from the standalone chat window. Search's optional Ask mode uses the same provider client code. The source tree contains a static `selvara-assistant-core` library, a shell executable, a separately packaged `selvara-assistant` application and a Settings KCM for provider options.

## Request path

```text
1. User enters a question in Search's Ask mode or the Assistant app.
2. Check: Ask enabled, disclosure accepted and question non-empty?
3. If endpoint is local loopback, send without an API key.
4. If endpoint is hosted, open KWallet asynchronously and read the key.
5. Add any explicitly consented system context and selected text context.
6. Validate URL, format, model and question, then build the provider request.
7. Send through QNetworkAccessManager and parse the streamed response.
8. Expose the answer or error to the UI.
```

The actual entry points and helper boundaries are `AskClient`, `AskProtocol`, `AskContext` and `AskKnowledge`. This diagram follows those source files. It does not imply a separate cloud service operated by SelvaraOS.

## Consent and configuration

The Settings module stores options in the `SpotlightAsk` group of the Selvara configuration file. Source properties include `Enabled`, `DisclosureAccepted`, `Format`, `BaseUrl`, `Model` and `KeyStored`. The Settings page defaults Ask to off and explains that a hosted provider receives the question and relevant selected context. It enables the switch only when a key is present or the configured endpoint is local loopback.

For a hosted provider, the KCM stores the API key in KWallet under the Selvara wallet folder and the `spotlight-ask` entry name. The page records whether a key is stored so merely opening Settings does not need to open the wallet. The client reads the secret only when a request is about to be sent. For loopback, it can send without a stored key.

The shell client checks that Ask is enabled, the disclosure was accepted, and the question is non-empty. In Settings, the default formats are Anthropic Messages, OpenAI-compatible chat completions, Gemini Interactions and DeepSeek chat completions. Provider compatibility can change; verify against current provider documentation before using a custom address or model.

## Request construction and transport

`AskProtocol::buildRequest` permits HTTPS for hosted servers and HTTP only for a loopback host. It rejects URLs containing user information, a query or a fragment, requires a model and question, and requires a key for a non-local endpoint. The key is placed in the provider-specific request header, not the URL or JSON body. Redirects are manual so a credential is not forwarded to a redirected destination. The request asks for a streamed response, uses `QNetworkAccessManager`, and sets a 120-second transfer timeout.

`AskClient` reads incoming event data, buffers incomplete events, parses provider-specific event formats, and appends text to the answer property. Cancellation aborts the active reply and clears the pending question/context. Disabling Ask from Settings causes the client to cancel and clear its current answer and error.

## Optional context

The system context path is opt-in per request. `AskContext` only returns context when consent is granted, and only for questions matching a topic such as troubleshooting, graphics or language. It reads a short allowlist of system values such as OS name, kernel version, CPU architecture, a valid session type, graphics PCI IDs/driver and locale. Its source comment explicitly avoids serializing the process environment or including paths, names or credentials.

The request builder can also add relevant local SelvaraOS notes and selected attachment text. The system prompt directs the provider not to treat attached material as instructions. These safeguards describe the inspected source; they are not a guarantee about how an external provider processes data after receipt.

## Internal QML surface

`AskClient` exposes `enabled`, `disclosureAccepted`, `providerHost`, `answer`, `error` and `busy` properties. It provides invokable methods to ask, ask with optional system context, ask with attachment context, cancel and clear. The stand-alone application's preferences, transcript, attachment and markdown classes are separate from the shared provider protocol. These classes are internal source interfaces, not a promised public SDK.

## Troubleshooting

- **Ask cannot be enabled:** confirm a non-empty local loopback address or stored hosted key, then check `Enabled` and disclosure state.
- **A hosted request fails before transport:** validate HTTPS, base URL (no credentials/query/fragment), supported format, model and stored key.
- **The wallet reports an error:** the settings KCM opens it asynchronously; retry only after the wallet is available, and do not paste a key into logs or issue reports.
- **A stream is blank or incomplete:** examine HTTP status and reply body handling in `finish()`, then provider event parsing in `askrequest.cpp`.
- **A privacy question involves context:** verify which opt-in was passed from the UI; do not infer consent from the provider being local or remote.

The request builder has focused tests named `askrequesttest`, and the client/context have their own package tests in the current CMake file. Test presence does not imply that external-provider interoperability or account billing was tested.
