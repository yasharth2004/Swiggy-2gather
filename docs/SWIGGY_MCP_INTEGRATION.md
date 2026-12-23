# Swiggy 2gather — Swiggy MCP Integration Plan

> **Scope:** Planning document only. No integration code has been implemented in this phase.
> **Source of truth:** Actual repository files in `server/` and `src/`, plus official Swiggy MCP documentation (`https://mcp.swiggy.com/builders/docs/`).
> **UI invariant:** Current UI theme, layout, and branding remain unchanged.

---

## 1. Current Architecture (Verified Against Code)

### Stack & Runtime
- **Frontend:** React 18 + TypeScript + Vite (`package.json`, `"type": "module"`). Runs on port `5173`.
- **Backend:** Node.js + Express `^5.3.0` + `ws` `^8.23.4` (`server/package.json`, **CommonJS** — no `"type": "module"`). Runs on `PORT` (default `8080`).
- **API Prefix:** `/api/v1` mounted in `server/src/index.js`.
- **WebSocket Hub:** Attached to the same HTTP server at `/ws` (`server/src/ws/realtime.js`).
- **Persistence:** In-memory arrays/maps in `server/src/data/store.js`, seeded from `server/src/data/fixtures.json` (generated from frontend mocks via `server/generate-seed.cjs`).
  - Note: `server/src/data/state.js` exists in the repo but is **not imported** by active routes; `store.js` is the active store.

### Active Backend Routes (`server/src/index.js`)
| Prefix | File | Auth | Purpose |
|---|---|---|---|
| `/api/v1/health` | `server/src/index.js` | Public | Health check |
| `/api/v1/demo/reset` | `server/src/index.js` | Public | Resets mutable in-memory state |
| `/api/v1/auth` | `server/src/routes/auth.js` | Mixed | Passwordless demo sessions (`GET /demo-users`, `POST /session`, `GET /me`, `POST /logout`) + exports `ok`, `fail`, `requireAuth`, `requireAdmin` |
| `/api/v1/users` | `server/src/routes/users.js` | `requireAuth` | Profile, friends, presence, preferences, saved experience IDs |
| `/api/v1/discovery` | `server/src/routes/discovery.js` | Public | `GET /locations`, `GET /home`, `GET /experiences`, `GET /experiences/:id` |
| `/api/v1/plans` | `server/src/routes/plans.js` | `requireAuth` | Plan creation, votes, RSVP, invites, messages, momentum, nudge, lock |
| `/api/v1/payments` | `server/src/routes/payments.js` | `requireAuth` | Demo payment methods, quote calculation, simulated `POST /intent` (`SIM-TXN-*`) |
| `/api/v1/bookings` | `server/src/routes/bookings.js` | `requireAuth` | Booking list/lookup, `POST /` confirmation (`GTH-*`), `PATCH /:reference/addon` |
| `/api/v1/admin` | `server/src/routes/analytics.js` | `requireAuth` + `requireAdmin` | `GET /analytics` snapshot |

### How Seeded Experiences & Plans Currently Work
- **Discovery (`server/src/routes/discovery.js`):** Filters `getExperiences()` from `fixtures.json` in memory by `platform`, `budget` (`under500`, `500to800`, `over800`), `timeWindow`, `neighborhood`, and free-text `q`.
- **Experience IDs:** Simple string IDs such as `exp-indie-music`, `exp-toit`.
- **Plan References (`server/src/routes/plans.js`):**
  - `POST /plans` resolves `draft.selectedExperience || allExperiences.find(e => e.id === draft.primaryExperienceId) || allExperiences[0]`.
  - Creates `voteOptions` with `id: "opt-<exp.id>"`, `experienceId: exp.id`, `title`, `venue`, `pricePerPerson`, `matchPercent`, `voterIds`.
  - Stores `primaryExperienceId` and later `winnerOptionId` (on `POST /plans/:planId/lock`).
- **Booking & Payment Simulation (`server/src/routes/payments.js`, `server/src/routes/bookings.js`):**
  - `POST /payments/quote` computes `basePrice`, `groupDiscount`, `convenienceFee`, `totalAmount` using `calculateShare()`.
  - `POST /payments/intent` unconditionally creates a `succeeded` payment record with `transactionId: "SIM-TXN-XXXX"` and `simulated: true`.
  - `POST /bookings` does **not** verify a payment intent; it creates a `confirmed` booking with `reference: "GTH-XXXX"` and `simulatedPayment: true`, updates the matching plan status to `confirmed`, and broadcasts `booking.confirmed`.
