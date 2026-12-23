# Gather — Social Dining & Events Platform

Unified **React + TypeScript + Vite** frontend for **Gather**, a social dining and events planning platform inspired by Swiggy Dineout & Scenes. Includes the integrated **Stitch AI landing page**, full consumer planning flow, and **Business Intelligence admin dashboard**.

All original HTML reference folders remain untouched at the repository root.

---

## Quick Setup

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

Optional environment config (defaults to local mock services with no backend required):

```bash
cp .env.example .env.local
```

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server |
| `npm run typecheck` | Run TypeScript checks (`tsc --noEmit`) |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm test` | Run automated domain, validation & flow tests (`node:test`) |

---

## 90-Second Hackathon Demo Script

1. **Landing (`/` — 15s):** Open Gather's public landing page. Scroll past the hero preview and floating status cards, bookmark an experience in *Find your kind of night*, and click **Explore Gather** (or **Discover Bengaluru**).
2. **Explore (`/explore` — 15s):** Filter by **Dineout** / **Scenes**, adjust **Budget** or **Time**, search for *Indie Live Music Night*, and click **Create plan**.
3. **Create Shared Plan (`/plans/new` — 15s):** Set plan name, date/time, and budget range slider. Select friends from the list, copy the invite link, and click **Launch plan room**.
4. **Plan Room (`/plans/:id` — 20s):** Toggle **Your RSVP** (`Going` / `Maybe` / `Pending` / `Declined`), vote in **Group vote · Where to go?**, send a chat message, invite another friend, then click **Confirm winner & book**.
5. **Group Checkout (`/checkout/:planId` — 10s):** Highlight *"Your share only — no fronting the full bill"* and the **Simulated demo payment** badge. Pick a sandbox method and click **Pay & lock spot (Demo)**.
6. **Confirmation (`/bookings/:id` — 10s):** Show the booking reference (`#GTH-XXXX`), demo QR pass, and **Add dinner to plan** Dineout cross-sell toggle.
7. **Profile & BI (`/profile` → `/admin/analytics` — 5s):** Confirm the new booking appears in **Past bookings** and bookmarked items appear in **Saved**. Briefly open `/admin/analytics` to show conversion funnel & simulated GBV lift.

> **Tip:** To reset demo state between judge pitches, open **Profile → Presence & privacy settings → Reset Demo**.

---

## Routes

### Public Entry (`PublicLayout` — no app nav or bottom nav)

| Route | Screen | Description |
|-------|--------|-------------|
| `/` | Landing Page | Stitch AI marketing page with interactive previews, bookmarks & CTAs |
| `*` | 404 Not Found | Helpful fallback linking to `/`, `/home`, and `/explore` |

### Consumer App (`AppLayout` — header + mobile bottom nav)

| Route | Screen | Description |
|-------|--------|-------------|
| `/home` | Home / Discover | Location picker, friends free tonight, active plans, activity feed, recommended picks |
| `/explore` | Explore | Search (`?q=`), city filter (`?city=Bengaluru`), All / Dineout / Scenes, budget & time |
| `/plans/new` | Create Shared Plan | Selected experience (`?experience=`), validation, date/time, budget slider, friends, invite link |
| `/plans/:planId` | Plan Room | Momentum nudge, RSVP states, venue voting, live chat, invite modal |
| `/checkout/:planId` | Group Checkout | Individual share breakdown, paid/pending tracker, simulated payment (`?plan=` also supported) |
| `/bookings/:id` | Booking Confirmation | Success state, reference, demo QR code, Dineout cross-sell, share action (`/booking/confirmed` also supported) |
| `/profile` | Profile & Loop | Availability toggle, upcoming plans, past bookings, saved spots, friends, privacy + **Reset Demo** |
| `/design-system` | UI Kit Showcase | Interactive preview of all 21 reusable design system components |

### Admin BI (`AdminLayout` — separate header + responsive sidebar)

