# JARVIS AI Connector System

JARVIS uses a provider registry so providers can be added without rewriting the chat UI.

## What it supports

- Add/remove providers at runtime through `AIProviderRegistry`.
- Enable/disable providers and select a default.
- Use a protocol-specific adapter for each provider family.
- Route requests through a private HTTPS AI gateway.

## Security rule

Never put OpenAI, Anthropic, Google, or other provider API keys in the Android app, Expo public environment variables, source code, or AsyncStorage. Mobile apps can be inspected. Store provider keys only on a backend you control. The app should receive only a short-lived user/session token.

## Gateway contract

The app posts to:

`POST /v1/jarvis/chat`

Request JSON:

```json
{
  "providerId": "provider-config-id",
  "model": "model-name",
  "messages": [{ "role": "user", "content": "Namaste JARVIS" }],
  "temperature": 0.4
}
```

The backend must authenticate the user, check that the selected provider is enabled for that user, look up the provider secret on the server, call the provider API, enforce rate limits, and return:

```json
{ "text": "Namaste! Main JARVIS hoon.", "model": "model-name" }
```

## Adding another AI family

Implement `AIProviderAdapter` for its protocol, register the adapter, then add a provider config. For a custom provider, use an adapter that translates JARVIS messages to that provider's documented API. Not every AI exposes a public API, and some providers require separate approval or billing.

## Current status

This is the connector foundation. A production backend, provider-management screen, persistent user settings, and real Android-device tests are still required before users can connect and chat with arbitrary providers end-to-end.