- **Frontend Adapters (`src/services/`):**
  - `apiClient.ts` targets `VITE_API_BASE_URL` (default `http://localhost:8080/api/v1`), attaches `Authorization: Bearer` and `Idempotency-Key`, unwraps `{ data }`, and throws `ApiError`.
  - `discoveryService.ts` calls `/discovery/locations`, `/discovery/home`, `/discovery/experiences`, `/discovery/experiences/:id` when `VITE_USE_MOCK_SERVICES=false`.
  - `bookingService.ts` calls `/bookings`, `/bookings/:reference`, `/bookings/:reference/addon`.
  - `realtimeClient.ts` supports `websocket` (`ws://localhost:8080/ws`), `sse`, and `mock` (`BroadcastChannel`).

---

## 2. Proposed Architecture

Introduce a **server-side MCP Integration Layer** inside `server/src/mcp/` so that Swiggy OAuth tokens, MCP sessions, and provider calls never touch the browser.

```text
React Frontend (unchanged UI/theme)
  ├─ REST /api/v1/* ──────────────────> Express Backend (server/src/index.js)
  └─ WS /ws ──────────────────────────> WebSocket Hub (server/src/ws/realtime.js)
                                            │
                                            ├─ Existing Routes (discovery, plans, bookings, payments)
                                            ├─ NEW: routes/integrations.js (OAuth connect/callback/status)
                                            │
                                            └─ NEW: mcp/
                                                 ├─ sdkLoader.js       (dynamic import() bridge for CJS)
                                                 ├─ oauth.js           (OAuth 2.1 + PKCE token manager)
                                                 ├─ clientManager.js   (per-user Streamable HTTP clients)
                                                 ├─ dineoutAdapter.js  (Dineout tool calls -> Experience/Slot/Booking)
                                                 ├─ scenesAdapter.js   (Scenes tool calls -> Experience/Show/Cart)
                                                 ├─ providerIds.js     (namespaced ID encode/decode)
                                                 └─ cache.js           (TTL cache for discovery lookups)
                                            │
                        ┌───────────────────┴───────────────────┐
                        ▼                                       ▼
          https://mcp.swiggy.com/dineout          https://mcp.swiggy.com/scenes
```

### CommonJS ↔ `@modelcontextprotocol/sdk` Compatibility Strategy
- `server/package.json` is **CommonJS**, while `@modelcontextprotocol/sdk` is **ESM-first** (static `require()` triggers `ERR_REQUIRE_ESM`).
- **Recommended approach (minimal disruption):** Keep `server/` as CommonJS and load the SDK asynchronously via dynamic `import()` inside `server/src/mcp/sdkLoader.js`, caching the loaded module promises:
  ```js
  let sdkPromise = null;
  function loadMcpSdk() {
    if (!sdkPromise) {
      sdkPromise = Promise.all([
        import('@modelcontextprotocol/sdk/client/index.js'),
        import('@modelcontextprotocol/sdk/client/streamableHttp.js'),
      ]).then(([clientMod, transportMod]) => ({
        Client: clientMod.Client,
        StreamableHTTPClientTransport: transportMod.StreamableHTTPClientTransport,
      }));
    }
    return sdkPromise;
  }
  module.exports = { loadMcpSdk };
  ```
- **Alternative (longer-term):** Migrate `server/` to `"type": "module"` once all scripts (`probe.cjs`, `generate-seed.cjs`) are updated.

---

## 3. Exact Files to Add or Modify

### New Files
| File | Responsibility |
|---|---|
| `server/src/mcp/sdkLoader.js` | Cached dynamic `import()` bridge for `@modelcontextprotocol/sdk` |
| `server/src/mcp/config.js` | Reads & validates `SWIGGY_MCP_*` environment variables and feature flags |
| `server/src/mcp/oauth.js` | OAuth 2.1 + PKCE (`S256`) authorize URL builder, state verification, code exchange, token refresh/store |
| `server/src/mcp/clientManager.js` | Creates and caches Streamable HTTP MCP clients for Dineout and Scenes per authenticated user |
| `server/src/mcp/providerIds.js` | Encodes/decodes namespaced provider IDs (`local:`, `dineout:`, `scenes:`) |
| `server/src/mcp/dineoutAdapter.js` | Maps Dineout MCP tools to Gather `Experience`/`Restaurant`, slots, reservations, and booking status |
| `server/src/mcp/scenesAdapter.js` | Maps Scenes MCP tools to Gather `Experience`/`Event`, shows, venue info, and ticket carts |
| `server/src/routes/integrations.js` | `/api/v1/integrations/swiggy/status`, `/connect`, `/callback`, `/disconnect` |

