# Swiggy 2gather — MCP Usage Guide

> **Source of truth:** Actual repository code (`server/src/integrations/swiggy/`, `server/src/routes/`, `src/services/`, `src/components/`).
> **Live connectivity status:** **Unverified** — `@modelcontextprotocol/sdk` requires network install and live Swiggy MCP calls require an approved Swiggy Builders Club OAuth `client_id` + registered `redirect_uri`. All local `mock` / `local-adapter` paths are verified.

---

## 1. MCP in Simple Language

**Model Context Protocol (MCP)** is an open standard that lets an app call tools hosted by an external platform (here, **Swiggy**) over HTTP using a structured discovery + invocation protocol (`tools/list` and `tools/call`).

- **What an MCP server provides:** Named tools with JSON Schema input definitions (e.g., `search_restaurants_dineout`, `discover_events`, `get_available_slots`).
- **How Swiggy MCP works in 2gather:** Our Express backend acts as the MCP **client** via `SwiggyMcpClientManager` ([client.js](../server/src/integrations/swiggy/client.js)), connecting to:
  - `https://mcp.swiggy.com/dineout` (restaurants & table reservations)
  - `https://mcp.swiggy.com/scenes` (live music, comedy & event ticketing)
- **How results reach React:** React never talks to Swiggy directly and never holds Swiggy tokens. It calls our `/api/v1/*` endpoints, which normalize provider responses into Gather's `Experience` / `Booking` models.
- **How OAuth connects a Swiggy account:** Our backend runs OAuth 2.1 + PKCE (`S256`) ([oauth.js](../server/src/integrations/swiggy/oauth.js)), stores tokens strictly server-side hashed by the user's app session token, and attaches `Authorization: Bearer` only to that user's MCP requests.

---

## 2. Every MCP Usage (Verified Status Matrix)

| Feature | MCP Server | Tool Used | Backend Route | Frontend Screen | User Benefit | Status |
|---|---|---|---|---|---|---|
| Restaurant discovery | Dineout | `search_restaurants_dineout` | `GET /api/v1/discovery/experiences` | Explore | Find restaurants | **Fallback only** (route reads `fixtures.json`; service implemented) |
| Event discovery | Scenes | `discover_events` / `search_events` | `GET /api/v1/discovery/experiences` | Explore | Find live events | **Fallback only** (route reads `fixtures.json`; service implemented) |
| Restaurant details | Dineout | `get_restaurant_details` | `GET /api/v1/discovery/experiences/:id` | Experience details | Full venue info | **Partially implemented** (service method ready, route uses fixtures) |
| Event details | Scenes | `get_event_details`, `get_event_venue_info` | `GET /api/v1/discovery/experiences/:id` | Experience details | Event + venue info | **Partially implemented** (service method ready, route uses fixtures) |
| Table availability | Dineout | `get_available_slots` | `GET /api/v1/integrations/swiggy/dineout/restaurants/:id/slots` | Experience / Plan Room | Check open table slots | **Implemented** (mock verified) |
| Event show availability | Scenes | `list_event_shows` | `GET /api/v1/integrations/swiggy/scenes/events/:id/shows` | Experience / Plan Room | Check event shows | **Implemented** (mock verified) |
| Plan Momentum Engine | Dineout / Scenes | — (uses fixtures) | `GET /api/v1/plans/:planId/momentum` | Plan Room | Unblock stalled plans | **Fallback only** (live MCP hook planned) |
| Budget alternatives | Dineout / Scenes | — | `GET /api/v1/plans/:planId/momentum` | Plan Room | Affordable alternatives | **Planned** |
| Group recommendations | Dineout + Scenes | `search_restaurants_dineout`, `discover_events` | `POST /api/v1/integrations/swiggy/assistant/recommend` | Plan Assistant (API ready) | Top 3 ranked group picks | **Implemented** (mock verified, no LLM needed) |
| Table booking | Dineout | `book_table`, `create_cart`, `confirm_order` | `POST /api/v1/bookings` | Checkout / Confirmation | Reserve a table | **Partially implemented** (guard + service ready; route is simulated) |
| Event ticket booking | Scenes | `create_event_cart`, `place_event_order`, `confirm_order` | `POST /api/v1/bookings` | Checkout / Confirmation | Buy event tickets | **Partially implemented** (guard + service ready; route is simulated) |
| Booking status | Dineout / Scenes | `get_booking_status`, `get_event_booking_status` | `GET /api/v1/bookings/:reference` | Confirmation | Reconcile booking state | **Partially implemented** (service ready; route reads store) |
| Dinner cross-sell | Dineout | — | `PATCH /api/v1/bookings/:reference/addon` | Booking Confirmation | Add dinner to event | **Fallback only** (boolean toggle) |
| MCP connection status | System | — | `GET /api/v1/integrations/swiggy/status` | `McpConnectionPill` / `SwiggyConnectionCard` | Honest live vs fallback badge | **Implemented** (mock verified) |
| MCP Trace Drawer | System | — | `GET /api/v1/integrations/swiggy/traces` | API ready (Drawer UI planned) | Inspect sanitized tool calls | **Partially implemented** (backend store + API ready) |

