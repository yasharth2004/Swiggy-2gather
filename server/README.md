# Gather Backend — Developer Guide

This document describes the backend as it exists in this repository and provides
a starting point for extending it. It deliberately distinguishes implemented
behavior from the proposed API contract in `../docs/API_CONTRACTS.md`: that
contract contains intended frontend-facing shapes, while this README documents
the current server implementation.

> **Important:** This is a hackathon/demo backend. It uses in-memory state,
passwordless demo identities, simulated payments, and permissive realtime
behavior. It is not suitable for production or real personal/payment data
without the hardening work described in [Production readiness](#production-readiness).

## Contents

- [Gather Backend — Developer Guide](#gather-backend--developer-guide)
  - [Contents](#contents)
  - [What the service does](#what-the-service-does)
  - [Architecture](#architecture)
    - [Request lifecycle](#request-lifecycle)
    - [Source layout](#source-layout)
  - [Requirements and setup](#requirements-and-setup)
  - [Configuration](#configuration)
  - [Run and verify](#run-and-verify)
  - [Request and response conventions](#request-and-response-conventions)
    - [JSON requests](#json-requests)
    - [Success envelope](#success-envelope)
    - [Error envelope](#error-envelope)
    - [Authentication header](#authentication-header)
    - [Idempotency header](#idempotency-header)
  - [Authentication and demo users](#authentication-and-demo-users)
  - [REST API reference](#rest-api-reference)
    - [Health and demo reset](#health-and-demo-reset)
    - [Authentication — `/auth`](#authentication--auth)
    - [Users — `/users`](#users--users)
    - [Discovery — `/discovery`](#discovery--discovery)
    - [Plans — `/plans`](#plans--plans)
    - [Payments — `/payments`](#payments--payments)
    - [Bookings — `/bookings`](#bookings--bookings)
    - [Admin analytics — `/admin`](#admin-analytics--admin)
  - [Realtime WebSocket protocol](#realtime-websocket-protocol)
  - [Data model and persistence](#data-model-and-persistence)
    - [Seed data](#seed-data)
    - [Mutable state](#mutable-state)
    - [Core records](#core-records)
  - [Typical end-to-end flow](#typical-end-to-end-flow)
  - [Frontend integration](#frontend-integration)
  - [Development workflow](#development-workflow)
    - [Testing status](#testing-status)
  - [Current limitations and production readiness](#current-limitations-and-production-readiness)
    - [Persistence and consistency](#persistence-and-consistency)
    - [Authentication and authorization](#authentication-and-authorization)
    - [Input and API safety](#input-and-api-safety)
    - [Payments and bookings](#payments-and-bookings)
    - [Realtime and operations](#realtime-and-operations)

## What the service does

The backend supplies the Gather frontend with:

- Seeded demo users, locations, friends, experiences, plans, and bookings.
- Passwordless demo sessions and simple role checks.
- Discovery, availability/presence, privacy preferences, and saved experiences.
- Shared plans with participants, RSVPs, votes, invitations, chat, and locking.
- Simulated group-payment intents and booking confirmation.
- Admin analytics snapshots.
- WebSocket broadcasts for plan, presence, booking, and analytics updates.

The frontend is a separate Vite application. Its local development server
usually runs on port `5173`; this API and its WebSocket endpoint run on port
`8080` by default.

## Architecture

```text
Browser / React frontend
  ├─ HTTP JSON requests ───────────────> Express app (/api/v1)
  └─ WebSocket subscribe/messages ─────> ws hub (/ws)
                                            │
                                            ├─ routes/
                                            │    ├─ auth.js
                                            │    ├─ users.js
                                            │    ├─ discovery.js
                                            │    ├─ plans.js
                                            │    ├─ payments.js
                                            │    ├─ bookings.js
                                            │    └─ analytics.js
                                            │
                                            ├─ data/store.js (mutable in-memory state)
                                            ├─ data/fixtures.json (seeded catalog and plans)
                                            └─ data/state.js (legacy/alternate state helper)
```

### Request lifecycle

1. `src/index.js` creates the Express application, enables CORS for all origins,
   parses JSON bodies, and mounts route modules at `/api/v1`.
2. Protected route modules use the `requireAuth` middleware exported from
   `src/routes/auth.js`. It reads a `Bearer` token, looks it up in the in-memory
   session map, and attaches `req.user`.
3. Route handlers read or mutate data through `src/data/store.js`.
4. Mutations that affect subscribed clients call `broadcast()` in
   `src/ws/realtime.js`.
5. `ok()` and `fail()` in `src/routes/auth.js` create the common response
   envelopes.

### Source layout

| Path | Responsibility |
|---|---|
| `src/index.js` | HTTP server creation, CORS/JSON middleware, health/reset endpoints, route mounting, WebSocket attachment, startup. |
| `src/routes/auth.js` | Demo user/session endpoints, bearer authentication, admin guard, response helpers. |
| `src/routes/users.js` | Authenticated profile, friends, presence, preferences, and saved experience routes. |
| `src/routes/discovery.js` | Locations, home feed, filtered/paginated experiences, experience lookup. |
| `src/routes/plans.js` | Plan CRUD-like operations and plan participation, vote, chat, momentum, nudge, and lock actions. |
| `src/routes/payments.js` | Demo payment methods, quotes, and simulated payment intents. |
| `src/routes/bookings.js` | Booking lookup/creation, dinner add-on toggle, and plan confirmation. |
| `src/routes/analytics.js` | Admin-only analytics snapshot. |
| `src/data/store.js` | Seeded records and all current mutable demo data operations. |
| `src/data/fixtures.json` | Seeded locations, experiences, activities, and plans. |
| `src/data/state.js` | Separate state helper retained in the tree; current routes import `store.js`. |
| `src/ws/realtime.js` | WebSocket connection handling, channel subscriptions, and event broadcasts. |
| `generate-seed.cjs` | Regenerates `fixtures.json` from frontend TypeScript mock data; run from workspace root. |
| `probe.cjs` | Integration/smoke probe that exercises routes and WebSocket events. |

`src/data/state.js` is not the active persistence layer for the API routes.
Before building on it, decide whether to remove it or consolidate it with
`store.js`; avoid adding new state to both modules.

## Requirements and setup

The package uses CommonJS and runs on Node.js. Install a currently supported
Node.js LTS release (Node 20 or newer is a practical baseline for development),
then install the backend's own dependencies:

```bash
cd server
npm ci
```

The repository root has a separate `package.json` for the frontend. Install
those dependencies from the root separately if needed:

```bash
cd ..
npm ci
```

No database, external API credentials, or `.env` file is required for the
current demo backend.

## Configuration

| Variable | Default | Description |
|---|---:|---|
| `PORT` | `8080` | TCP port used by the shared HTTP and WebSocket server. |

Set environment variables in the shell before starting the process. The backend
does not currently load `.env` files itself.

Example:

```bash
cd server
PORT=8081 npm start
```

The frontend uses its own `VITE_*` variables. For a live local API integration,
the workspace `.env` should point `VITE_API_BASE_URL` to
`http://localhost:8080/api/v1`, `VITE_REALTIME_URL` to `ws://localhost:8080/ws`,
and set `VITE_USE_MOCK_SERVICES=false`. Vite reads its environment from the
workspace root, not from `server/`.

## Run and verify

From `server/`:

```bash
npm start
```

This starts the API with Node directly. The optional watch-mode script is:

```bash
npm run dev
```

The `dev` script depends on the locally installed `nodemon` executable. If a
macOS permission error prevents that executable from launching, `npm start`
still runs the service without watch/restart behavior.

Expected startup output:

```text
Gather API server listening on http://localhost:8080/api/v1
Gather WebSocket hub listening on ws://localhost:8080/ws
```

Health check:

```bash
curl -i http://localhost:8080/api/v1/health
```

Expected response data includes `{"status":"ok","service":"gather-api"}`.

The repository has a manual integration probe:

```bash
cd server
node probe.cjs
```

It starts the exported server, exercises HTTP routes and WebSocket events, and
prints a pass summary. The probe may use port `8080` or select an ephemeral port
if `8080` is already occupied. The package's `npm test` script is currently a
placeholder that exits with an error; it is not a test suite.

## Request and response conventions

### JSON requests

Send JSON request bodies with:

```http
Content-Type: application/json
Accept: application/json
```

Express JSON parsing is enabled globally. There is no schema-validation
middleware; each route validates only the fields it explicitly checks.

### Success envelope

Successful endpoints return the payload wrapped as:

```json
{
  "data": { "example": true },
  "requestId": "req_4a1b2c3d4e5f",
  "timestamp": "2026-12-20T15:00:00.000Z"
}
```

`requestId` is newly generated for each response; it is not currently attached
to structured logs or propagated from an incoming request header.

### Error envelope

Errors currently have this shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "userId is required to start a demo session.",
    "requestId": "req_4a1b2c3d4e5f"
  }
}
```

Unlike success responses, error responses do not include a top-level
`timestamp`. The current implementation does not populate `fieldErrors`, even
though the proposed contract in `../docs/API_CONTRACTS.md` describes them.

Common codes include `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`,
`USER_NOT_FOUND`, and `NOT_FOUND`. Unknown paths under `/api/v1` return a
`NOT_FOUND` envelope. Errors outside that API prefix use Express's default
handling; there is no centralized error middleware yet.

### Authentication header

Protected endpoints require:

```http
Authorization: Bearer <token>
```

The token is returned by `POST /api/v1/auth/session`. The API does not currently
support refresh tokens, token expiry, or persistent sessions.

### Idempotency header

Some creation endpoints cache successful responses by operation scope and
`Idempotency-Key`. Replaying the same key in the same scope returns the cached
result. Current scopes are:

- `plans:create`
- `plans:<planId>:messages`
- `payments:intent`
- `bookings:create`

The cache is process-local, does not expire, is cleared on restart, and does not
validate that a reused key has the same request body. Use unique keys per
logical operation.

## Authentication and demo users

This is passwordless demo authentication—not production authentication.
`GET /api/v1/auth/demo-users` exposes all five seeded personas. Create a session
by submitting a known user ID:

```bash
curl -sS -X POST http://localhost:8080/api/v1/auth/session \
  -H 'Content-Type: application/json' \
  -d '{"userId":"u-aarav"}'
```

The response contains a `token` and public `user`. Send the token as a bearer
token to protected routes. The seeded roles are:

| User ID | Demo persona | Role |
|---|---|---|
| `u-aarav` | Aarav Sharma | `admin` |
| `u-ananya` | Ananya Rao | `customer` |
| `u-rahul` | Rahul Verma | `customer` |
| `u-kabir` | Kabir Mehta | `customer` |
| `u-sneha` | Sneha Nair | `customer` |

Only the analytics route currently applies `requireAdmin`. Tokens and role
checks are held in memory and are not secure authentication controls.

## REST API reference

All paths below are relative to `http://localhost:8080/api/v1`. “Public” means
the current route does not require a bearer token. This reflects the code as
implemented, which may differ from the intended contract.

### Health and demo reset

| Method and path | Auth | Behavior |
|---|---|---|
| `GET /health` | Public | Returns service health. |
| `POST /demo/reset` | **Public** | Restores seeded plans/bookings and clears mutable demo data; broadcasts an analytics update. Do not expose this unauthenticated in a real deployment. |

### Authentication — `/auth`

| Method and path | Auth | Request | Result |
|---|---|---|---|
| `GET /auth/demo-users` | Public | — | List of public seeded demo users. |
| `POST /auth/session` | Public | `{ "userId": "u-aarav" }` | Creates `{ token, user }`; missing ID is `400`, unknown ID is `404`. |
| `GET /auth/me` | Bearer | — | Current authenticated user. |
| `POST /auth/logout` | Optional bearer | — | Deletes the provided token if present and returns `{ "ok": true }`. |

### Users — `/users`

All routes below require a bearer token.

| Method and path | Request | Result |
|---|---|---|
| `GET /users/me` | — | Current user. |
| `GET /users/me/friends` | — | Seeded friends excluding the current user. |
| `GET /users/me/presence` | — | Current user's presence record; a default record is created on first read. |
| `PATCH /users/me/presence` | Partial presence object | Updates status/availability/neighborhood/note and broadcasts `presence.changed` to a neighborhood channel. |
| `GET /users/me/preferences` | — | Privacy preferences; defaults are created on first read. |
| `PATCH /users/me/preferences` | Partial JSON object | Merges fields into preferences. No allow-list/type validation is currently applied. |
| `GET /users/me/saved` | — | `{ "ids": string[] }`; defaults are seeded on first read. |
| `POST /users/me/saved` | `{ "experienceId": string }` | Adds a saved ID and returns `{ saved, ids }` with `201`; a blank ID is `400`. |
| `DELETE /users/me/saved/:experienceId` | URL parameter | Removes the ID and returns `{ saved: false, ids }`. |

Presence updates default status to `available` or `busy` when `status` is
omitted. `autoExpireHours`, when truthy, computes an `expiresAt`; no background
job currently expires presence automatically.

### Discovery — `/discovery`

All current discovery routes are public.

| Method and path | Query | Result |
|---|---|---|
| `GET /discovery/locations` | — | Seeded city/neighborhood locations. |
| `GET /discovery/home` | `locationId` (optional) | Home feed object containing `location`, `friends`, `friendsFreeTonight`, `plans`, `activePlans`, `activities`, `recommended`, and `suggestedExperiences`. Unknown location IDs fall back to the first location. |
| `GET /discovery/experiences` | `q`, `platform`, `budget`, `timeWindow`, `neighborhood`, `page`, `pageSize` | `{ items, total, page, pageSize, hasMore }`. |
| `GET /discovery/experiences/:id` | — | Matching experience, or `404`. |

Experience filters are applied in memory. `platform` is case-insensitive.
Supported budget values are `under500`, `500to800`, and `over800`; any other
value currently behaves as no budget filter. `page` is clamped to at least 1,
and `pageSize` to 1–100 (default 20). Search checks the title, venue,
neighborhood, cuisine/genre, category, and platform.

### Plans — `/plans`

Every plan route requires a bearer token.

| Method and path | Request/query | Result and notable behavior |
|---|---|---|
| `GET /plans` | — | All plans in the process-wide store. |
| `POST /plans` | Plan draft; optional `Idempotency-Key` | Creates a voting plan, host participant, invitees, up to three vote options, and an opening chat message. Title must be at least 3 characters. Returns `201`; broadcasts `plan.updated` and an admin analytics update. |
| `GET /plans/:planId` | — | Full plan, or `404`. |
| `POST /plans/:planId/votes` | `{ "optionId": string }` | Replaces the authenticated user's vote across all options; broadcasts `vote.updated` and analytics update. |
| `PATCH /plans/:planId/rsvp` | `{ "status": "going" \| "maybe" \| "pending" \| "declined" }` | Updates or adds the current user's participant record; broadcasts `rsvp.updated`. |
| `POST /plans/:planId/invites` | `{ "friendIds": string[] }` or `{ "friends": object[] }` | Adds participant records not already in the plan; invited members start `pending`. |
| `GET /plans/:planId/messages` | `limit` (default 50, maximum 200) | `{ items, nextCursor: null, hasMore, total }`, with the most recent messages returned. |
| `POST /plans/:planId/messages` | `{ "text": string }`; optional `Idempotency-Key` | Adds a message; text must be 1–500 characters. Returns `{ message, plan }` and broadcasts `chat.message`. |
| `GET /plans/:planId/momentum` | — | Computes a simple pending-RSVP signal and returns suggested experiences. |
| `POST /plans/:planId/nudge` | Optional `{ "targetUserId": string, "reason": string }` | Adds a demo intervention to analytics and broadcasts an analytics update. Does not send a real notification. |
| `POST /plans/:planId/lock` | Optional `{ "winnerOptionId": string }` | Moves plan to `checkout`; uses requested valid option or highest-vote option. Broadcasts `plan.updated` and analytics update. |

The create-plan handler accepts these commonly used fields: `title`, `date`,
`time`, `budgetMin`, `budgetMax`, `selectedExperience` (object) or
`primaryExperienceId`, and `invitedFriendIds`. If the selected experience
cannot be resolved, current code falls back to the first seeded experience.
Plan data has no owner/tenant access check: any authenticated demo user can read
or mutate any plan ID.

### Payments — `/payments`

All routes require a bearer token. Payments are simulated; no money moves.

| Method and path | Request | Result |
|---|---|---|
| `GET /payments/methods` | — | Demo UPI, card, and wallet options. |
| `POST /payments/quote` | `{ baseAmount }`, `{ basePrice }`, `{ planId }`, or `{ experienceId }`; optional `groupSize` | Returns `{ basePrice, groupDiscount, convenienceFee, totalAmount }`. If no usable amount is resolved, current code falls back to base amount `499`; discount is `50` for group size ≥3, `25` for size 2, otherwise `0`. |
| `POST /payments/intent` | `{ "planId": string, "amount": number, "methodId": string }`; optional `Idempotency-Key` | Creates a simulated `succeeded` payment and `SIM-TXN-*` transaction ID. Requires a non-empty `planId` and non-negative finite amount. |

Payment records are held in a process-local map keyed by transaction ID. There is
currently no endpoint to retrieve a payment or reconcile its status, and the
intent handler does not verify plan membership, plan state, quote amount, or
payment method validity.

### Bookings — `/bookings`

All routes require a bearer token.

| Method and path | Request | Result |
|---|---|---|
| `GET /bookings` | — | All seeded and newly created bookings. |
| `GET /bookings/:reference` | — | Booking by reference, or `404`. |
| `POST /bookings` | At minimum `{ "planId": string }`; optional booking fields and `members`; optional `Idempotency-Key` | Creates a confirmed simulated booking with a `GTH-*` reference. If a matching plan exists, marks it confirmed and broadcasts `booking.confirmed`. Also broadcasts an analytics update. |
| `PATCH /bookings/:reference/addon` | Optional `{ "dinnerAddonAdded": boolean }` | Sets the add-on flag; when omitted, toggles it. Broadcasts analytics update. |

The booking body may include `planTitle`, `experienceId`, `experienceTitle`,
`venue`, `platform`, `dateLabel`, `imageUrl`, `amountPaid`,
`paymentMethodLabel`, and `members`. Defaults are supplied for omitted fields.
The booking endpoint currently does not require or verify a successful payment
intent; `simulatedPayment` is always set to `true`. Listing and lookup are not
restricted to bookings owned by the authenticated user.

### Admin analytics — `/admin`

| Method and path | Auth | Query | Result |
|---|---|---|---|
| `GET /admin/analytics` | Bearer + `role === "admin"` | `range=7d`, `30d`, or `90d` (defaults to `30d`; unknown values fall back to `30d`) | Seeded analytics figures plus process-local live action deltas. |

Analytics are a demo snapshot, not computed from a persistent event warehouse.
Some totals are fixed seeded baseline values and live deltas reset when the
server restarts or `/demo/reset` is called.

## Realtime WebSocket protocol

The WebSocket server shares the HTTP server and listens at `/ws`:

```text
ws://localhost:8080/ws
```

Clients subscribe/unsubscribe using JSON frames:

```json
{ "action": "subscribe", "channel": "plan:saturday-night-out" }
{ "action": "unsubscribe", "channel": "plan:saturday-night-out" }
```

Channel names are trimmed and lowercased on the server. A broadcast received by
a subscribed client has this shape:

```json
{
  "channel": "plan:saturday-night-out",
  "event": "vote.updated",
  "payload": {},
  "timestamp": "2026-12-20T15:00:00.000Z"
}
```

Implemented channel patterns and events include:

| Channel | Events emitted by current routes |
|---|---|
| `plan:<planId>` | `plan.updated`, `vote.updated`, `rsvp.updated`, `chat.message`, `booking.confirmed` |
| `presence:<neighborhood>` | `presence.changed` |
| `analytics:admin` | `analytics.updated` |

Broadcast delivery is best-effort and only reaches currently connected clients
subscribed to the exact normalized channel. There is no replay, durable event
log, acknowledgement, heartbeat policy, or server-side authentication/
authorization for WebSocket connections.

> **Security warning:** the current WebSocket handler also accepts arbitrary
> client-originated `{ "channel": "...", "event": "...", "payload": ... }`
> envelopes and relays them through `broadcast()`. This is intended only for
> demo/test compatibility. Remove or strictly authorize this behavior before
> deployment; otherwise a connected client can forge events for other clients.

## Data model and persistence

### Seed data

`src/data/store.js` seeds demo users and helper data (friends, payment methods,
preferences, saved IDs), and reads locations, experiences, activities, and plans
from `src/data/fixtures.json`. The fixture file is generated from frontend mock
data by `generate-seed.cjs`.

Keep frontend and backend seed shapes aligned when editing the demo catalog. To
regenerate the fixtures, run from the **workspace root**:

```bash
node server/generate-seed.cjs
```

Review the resulting JSON diff before committing it.

### Mutable state

Current mutable state is held in JavaScript arrays and maps inside `store.js`:

- Plans and bookings are arrays updated through upsert functions.
- Sessions, idempotency responses, presence, preferences, saved IDs, and
  simulated payments are maps.
- Analytics tracks some in-process event counts and interventions.
- Read helpers generally return structured clones to avoid accidental mutation.

There is no SQL/NoSQL database, migration mechanism, transaction boundary,
locking strategy, or durable event store. All changes disappear on process
restart. Running multiple server processes would create independent stores.

`POST /api/v1/demo/reset` rebuilds plans, bookings, presence, preferences, saved
IDs, payment records, idempotency entries, and live analytics deltas from
fixtures and baseline data. It does not invalidate active sessions, recreate
users, regenerate fixtures, or represent a database reset.

### Core records

The records are plain JavaScript objects with no runtime schema enforcement:

- **User:** `id`, `name`, `email`, `role`, avatar fields, `neighborhood`, `city`,
  and `vibes`.
- **Experience:** catalog item with platform/category, venue, neighborhood,
  schedule labels, price, match score, image path, and interested friend IDs.
- **Plan:** ID/title/date/time/budget/status, primary/winning experience,
  participants, vote options, messages, invite URL, and timestamps.
- **Participant:** `friendId`, name/avatar, RSVP state, and optional `isHost`.
- **Vote option:** ID, experience/venue labels, per-person price, match score,
  and voter IDs.
- **Message:** ID, sender identity/avatar, text, and display timestamp.
- **Booking:** reference, plan/experience/venue details, amount paid, member
  records, status, simulated-payment marker, and creation timestamp.
- **Payment:** ID/transaction ID, plan/user IDs, amount/currency/method, status,
  simulated marker, and paid timestamp.
- **Presence/preferences/saved IDs:** per-user map values created lazily with
  defaults.

Use the frontend types as context, but do not assume the API has full validation
or exact compatibility with every type. Compare route serialization and
`src/types/` before changing payload shapes.

## Typical end-to-end flow

1. List personas with `GET /auth/demo-users`.
2. Start a session with `POST /auth/session`; keep the returned token client-side
   and send it as a bearer token.
3. Load experiences from `GET /discovery/experiences` and create a plan with
   `POST /plans` plus an idempotency key.
4. Participants update RSVP with `PATCH /plans/:planId/rsvp`, vote with
   `POST /plans/:planId/votes`, and chat with
   `POST /plans/:planId/messages`.
5. Subscribe to `plan:<planId>` to receive best-effort updates.
6. Lock the selected option using `POST /plans/:planId/lock`.
7. Obtain a price estimate from `POST /payments/quote`, then create a simulated
   intent with `POST /payments/intent`.
8. Create a booking using `POST /bookings`; the backend changes a matching plan
   to `confirmed`.
9. Load the booking confirmation using `GET /bookings/:reference`.

This describes the available demo interactions, not a transactionally safe
checkout workflow. In particular, payment and booking are not atomically linked.

## Frontend integration

The frontend API client is `src/services/apiClient.ts` in the workspace root.
It:

- Uses `VITE_API_BASE_URL` (fallback: `http://localhost:8080/api/v1`).
- Attaches bearer tokens configured by the frontend auth service.
- Adds JSON headers and supports `Idempotency-Key`.
- Unwraps the `{ data }` success envelope.
- Converts error responses into a frontend `ApiError`.

The frontend WebSocket client is `src/services/realtimeClient.ts`; configure
`VITE_REALTIME_URL=ws://localhost:8080/ws` and use the `websocket` transport.
The frontend's proposed service contract is documented in
`../docs/API_CONTRACTS.md`. Check both the service adapters and this server
before changing request or response structures.

Example manual authenticated request (replace the token with a value from the
session response):

```bash
curl -sS http://localhost:8080/api/v1/plans \
  -H 'Authorization: Bearer <token>'
```

## Development workflow

When adding or changing an endpoint:

1. Confirm the request/response types used by the frontend in `../src/types/`
   and the calling service in `../src/services/`.
2. Implement route behavior in the appropriate `src/routes/*.js` module.
3. Put shared state operations in `src/data/store.js`; do not mutate fixture
   objects directly.
4. Apply authentication explicitly. Public routes should remain intentionally
   public; all user-specific data and state changes should normally require
   authorization.
5. Validate inputs and return the standard `fail()` envelope for expected
   client errors.
6. Broadcast an event only when its payload and audience are well-defined.
7. Add a focused assertion to `probe.cjs` or create a real automated test.
8. Update this document and, when frontend contracts change, update
   `../docs/API_CONTRACTS.md` and the frontend service/types together.

### Testing status

- `node probe.cjs`: available manual integration probe, including auth,
  discovery, user state, plans, simulated checkout, bookings, reset, and several
  WebSocket event checks.
- `npm test`: currently a placeholder, not a passing test suite.
- No lint, typecheck, or build command is defined for the backend package.

Do not treat a successful frontend build as proof that backend routes or data
contracts work. Validate HTTP behavior and realtime behavior separately.

## Current limitations and production readiness

Before using this backend beyond a local demo, address at least the following:

### Persistence and consistency

- Replace process-local maps/arrays with a durable database and migrations.
- Add transaction boundaries for payment/booking/plan state transitions.
- Define concurrency behavior for votes, RSVPs, idempotency keys, and bookings.
- Add retention/expiry for sessions, idempotency records, chat, and presence.

### Authentication and authorization

- Replace selectable public demo users with a real identity provider and
  securely managed, expiring sessions/tokens.
- Authorize every resource by membership/ownership, not just by token presence.
- Protect or remove the unauthenticated `/demo/reset` endpoint.
- Authenticate WebSocket connections and authorize channel subscriptions.
- Remove the client-originated WebSocket event relay.
- Add rate limits and abuse protection, especially for session creation,
  messages, payment intents, and reset operations.

### Input and API safety

- Add schemas for request bodies, query parameters, identifiers, lengths, and
  allowed fields; reject invalid or unexpected values consistently.
- Enforce body-size limits and safe handling of malformed JSON.
- Validate that experiences, participants, winner options, payment methods,
  plans, and bookings exist and are valid for the requested operation.
- Add a centralized error handler, consistent error timestamps, field-level
  validation details, and safe production error messages.
- Configure CORS to allow only expected frontend origins.
- Add secure HTTP headers, TLS at the deployment edge, request logging, metrics,
  tracing, and health/readiness checks.

### Payments and bookings

- Replace simulated intents with a payment provider's server-side integration.
- Never collect or store card numbers, CVVs, UPI PINs, or payment credentials in
  this service.
- Verify provider webhooks/signatures and reconcile payment state server-side.
- Make booking creation depend on a verified successful payment and prevent
  duplicate charges/bookings.
- Calculate totals from trusted server-side prices, not client-supplied amounts.

### Realtime and operations

- Add authenticated subscriptions, channel ownership checks, message validation,
  heartbeats, backpressure handling, and graceful shutdown.
- Use a shared pub/sub or message broker when deploying multiple API instances.
- Add deployment configuration, environment validation, structured logging,
  monitoring/alerts, backups, and operational documentation.
- Declare and verify a supported Node version in `package.json`/tooling and add
  CI for tests, linting, and dependency auditing.

The server's present behavior should be considered **demo-only until these
controls are designed, implemented, and independently validated**.