### Modified Files
| File | Change |
|---|---|
| `server/package.json` | Add `@modelcontextprotocol/sdk` dependency |
| `server/src/index.js` | Mount `/api/v1/integrations` router; validate MCP config at startup (non-fatal when disabled) |
| `server/src/data/store.js` | Add encrypted/in-memory OAuth token storage per `userId`, OAuth `state` store, and provider-backed booking metadata |
| `server/src/routes/discovery.js` | Merge live Dineout & Scenes results (when enabled and connected) with fallback to seeded `fixtures.json` |
| `server/src/routes/plans.js` | Support namespaced `primaryExperienceId` / `voteOptions[].experienceId` without breaking `opt-<id>` format |
| `server/src/routes/bookings.js` | Add provider booking dispatch (Dineout `book_table` / `create_cart`; Scenes `create_event_cart`) with demo fallback |
| `src/types/domain.ts` | Add optional provider metadata fields (`source`, `providerId`, `externalUrl`) to `Experience` (backward-compatible) |
| `src/types/booking.ts` | Add optional `providerReference`, `providerStatus`, `bookingMode` (`'demo' | 'live'`) to `BookingRecord` |
| `src/services/discoveryService.ts` | Pass through new optional fields without altering existing UI contracts |

---

## 4. Authentication Requirements

Swiggy MCP uses **OAuth 2.1 with PKCE (`S256`)**:
1. **Generate PKCE pair & CSRF state:** Server generates `code_verifier`, SHA-256 `code_challenge`, and `state`, storing them transiently keyed by `state` + Gather `userId`.
2. **Authorize redirect:**
   ```text
   https://mcp.swiggy.com/auth/authorize
     ?response_type=code
     &client_id=<SWIGGY_MCP_CLIENT_ID>
     &redirect_uri=<SWIGGY_MCP_REDIRECT_URI>
     &code_challenge=<challenge>
     &code_challenge_method=S256
     &state=<csrf_token>
     &scope=mcp:tools
   ```
3. **Token exchange:** `POST https://mcp.swiggy.com/auth/token` with `grant_type=authorization_code`, `code`, `code_verifier`, and `redirect_uri`.
4. **Authorized MCP calls:** Pass `Authorization: Bearer <access_token>` on Streamable HTTP requests to `/dineout` and `/scenes`.
5. **Scopes (`v1`):** Server-level scopes (`mcp:tools`, `mcp:resources`, `mcp:prompts`). Actual access to Dineout/Scenes depends on the user's Swiggy account permissions.
6. **Hardening note:** Current Gather auth (`server/src/routes/auth.js`) is passwordless demo auth. In production, real user identity must back OAuth account linking, and tokens must be encrypted at rest (never stored in plain browser `localStorage`).

---

## 5. Dineout Tool Mapping (`https://mcp.swiggy.com/dineout`)

| Dineout MCP Tool | Gather Endpoint / Flow | Mapped Model |
|---|---|---|
| `search_restaurants_dineout` | `GET /api/v1/discovery/experiences?platform=Dineout` | `Restaurant[]` / `Experience[]` |
| `get_restaurant_details` | `GET /api/v1/discovery/experiences/dineout:<id>` | `Restaurant` |
| `render_restaurants_dineout` | Not required for REST API (UI cards already exist) | N/A |
| `get_available_slots` | `GET /api/v1/discovery/experiences/dineout:<id>/slots` (new) | `timeSlots[]` |
| `book_table` | `POST /api/v1/bookings` (free reservations) | `BookingRecord` |
| `create_cart` | `POST /api/v1/bookings` (paid pre-book deals, `isFree=false`) | `BookingRecord` (`awaiting_payment`) |
| `get_payment_options` | `GET /api/v1/payments/methods` (when live mode enabled) | `PaymentMethodOption[]` |
| `confirm_order` | Post-payment confirmation hook | `BookingRecord` (`confirmed`) |
| `get_booking_status` | `GET /api/v1/bookings/:reference` refresh | `BookingRecord.status` |
| `report_error` | Structured failure logging / support escalation | Internal audit log |

---

## 6. Scenes Tool Mapping (`https://mcp.swiggy.com/scenes`)