---

## 3. Complete Request Flow

```mermaid
flowchart LR
  User["User"] --> React["React Frontend"]
  React -->|"GET/POST /api/v1/*"| Express["Express Backend"]
  Express --> Integration["Swiggy Integration Layer (server/src/integrations/swiggy/)"]
  Integration -->|"config.isMock = true"| Fallback["fixtures.json (origin: local-adapter)"]
  Integration -->|"OAuth Bearer + Streamable HTTP"| MCP["Dineout / Scenes MCP Server (origin: mcp-live)"]
  Fallback --> Normalize["Normalized Response + Trace Record"]
  MCP --> Normalize
  Normalize --> React
  React --> User
```

- **OAuth:** Initiated via `GET /api/v1/integrations/swiggy/connect`, completed via `/callback`, tokens stored in `InMemoryTokenStore` keyed by `SHA-256(appSessionToken)`.
- **Tool discovery:** `clientManager.listTools()` fetches paginated `tools/list` results and populates `ToolRegistry`.
- **Tool invocation:** `clientManager.callTool()` validates args against discovered JSON Schema, enforces `ALLOWED_TOOLS`, applies timeout + bounded retry (only for retry-safe read tools), and parses `structuredContent` / JSON blocks via `resultParser.js`.
- **Trace recording:** Every attempt records `{ server, toolName, origin, status, durationMs, providerMode, errorCode, timestamp }` in `traceStore.js` with `userId` stripped on read.

---

## 4. How to Use MCP on the Website

1. Open `http://localhost:5173` → **Landing** (`/`)
2. Use the existing demo login (`Aarav Sharma`, `u-aarav`) — separate from Swiggy OAuth.
3. Click **Explore Gather** (`/explore`) to browse Dineout & Scenes experiences (currently served from `fixtures.json`).
4. Create a shared plan (`/plans/new`), invite friends, vote, and RSVP inside **Plan Room** (`/plans/:id`).
5. Lock the winning option → **Checkout** (`/checkout/:planId`) → **Simulated demo payment** → **Confirmation** (`/bookings/:id`) with `#GTH-XXXX` reference and dinner add-on toggle.
6. *Reusable MCP UI components ready to mount:* [`McpConnectionPill.tsx`](../src/components/McpConnectionPill.tsx) and [`SwiggyConnectionCard.tsx`](../src/components/SwiggyConnectionCard.tsx) are exported from [`src/components/index.ts`](../src/components/index.ts).

---

## 5. Live MCP vs Fallback

| Label / Origin | Meaning |
|---|---|
| `Live Swiggy MCP` / `origin: "mcp-live"` | Real JSON-RPC `tools/call` executed over Streamable HTTP with a user OAuth token |
| `Schema-Matched Fallback` / `origin: "local-adapter"` | Local `fixtures.json` served in `mock` mode (no external Swiggy call) |
| `Connecting` | OAuth redirect in progress |
| `Reconnect Required` | Stored OAuth token expired and needs refresh/re-link |
| `simulatedPayment: true` | Demo payment (`SIM-TXN-*`) / booking (`GTH-*`) — no real money or Swiggy reservation |

> A configured URL or `local-adapter` trace **does not** prove live Swiggy MCP connectivity. Only an `origin: "mcp-live"` trace with `status: "ok"` confirms a real remote call.

---

## 6. Terminal Usage (macOS zsh)

