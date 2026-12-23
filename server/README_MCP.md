# Swiggy 2gather — Swiggy MCP Integration Guide

> **Source of truth:** Actual repository code under `server/src/integrations/swiggy/`, `server/src/routes/`, and `src/services/`.
> **Verification status:** All `mock` / `local-adapter` paths are verified locally. **Live Swiggy MCP connectivity is unverified** in this environment because `@modelcontextprotocol/sdk` requires network install and live calls require an approved Swiggy Builders Club OAuth `client_id` + registered `redirect_uri`.

## Table of Contents

- [Overview](#overview)
- [Architecture](#architecture)
- [Implemented MCP Tools](#implemented-mcp-tools)
- [Provider Modes](#provider-modes)
- [Environment Configuration](#environment-configuration)
- [Installation and Startup](#installation-and-startup)
- [OAuth Connection Flow](#oauth-connection-flow)
- [API Reference](#api-reference)
- [Explore Integration](#explore-integration)
- [Plan Momentum Engine](#plan-momentum-engine)
- [2gather Plan Assistant](#2gather-plan-assistant)
- [Booking and Cross-Sell](#booking-and-cross-sell)
- [MCP Connection Pill](#mcp-connection-pill)
- [MCP Trace Drawer](#mcp-trace-drawer)
- [Developer Quickstart](#developer-quickstart)
- [Error Handling](#error-handling)
- [Security and Privacy](#security-and-privacy)
- [Hackathon Demo Flow](#hackathon-demo-flow)
- [Troubleshooting](#troubleshooting)
- [Official References](#official-references)
- [Current Limitations and Future Improvements](#current-limitations-and-future-improvements)

---

## Overview

**Swiggy 2gather** is a social discovery and group planning platform where friends discover restaurants and events, create shared plans, vote, RSVP, chat, and coordinate bookings together.

**Model Context Protocol (MCP)** is an open protocol for connecting applications to remote tool servers over Streamable HTTP. Swiggy exposes official MCP servers for **Dineout** (`https://mcp.swiggy.com/dineout`) and **Scenes** (`https://mcp.swiggy.com/scenes`). These two are prioritized because they map directly to 2gather's core social outings: dining together (**Dineout**) and attending live music, comedy, or cultural events (**Scenes**).

All MCP connections, OAuth tokens, and tool calls live strictly on the **Express backend** (`server/src/integrations/swiggy/`). The React frontend only calls `/api/v1/*`.

---

## Architecture

```mermaid
flowchart LR
  React["React + Vite Frontend"] -->|REST /api/v1| Express["Express Backend (server/src/index.js)"]
  React -->|WS /ws| WS["WebSocket Hub (ws/realtime.js)"]
  Express --> Social["Existing Routes (auth, users, discovery, plans, payments, bookings, analytics)"]
  Express --> IntRoute["routes/integrations.js (/api/v1/integrations/swiggy/*)"]
  Social --> Store["In-Memory Store (data/store.js + fixtures.json)"]
  IntRoute --> OAuth["OAuth 2.1 + PKCE (oauth.js)"]
  IntRoute --> Services["dineoutService.js / scenesService.js / planAssistantService.js"]
  Services --> Client["SwiggyMcpClientManager (client.js + toolRegistry.js + resultParser.js)"]
  Services --> Trace["Sanitized Ring Buffer (traceStore.js)"]
  Client -->|Mock Mode| Store
  Client -->|Streamable HTTP| Dineout["Swiggy Dineout MCP"]
  Client -->|Streamable HTTP| Scenes["Swiggy Scenes MCP"]
```

### Request Lifecycle
1. React calls `/api/v1/integrations/swiggy/*` with `Authorization: Bearer <demo-session-token>` via [`src/services/swiggyIntegrationService.ts`](../src/services/swiggyIntegrationService.ts).
2. [`server/src/routes/integrations.js`](./src/routes/integrations.js) enforces `requireAuth` (except `/callback`, which validates single-use OAuth `state`).
3. Service modules (`dineoutService.js`, `scenesService.js`, `planAssistantService.js`) check `config.isMock`:
   - In `mock` mode, they read seeded fixtures from [`server/src/data/store.js`](./src/data/store.js) and record `origin: "local-adapter"` traces.
   - In non-mock modes, they call `SwiggyMcpClientManager.callTool()`, which uses the user's session-bound token, validates arguments against discovered `tools/list` schemas, parses results via `resultParser.js`, and records `origin: "mcp-live"` traces.
4. Normalized JSON is returned inside the standard `{ data, requestId, timestamp }` envelope.

---

## Implemented MCP Tools

> **Allow-list enforcement:** Only tools listed in `ALLOWED_TOOLS` inside [`server/src/integrations/swiggy/toolRegistry.js`](./src/integrations/swiggy/toolRegistry.js) can be invoked. Arbitrary tool execution is rejected with `SWIGGY_DISALLOWED_TOOL` (`403`).

### Dineout (`https://mcp.swiggy.com/dineout`)

| Tool Name | Purpose | Service Method | API / Workflow | Status |
|---|---|---|---|---|
| `search_restaurants_dineout` | Discover restaurants | `dineoutService.searchRestaurants` | Plan Assistant / future Explore live mode | Implemented (mock verified) |
| `get_restaurant_details` | Fetch restaurant metadata | `dineoutService.getRestaurantDetails` | Service layer | Implemented (mock verified) |
| `get_available_slots` | Check live table slots | `dineoutService.getAvailableSlots` | `GET /api/v1/integrations/swiggy/dineout/restaurants/:id/slots` | Implemented (mock verified) |
| `book_table` | Free table reservation | `dineoutService.createReservation` | Service layer (`userConfirmation: true` required) | Implemented (guard verified) |
| `create_cart` | Paid pre-book cart | `dineoutService.createBookingCart` | Service layer | Implemented (service only) |
| `get_payment_options` | Fetch payment options | `dineoutService.getPaymentOptions` | Service layer | Implemented (service only) |
| `check_payment_status` | Poll payment state | `dineoutService.checkPaymentStatus` | Service layer | Implemented (service only) |
| `confirm_order` | Confirm paid booking | `dineoutService.confirmOrder` | Service layer (`userConfirmation: true` required) | Implemented (guard verified) |
| `get_booking_status` | Reconcile booking status | `dineoutService.getBookingStatus` | Service layer | Implemented (service only) |

### Scenes (`https://mcp.swiggy.com/scenes`)

| Tool Name | Purpose | Service Method | API / Workflow | Status |
|---|---|---|---|---|
| `discover_events` | Geo-localized event discovery | `scenesService.discoverEvents` | Plan Assistant / future Explore live mode | Implemented (mock verified) |
| `search_events` | Artist/show search | `scenesService.searchEvents` | Service layer | Implemented (service only) |
| `get_event_details` | Event metadata | `scenesService.getEventDetails` | Service layer | Implemented (service only) |
| `get_event_venue_info` | Venue address/metadata | `scenesService.getEventVenueInfo` | Service layer | Implemented (service only) |
| `get_events_collection` | Category/genre collection | `scenesService.getEventsCollection` | Service layer | Implemented (service only) |
| `list_event_shows` | Show schedule listing | `scenesService.getEventShows` | `GET /api/v1/integrations/swiggy/scenes/events/:id/shows` | Implemented (mock verified) |
| `create_event_cart` | Initialize ticket cart | `scenesService.createEventCart` | Service layer | Implemented (service only) |
| `get_event_cart` | Read ticket cart | `scenesService.getEventCart` | Service layer | Implemented (service only) |
| `place_event_order` | Submit ticket order | `scenesService.placeEventOrder` | Service layer (`userConfirmation: true` required) | Implemented (guard verified) |
| `get_payment_options` | Fetch payment options | `scenesService.getPaymentOptions` | Service layer | Implemented (service only) |
| `check_payment_status` | Poll payment state | `scenesService.checkPaymentStatus` | Service layer | Implemented (service only) |
| `confirm_order` | Confirm paid order | `scenesService.confirmOrder` | Service layer (`userConfirmation: true` required) | Implemented (guard verified) |
| `get_event_booking_status` | Reconcile booking status | `scenesService.getEventBookingStatus` | Service layer | Implemented (service only) |

---

## Provider Modes

Defined in [`server/src/integrations/swiggy/config.js`](./src/integrations/swiggy/config.js) via `SWIGGY_MCP_MODE`:

| Mode | Behavior |
|---|---|
| `mock` *(default)* | Uses local `fixtures.json` via `local-adapter`. Zero external credentials required. |
| `local-stub` | Connects via Streamable HTTP to locally running stub URLs (`SWIGGY_DINEOUT_URL` / `SWIGGY_SCENES_URL`). |
| `staging` | Requires explicit `SWIGGY_DINEOUT_URL` / `SWIGGY_SCENES_URL` (no staging URL is invented). |
| `production` | Defaults to official Swiggy production URLs and requires a user OAuth token. |

- **`local-adapter` vs `mcp-live`:** Local adapter calls read `server/src/data/store.js` directly in-process. Live MCP calls execute JSON-RPC `tools/call` over Streamable HTTP via `@modelcontextprotocol/sdk`.
- **Configured URL ≠ connected:** Even when server URLs are set, a user is not connected until they complete OAuth 2.1 linking for their active session.

---

## Environment Configuration

### Backend (`server/`)
> Note: `server/src/index.js` does **not** automatically load `.env` files. Pass variables via the shell or `node --env-file=../.env src/index.js`.

| Variable | Purpose | Default | Required | Example |
|---|---|---|---|---|
| `PORT` | HTTP + WebSocket listen port | `8080` | Optional | `8080` |
| `SWIGGY_MCP_MODE` | Provider mode (`mock`, `local-stub`, `staging`, `production`) | `mock` | Optional | `mock` |
| `SWIGGY_DINEOUT_URL` | Dineout MCP endpoint | `https://mcp.swiggy.com/dineout` in `production`, empty otherwise | Live/Stub | `https://mcp.swiggy.com/dineout` |
| `SWIGGY_SCENES_URL` | Scenes MCP endpoint | `https://mcp.swiggy.com/scenes` in `production`, empty otherwise | Live/Stub | `https://mcp.swiggy.com/scenes` |
| `SWIGGY_OAUTH_AUTHORIZE_URL` | OAuth authorize endpoint | `https://mcp.swiggy.com/auth/authorize` in `production` | Live | `https://mcp.swiggy.com/auth/authorize` |
| `SWIGGY_OAUTH_TOKEN_URL` | OAuth token endpoint | `https://mcp.swiggy.com/auth/token` in `production` | Live | `https://mcp.swiggy.com/auth/token` |
| `SWIGGY_OAUTH_CLIENT_ID` | Swiggy OAuth client ID | `""` | Live | `<your-client-id>` |
| `SWIGGY_OAUTH_REDIRECT_URI` | Exact registered OAuth callback URL | `""` | Live | `http://localhost:8080/api/v1/integrations/swiggy/callback` |
| `SWIGGY_OAUTH_SCOPES` | OAuth scopes | `mcp:tools` | Optional | `mcp:tools` |
| `SWIGGY_REQUEST_TIMEOUT_MS` | MCP request timeout (ms) | `15000` | Optional | `15000` |
| `SWIGGY_MAX_RETRIES` | Max retries for retry-safe read tools | `2` | Optional | `2` |

### Frontend (workspace root `.env` / `.env.local`)

| Variable | Purpose | Default | Example |
|---|---|---|---|
| `VITE_API_BASE_URL` | Express API base URL | `http://localhost:8080/api/v1` | `http://localhost:8080/api/v1` |
| `VITE_REALTIME_URL` | WebSocket URL | `ws://localhost:8080/ws` | `ws://localhost:8080/ws` |
| `VITE_REALTIME_TRANSPORT` | `mock` / `websocket` / `sse` | `mock` | `websocket` |
| `VITE_USE_MOCK_SERVICES` | Use frontend mocks instead of backend | `true` | `false` |

---

## Installation and Startup

```zsh
npm install
npm --prefix server install
npm --prefix server install @modelcontextprotocol/sdk
cp .env.example .env.local
npm --prefix server start
npm run dev
```

Health & status checks:
```zsh
curl -sS http://localhost:8080/api/v1/health
```

---

## OAuth Connection Flow

```mermaid
sequenceDiagram
  participant User
  participant React
  participant Express
  participant Swiggy as Swiggy OAuth (mcp.swiggy.com)
  User->>React: Click "Connect Swiggy"
  React->>Express: GET /api/v1/integrations/swiggy/connect (Bearer app token)
  Express-->>React: { authorizeUrl, expiresInSeconds }
  React->>Swiggy: Redirect with PKCE S256 challenge + state
  Swiggy-->>Express: GET /api/v1/integrations/swiggy/callback?code=...&state=...
  Express->>Swiggy: POST /auth/token (code + code_verifier)
  Swiggy-->>Express: access_token / refresh_token
  Express-->>Express: Store in InMemoryTokenStore keyed by SHA-256(app session token)
```

- **Session binding:** Tokens are hashed by the initiating Gather session bearer token (`hashSessionKey()` in [`oauth.js`](./src/integrations/swiggy/oauth.js)), so switching demo `userId`s cannot access another session's Swiggy tokens.
- **Demo identity limitation:** Passwordless demo sessions (`/api/v1/auth/session`) are **not** real user authentication and must be replaced before handling production Swiggy accounts.

---

## API Reference

All routes are mounted in [`server/src/routes/integrations.js`](./src/routes/integrations.js) under `/api/v1/integrations`:

| Method & Path | Auth | Purpose |
|---|---|---|
| `GET /swiggy/status` | `requireAuth` | Pill state (`Live Swiggy MCP` / `Schema-Matched Fallback` / `Connecting` / `Reconnect Required`) |
| `GET /swiggy/connect` | `requireAuth` | Starts PKCE (`S256`) OAuth flow; returns `authorizeUrl` (disabled in `mock` mode) |
| `GET /swiggy/callback` | Single-use `state` | Validates `state`, exchanges `code`, stores tokens server-side |
| `POST /swiggy/disconnect` | `requireAuth` | Deletes session tokens |
| `GET /swiggy/traces` | `requireAuth` | Returns sanitized trace list (`scope=all` for `admin`) |
| `POST /swiggy/assistant/recommend` | `requireAuth` | Top 3 ranked group recommendations (`autonomousBooking: false`) |
| `GET /swiggy/dineout/restaurants/:id/slots` | `requireAuth` | Dineout time slots (`cached: false`) |
| `GET /swiggy/scenes/events/:id/shows` | `requireAuth` | Scenes show listing |

Example response (`GET /api/v1/integrations/swiggy/status`, example payload):
```json
{
  "data": {
    "mode": "mock",
    "connectionState": "fallback",
    "label": "Schema-Matched Fallback",
    "connected": false,
    "expiresAt": null,
    "scope": null,
    "servers": {
      "dineout": { "configured": true },
      "scenes": { "configured": true }
    }
  },
  "requestId": "req_0123456789ab",
  "timestamp": "2026-12-20T18:00:00.000Z"
}
```

---

## Explore Integration

Currently, `GET /api/v1/discovery/experiences` in [`server/src/routes/discovery.js`](./src/routes/discovery.js) serves filtered results directly from `fixtures.json`. Live Dineout/Scenes mapping is implemented inside `dineoutService.js` (`source: "DINEOUT"`, `id: "dineout:<externalId>"`) and `scenesService.js` (`source: "SCENES"`, `id: "scenes:<externalId>"`). Missing ratings, prices, images, and slots are returned as `null` (never fabricated).

---

## Plan Momentum Engine

`GET /api/v1/plans/:planId/momentum` in [`server/src/routes/plans.js`](./src/routes/plans.js) currently computes pending/maybe RSVP counts, emits a `send_nudge` signal when a voting plan is stalled, and returns alternative experiences from `getExperiences().slice(0, 2)`. Extending it with live `get_available_slots` and `list_event_shows` calls is scheduled for the next phase.

---

## 2gather Plan Assistant

Implemented in [`server/src/integrations/swiggy/planAssistantService.js`](./src/integrations/swiggy/planAssistantService.js) — **deterministic ranking, no LLM API key required, `autonomousBooking: false`**.

Example request (`POST /api/v1/integrations/swiggy/assistant/recommend`):
```json
{
  "location": "Indiranagar",
  "groupSize": 5,
  "budgetPerPerson": 1000,
  "interests": ["live music", "italian"]
}
```

Scores budget fit, location match, interest match, and slot availability. Missing prices/slots are flagged (`price_unknown`, `availability_unverified`).

---

## Booking and Cross-Sell

- **Current live route behavior:** `POST /api/v1/bookings` in [`server/src/routes/bookings.js`](./src/routes/bookings.js) creates **simulated** demo bookings (`GTH-*`, `simulatedPayment: true`), marks the matching plan `confirmed`, and broadcasts `booking.confirmed`. `PATCH /api/v1/bookings/:reference/addon` toggles `dinnerAddonAdded`.
- **MCP foundation:** [`bookingStateMachine.js`](./src/integrations/swiggy/bookingStateMachine.js) enforces states (`draft`, `awaiting_confirmation`, `processing`, `pending_payment`, `confirmed`, `failed`, `unknown`) and organizer-only checks (`isPlanOrganizer`). Real write calls (`createReservation`, `confirmOrder`, `placeEventOrder`) reject unless `userConfirmation === true`.

---

## MCP Connection Pill

Component: [`src/components/McpConnectionPill.tsx`](../src/components/McpConnectionPill.tsx). Uses `swiggyIntegrationService.getStatus()` and displays one of:
- **Live Swiggy MCP** (`mint`)
- **Schema-Matched Fallback** (`neutral`)
- **Connecting** (`orange`)
- **Reconnect Required** (`amber`)

---

## MCP Trace Drawer

Backed by [`server/src/integrations/swiggy/traceStore.js`](./src/integrations/swiggy/traceStore.js) (ring buffer, max 200 entries). Strips `userId` on read and never stores tokens or payment details.

Example trace item:
```json
{
  "id": "tr_a1b2c3d4",
  "server": "dineout",
  "toolName": "search_restaurants_dineout",
  "origin": "local-adapter",
  "status": "ok",
  "durationMs": 1,
  "providerMode": "mock",
  "errorCode": null,
  "timestamp": "2026-12-20T18:00:00.000Z"
}
```

---

## Developer Quickstart (macOS zsh)

```zsh
TOKEN=$(curl -sS -X POST http://localhost:8080/api/v1/auth/session -H 'Content-Type: application/json' -d '{"userId":"u-aarav"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).data.token)")
curl -sS http://localhost:8080/api/v1/integrations/swiggy/status -H "Authorization: Bearer $TOKEN"
curl -sS http://localhost:8080/api/v1/integrations/swiggy/dineout/restaurants/exp-toit/slots -H "Authorization: Bearer $TOKEN"
curl -sS http://localhost:8080/api/v1/integrations/swiggy/scenes/events/exp-indie-music/shows -H "Authorization: Bearer $TOKEN"
curl -sS -X POST http://localhost:8080/api/v1/integrations/swiggy/assistant/recommend -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"location":"Indiranagar","groupSize":5,"budgetPerPerson":1000,"interests":["live music","italian"]}'
curl -sS http://localhost:8080/api/v1/integrations/swiggy/traces -H "Authorization: Bearer $TOKEN"
```

---

## Error Handling

Normalized in [`server/src/integrations/swiggy/errors.js`](./src/integrations/swiggy/errors.js):
- `SWIGGY_AUTH_REQUIRED` (`401`/`403`) — prompt user to connect Swiggy
- `SWIGGY_TOKEN_EXPIRED` (`401`) — refresh via `refreshUserToken()` or reconnect
- `SWIGGY_RATE_LIMITED` (`429`) — retryable; honors `Retry-After`
- `SWIGGY_TIMEOUT` (`504`) — retryable only for read-only tools; write timeouts move booking state to `unknown`
- `SWIGGY_SERVICE_UNAVAILABLE` (`503`) — retryable for read-only tools
- `SWIGGY_INVALID_TOOL_ARGS` (`400`) — schema validation failure or missing `userConfirmation: true`
- `SWIGGY_MISSING_TOOL` (`404`) / `SWIGGY_DISALLOWED_TOOL` (`403`) — tool absent or blocked by allow-list

---

## Security and Privacy

**Implemented:**
- Server-side OAuth tokens only (never sent to React, `localStorage`, or WebSockets)
- PKCE `S256` + single-use expiring `state`
- SHA-256 session-key binding between app sessions and Swiggy tokens
- Explicit tool allow-list & confirmation guard on real writes
- Trace sanitization (`userId` stripped)

**Future work before production:**
- Replace passwordless demo auth with real identity
- Replace in-memory stores with encrypted persistent storage
- Restrict CORS and remove unauthenticated `POST /api/v1/demo/reset`
- Authenticate WebSocket connections and remove client-originated event relay in [`server/src/ws/realtime.js`](./src/ws/realtime.js)

---

## Hackathon Demo Flow (90 seconds)

1. Open **Swiggy 2gather** (`http://localhost:5173`) *(local)*
2. Show the **MCP Connection Pill** (`Schema-Matched Fallback` in mock mode; `Live Swiggy MCP` if authorized)
3. Filter **Explore** by **Dineout** / **Scenes** *(local fallback)*
4. Run **2gather Plan Assistant** via `POST /assistant/recommend` *(local fallback)*
5. Create a shared plan, invite friends, vote, and RSVP *(local)*
6. Check plan momentum *(local)*
7. Check Dineout slots / Scenes shows endpoints *(local fallback or live if connected)*
8. Complete simulated demo checkout & view `#GTH-XXXX` confirmation *(simulated)*
9. Query `GET /api/v1/integrations/swiggy/traces` to show sanitized `local-adapter` calls

---

## Troubleshooting

- **Port 8080 in use:** Start with `PORT=8081 npm --prefix server start` and update `VITE_API_BASE_URL`.
- **`nodemon: Permission denied`:** Run `chmod +x node_modules/.bin/nodemon` inside `server/`, or use `npm start`.
- **Status stuck on fallback:** Default `SWIGGY_MCP_MODE=mock`. Set mode + OAuth env vars and complete `/connect`.
- **OAuth redirect mismatch:** Ensure `SWIGGY_OAUTH_REDIRECT_URI` matches the exact URI registered with Swiggy Builders Club.
- **Missing traces:** Call `/assistant/recommend` or `/slots` first; traces are in-memory and reset on server restart.

---

## Official References

- [Swiggy MCP Builders Docs](https://mcp.swiggy.com/builders/docs/)
- [Dineout MCP Reference](https://mcp.swiggy.com/builders/docs/reference/dineout/)
- [Scenes MCP Reference](https://mcp.swiggy.com/builders/docs/reference/scenes/)
- [Authentication Guide](https://mcp.swiggy.com/builders/docs/start/authenticate/)
- [Connect with MCP SDK](https://mcp.swiggy.com/builders/docs/build/connect-with-mcp-sdk/)
- [Access Guide](https://mcp.swiggy.com/builders/docs/operate/access/)

---

## Current Limitations and Future Improvements

- `@modelcontextprotocol/sdk` must be installed from a network-enabled terminal (`npm --prefix server install @modelcontextprotocol/sdk`).
- Live Swiggy MCP access requires an approved OAuth `client_id` and registered `redirect_uri`.
- `server/src/data/store.js` and `InMemoryTokenStore` lose state on restart.
- `server/src/routes/discovery.js` and `server/src/routes/bookings.js` still serve local fixtures/simulated bookings until wired directly to `dineoutService`/`scenesService` in live mode.