| Scenes MCP Tool | Gather Endpoint / Flow | Mapped Model |
|---|---|---|
| `discover_events` | `GET /api/v1/discovery/experiences?platform=Scenes` | `Event[]` / `Experience[]` |
| `search_events` | `GET /api/v1/discovery/experiences?platform=Scenes&q=...` | `Event[]` |
| `get_events_collection` | Category/genre filtered discovery | `Event[]` |
| `get_event_details` | `GET /api/v1/discovery/experiences/scenes:<id>` | `Event` |
| `get_event_venue_info` | Enriches `venue`, `neighborhood`, address metadata | `Event` |
| `get_saved_locations` | Optional hydration for `GET /api/v1/discovery/locations` | `CityLocation[]` |
| `list_event_shows` | `GET /api/v1/discovery/experiences/scenes:<id>/slots` (new) | `timeSlots[]` |
| `create_event_cart` | `POST /api/v1/bookings` (ticket cart init) | `BookingRecord` (`awaiting_payment`) |

---

## 7. Provider Identifier Strategy

To avoid collisions between seeded fixtures and live Swiggy IDs while keeping existing routes and `opt-<id>` vote option conventions working:

| Source | Canonical `experience.id` | Example |
|---|---|---|
| Local fixtures | `exp-*` (legacy) or `local:<id>` | `exp-toit` |
| Swiggy Dineout | `dineout:<restaurantId>` | `dineout:123456` |
| Swiggy Scenes | `scenes:<eventId>` | `scenes:evt_98765` |

- `providerIds.js` exposes `formatProviderId(provider, rawId)` and `parseProviderId(id)` -> `{ provider: 'local' | 'dineout' | 'scenes', rawId }`.
- Frontend URLs using `encodeURIComponent(experienceId)` (already done in `src/services/discoveryService.ts`) handle `:` safely.
- Existing plans referencing `exp-*` continue working unchanged.

---

## 8. Booking State Lifecycle

Current lifecycle is strictly simulated (`voting` → `checkout` → `confirmed` with `simulatedPayment: true`). With MCP integration, introduce explicit provider states:

```text
voting ──(lock)──> checkout ──(free Dineout book_table)──────────────────> confirmed
                      │
                      └──(paid Dineout create_cart / Scenes create_event_cart)
                              │
                              ▼
                      cart_created / awaiting_payment
                              │
                    ┌─────────┴─────────┐
                    ▼                   ▼
                confirmed            failed / expired
```

- Always persist `bookingMode: 'demo' | 'live'`, `providerReference`, and `providerStatus`.
- Keep `simulatedPayment: true` **only** for demo bookings; never conflate simulated `SIM-TXN-*` records with live provider orders.
- Broadcast existing `booking.confirmed` WebSocket event only after a verified confirmation state.

---

## 9. Environment Variables

Add to backend environment (note: `server/` does not currently load `.env` automatically; use `node --env-file=.env` or add `dotenv`):

```env
# Feature flags (safe default: keep demo working without Swiggy access)
SWIGGY_MCP_ENABLED=false
SWIGGY_MCP_MODE=fallback          # fallback | live | demo

# Swiggy MCP Endpoints
SWIGGY_MCP_DINEOUT_URL=https://mcp.swiggy.com/dineout
SWIGGY_MCP_SCENES_URL=https://mcp.swiggy.com/scenes
SWIGGY_MCP_AUTH_AUTHORIZE_URL=https://mcp.swiggy.com/auth/authorize
SWIGGY_MCP_AUTH_TOKEN_URL=https://mcp.swiggy.com/auth/token

# OAuth 2.1 Client Config
SWIGGY_MCP_CLIENT_ID=
SWIGGY_MCP_REDIRECT_URI=http://localhost:8080/api/v1/integrations/swiggy/callback
SWIGGY_MCP_SCOPES=mcp:tools

# Tuning
SWIGGY_MCP_TIMEOUT_MS=10000
SWIGGY_MCP_CACHE_TTL_MS=60000
```

Frontend `.env` requires no new secrets; it continues to use:
```env
VITE_API_BASE_URL=http://localhost:8080/api/v1
VITE_REALTIME_URL=ws://localhost:8080/ws
VITE_REALTIME_TRANSPORT=websocket
VITE_USE_MOCK_SERVICES=false
```

---

## 10. Local Development & Staging Approach