### Read-Only Commands (Safe)
```zsh
TOKEN=$(curl -sS -X POST http://localhost:8080/api/v1/auth/session -H 'Content-Type: application/json' -d '{"userId":"u-aarav"}' | node -e "console.log(JSON.parse(require('fs').readFileSync(0,'utf8')).data.token)")
curl -sS http://localhost:8080/api/v1/integrations/swiggy/status -H "Authorization: Bearer $TOKEN"
curl -sS "http://localhost:8080/api/v1/discovery/experiences?platform=Dineout"
curl -sS "http://localhost:8080/api/v1/discovery/experiences?platform=Scenes"
curl -sS "http://localhost:8080/api/v1/integrations/swiggy/dineout/restaurants/exp-toit/slots" -H "Authorization: Bearer $TOKEN"
curl -sS "http://localhost:8080/api/v1/integrations/swiggy/scenes/events/exp-indie-music/shows" -H "Authorization: Bearer $TOKEN"
curl -sS -X POST http://localhost:8080/api/v1/integrations/swiggy/assistant/recommend -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' -d '{"location":"Indiranagar","groupSize":5,"budgetPerPerson":1000,"interests":["live music","italian"]}'
curl -sS "http://localhost:8080/api/v1/plans/saturday-night-out/momentum" -H "Authorization: Bearer $TOKEN"
curl -sS http://localhost:8080/api/v1/integrations/swiggy/traces -H "Authorization: Bearer $TOKEN"
```

### Write Commands (Demo State Only)
`POST /api/v1/bookings` and `POST /api/v1/payments/intent` create simulated demo records only (`simulatedPayment: true`). Real Swiggy bookings (`createReservation`, `confirmOrder`, `placeEventOrder`) are guarded behind `userConfirmation: true` and are not exposed on any unguarded demo route.

---

## 7. Further MCP Opportunities

| Idea | User Benefit | MCP Tools | Effort |
|---|---|---|---|
| **Group availability matching** | Only show slots that fit the whole group's RSVP count | `get_available_slots`, `list_event_shows` | Low |
| **Budget-aware Plan Momentum** | Auto-suggest cheaper nearby spots when a plan stalls | `search_restaurants_dineout`, `get_available_slots` | Low |
| **Event + dinner combos** | Pair a Scenes show with a nearby Dineout table | `discover_events` + `search_restaurants_dineout` | Medium |
| **Booking status sync** | Reconcile `pending_payment` / `unknown` bookings automatically | `get_booking_status`, `get_event_booking_status` | Medium |
| **Frontend MCP Trace Drawer** | Live judge-facing panel calling `/traces` | Existing `/integrations/swiggy/traces` | Low |

---

## 8. Hackathon Pitch & Demo

### 60-Second Judge Explanation
> "Swiggy 2gather turns solo dining and event discovery into a group planning flow. We integrated both official Swiggy MCP servers—**Dineout** and **Scenes**—through a hardened Express backend layer with OAuth 2.1 + PKCE, explicit tool allow-lists, JSON Schema validation, `Retry-After` handling, and session-bound token isolation. Our **2gather Plan Assistant** ranks both Dineout and Scenes candidates deterministically by budget, location, interests, and availability—without requiring an LLM or placing autonomous bookings. We also enforce explicit user confirmation and organizer-only booking guards. In demo mode, our **Schema-Matched Fallback** keeps the entire flow working offline, and our sanitized **Trace API** clearly separates `local-adapter` calls from real `mcp-live` calls."

### 90-Second Website Demo Script
1. **Landing (`/`, 10s):** Highlight unchanged Swiggy 2gather branding.
2. **Explore (`/explore`, 15s):** Filter Dineout / Scenes *(note `Schema-Matched Fallback`)*.
3. **Plan Assistant (15s):** Hit `POST /assistant/recommend` showing 3 ranked picks (`autonomousBooking: false`).
4. **Plan Room (`/plans/:id`, 25s):** Vote, RSVP, live chat, lock winner.
5. **Checkout & Confirmation (`/checkout/:planId` → `/bookings/:id`, 15s):** Show simulated payment badge + `#GTH-XXXX` + dinner add-on toggle.
6. **Traces (10s):** Call `GET /integrations/swiggy/traces` showing sanitized `local-adapter` records.

---

## 9. Gaps Discovered in Current Codebase

1. **Routes still reading fixtures directly:** [`server/src/routes/discovery.js`](./server/src/routes/discovery.js), [`server/src/routes/plans.js`](./server/src/routes/plans.js) (`/momentum`), and [`server/src/routes/bookings.js`](./server/src/routes/bookings.js) do not yet dispatch to live `dineoutService`/`scenesService`.
2. **Frontend components exported but not mounted:** `McpConnectionPill` and `SwiggyConnectionCard` are exported in [`src/components/index.ts`](../src/components/index.ts) but not yet placed inside `AppHeader` / `ProfilePage`.
3. **No Trace Drawer UI yet:** Backend `GET /api/v1/integrations/swiggy/traces` is ready; the visual drawer component is not yet built.
4. **SDK package not yet installed:** `npm --prefix server install @modelcontextprotocol/sdk` must be run with network access.
5. **In-memory persistence & demo auth:** `store.js` and `InMemoryTokenStore` reset on restart; `ws/realtime.js` allows unauthenticated relay for demo compatibility.