| Route | Screen | Description |
|-------|--------|-------------|
| `/admin/analytics` | Admin Analytics | KPIs, conversion funnel, Dineout vs Scenes donut, momentum interventions, recent outcomes, date filter |

---

## Folder Structure

```text
src/
  assets/          # Optimized JPEG assets (91% smaller than raw PNGs) + typed barrel export
  components/      # 21 reusable UI primitives + landing/ (10 sections) + analytics/ (charts/tables)
  context/         # LocationContext & DemoRoleContext (mock RBAC for demo only)
  hooks/           # useAvailability, useMediaQuery, usePlanRoom (realtime-subscribed)
  layouts/         # PublicLayout, AppLayout & AdminLayout
  mocks/           # Typed mock experiences, locations, friends, seeded plans, analytics
  pages/           # LandingPage + 8 app screens + DesignSystemPage + NotFoundPage
  routes/          # Route path constants, URL builders, and React Router config
  services/        # API client, realtime client, contracts, storage adapters, 8 mock services + savedExperiencesService
  styles/          # tokens.css, reset, global, layout, components, screens, planning, customer, analytics, landing.css (scoped)
  types/           # Domain models (User, Friend, Presence, Experience, Restaurant, Event, SharedPlan, Participant, RSVP, Vote, ChatMessage, Booking, Payment, Analytics)
  utils/           # cn, validation, idempotency/submissionGuard
docs/
  API_CONTRACTS.md # Proposed REST endpoints, headers, error envelope, WebSocket/SSE schemas
tests/
  domain.test.mjs  # End-to-end flow & utility tests (Node built-in test runner)
```

---

## Demo Users, Roles & Persistence

No real login or credentials are required during the demo.

- **Default user:** `Aarav Sharma` (`aarav.demo@gather.local`, role: `admin`)
- **Alternate demo user:** `Ananya Rao` (`ananya.demo@gather.local`, role: `customer`)
- Switch roles using the **Role** pill inside `/admin/analytics` to test the mock unauthorized/forbidden guard UI.

All demo state persists in `localStorage` and resets via **Profile → Presence & privacy settings → Reset Demo**:
- `gather.demo.plans.v1` — Shared plans, participants, RSVPs, votes, and chat
- `gather.demo.bookings.v1` — Past and newly confirmed demo bookings + dinner add-on
- `gather.demo.saved.v1` — Bookmarked experiences synced between Landing and Profile
- `gather.demo.privacy.v1` — Presence visibility and auto-expire preferences
- `BroadcastChannel('gather.realtime.v1')` — Cross-tab live sync for Plan Room updates

---

## Backend Integration Instructions

1. Configure `.env.local`:
   ```env
   VITE_API_BASE_URL=https://api.your-domain.com/api/v1
   VITE_REALTIME_URL=wss://api.your-domain.com/ws
   VITE_REALTIME_TRANSPORT=websocket
   VITE_USE_MOCK_SERVICES=false
   ```
2. Replace mock internals inside each service module (contracts in `src/services/contracts.ts`):
   `authService`, `userService`, `discoveryService`, `planService`, `chatService`, `bookingService`, `paymentService`, `analyticsService`, and `savedExperiencesService`.
3. Route all HTTP calls through `apiClient` (`src/services/apiClient.ts`) for `Authorization: Bearer`, `Idempotency-Key`, timeouts, `{ data }` unwrapping, and typed `ApiError` handling.
4. Full endpoint specs live in [`docs/API_CONTRACTS.md`](docs/API_CONTRACTS.md).

---

## Current Limitations

- **Simulated payments & QR passes:** No real payment credentials or charges are processed; passes are demo SVGs (`#GTH-XXXX`).
- **Mock auth & role check:** Admin analytics gating is client-side only; real RBAC must be enforced server-side.
- **Browser-local persistence:** Demo state uses `localStorage` with no shared backend database.
- **Single-city mock catalog:** Discovery listings cover 8 Bengaluru venues across Dineout and Scenes.
- **Design reference folders:** Original Stitch HTML files remain at the project root for reference (not bundled into `dist/`).
# Swiggy-2gather