1. **Local Demo (Default):** `SWIGGY_MCP_ENABLED=false`. Backend serves seeded `fixtures.json` with zero external dependencies.
2. **Local MCP Hybrid:** `SWIGGY_MCP_ENABLED=true`, `SWIGGY_MCP_MODE=fallback`. Authenticated users receive live Dineout/Scenes discovery; unauthenticated users or upstream errors gracefully fall back to seeded fixtures.
3. **Staging:** Real `SWIGGY_MCP_CLIENT_ID` and HTTPS redirect URI registered with Swiggy Builders Club. Replace in-memory token/state stores with encrypted persistent storage (Redis/Postgres). Restrict CORS and remove unauthenticated `/api/v1/demo/reset` and WebSocket client-originated relay in `server/src/ws/realtime.js`.

---

## 11. Known Limitations & Access Requirements

- **Swiggy Builders Club Access:** Requires approved OAuth `client_id`, registered `redirect_uri`, and a user Swiggy account with Dineout/Scenes access.
- **No Group Split Payments via MCP:** Swiggy MCP carts/orders are per-user; Gather's group-split tracking remains an orchestration layer on top of individual or host-initiated bookings.
- **In-Memory Backend State:** `server/src/data/store.js` loses sessions, plans, bookings, and OAuth tokens on restart; a durable database is required before staging/production.
- **Demo Auth & Security Gaps:** `server/src/routes/auth.js` is passwordless, `server/src/ws/realtime.js` allows unauthenticated connections and arbitrary client-originated event relays, and `POST /api/v1/demo/reset` is public. All must be hardened before real user OAuth tokens are handled.
- **CommonJS Runtime:** Requires dynamic `import()` bridge (Section 2) or migrating `server/` to ESM.

---

## 12. Prompt 0.5 Extensions & Roadmap (Prompts 2–8)

### Shared Foundation Implemented Now
- **Sanitized MCP Trace Store:** `server/src/integrations/swiggy/traceStore.js` — in-memory ring buffer recording `{ id, server, toolName, origin, status, durationMs, providerMode, errorCode, timestamp }`. Distinguishes `mcp-live` calls from `local-adapter` mock activity. Strips `userId` on read and never records tokens, private account data, or payment details.
- **Instrumentation:** `server/src/integrations/swiggy/client.js` records `mcp-live` traces on every `callTool` attempt (success & error); `dineoutService.js` and `scenesService.js` record `local-adapter` traces in `mock` mode.
- **Authenticated Status & Trace API:** `server/src/routes/integrations.js` mounted at `/api/v1/integrations`:
  - `GET /api/v1/integrations/swiggy/status` — returns `mode`, `connectionState`, and exact pill label (`Live Swiggy MCP`, `Schema-Matched Fallback`, `Connecting`, `Reconnect Required`).
  - `GET /api/v1/integrations/swiggy/traces` — returns sanitized traces scoped to `req.user.id` (or `scope=all` for `admin`).

### Phase Mapping (Prompts 2–8)
| Phase | Feature Area | Scope |
|---|---|---|
| **Prompt 2** | **Explore Discovery** | Wire `GET /api/v1/discovery/experiences` to `dineoutService` & `scenesService` with schema-compatible local fallback and explicit `source`/`providerMode` labels on live vs. fallback results. |
| **Prompt 3** | **OAuth Connection & Pill** | Add OAuth `/connect`, `/callback`, and `/disconnect` endpoints in `routes/integrations.js` and render the frontend MCP Connection Pill (`Live Swiggy MCP`, `Schema-Matched Fallback`, `Connecting`, `Reconnect Required`). |
| **Prompt 4** | **Plan Momentum Engine** | Extend `GET /api/v1/plans/:planId/momentum` to call `search_restaurants_dineout` + `get_available_slots` for affordable restaurant alternatives and Scenes discovery + `list_event_shows` for event plans, considering budget, group size, location, and availability. |
| **Prompt 5** | **Dineout Booking & Cross-Sell** | Support free Dineout reservations via `book_table` and documented paid workflows (`create_cart` / `confirm_order`), with explicit user confirmation before any real reservation. Extend `PATCH /api/v1/bookings/:reference/addon` with nearby dinner options. |
| **Prompt 6** | **Scenes Ticketing Flow** | Connect `list_event_shows` and `create_event_cart` with explicit confirmation and provider status tracking. |
| **Prompt 7** | **MCP Trace Drawer (UI)** | Add a frontend Trace Drawer consuming `GET /api/v1/integrations/swiggy/traces`, visually distinguishing `mcp-live` vs. `local-adapter` calls. |
| **Prompt 8** | **End-to-End Hardening** | Automated tests for mock/local-stub modes, error normalization, OAuth expiry/reconnect, and security review before staging rollout. |
