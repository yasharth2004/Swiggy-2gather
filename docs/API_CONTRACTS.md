# Gather — Proposed REST API & Real-Time Contracts

This document specifies the backend contract expected by the Gather React frontend when switching from mock services (`VITE_USE_MOCK_SERVICES=true`) to a live backend (`VITE_API_BASE_URL`).

## Base Configuration

| Variable | Example | Purpose |
|----------|---------|---------|
| `VITE_API_BASE_URL` | `https://api.gather.app/api/v1` | REST API base URL used by `src/services/apiClient.ts` |
| `VITE_REALTIME_URL` | `wss://api.gather.app/ws` | WebSocket or SSE endpoint used by `src/services/realtimeClient.ts` |
| `VITE_REALTIME_TRANSPORT` | `mock` \| `websocket` \| `sse` | Selects live update transport |
| `VITE_USE_MOCK_SERVICES` | `true` \| `false` | Toggles local mock adapters |

## Standard Headers & Envelopes

- **Auth:** `Authorization: Bearer <accessToken>`
- **Idempotency (all mutating create/pay endpoints):** `Idempotency-Key: <uuid>`
- **Success envelope:** `{ "data": <T>, "requestId": "req_123", "timestamp": "2026-12-19T11:30:00Z" }`
- **Error envelope:**
  ```json
  {
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Plan name must be at least 3 characters.",
      "fieldErrors": { "title": "Plan name must be at least 3 characters." },
      "requestId": "req_123"
    }
  }
  ```

Standard HTTP statuses handled by `ApiClient`: `400/422` (validation), `401/403` (unauthorized/forbidden), `408` (timeout), `409` (conflict/duplicate), `0` (network error).

---

## REST Endpoints

### 1. Auth (`authService`)

| Method | Path | Auth | Request | Response (`data`) |
|--------|------|------|---------|-------------------|
| `POST` | `/auth/session` | Public | `{ email, password }` or OTP/SSO | `{ user: User, accessToken: string }` |
| `GET` | `/auth/me` | Bearer | — | `User` |
| `POST` | `/auth/logout` | Bearer | — | `{ ok: true }` |

### 2. Users, Friends & Presence (`userService`)

| Method | Path | Auth | Request | Response (`data`) |
|--------|------|------|---------|-------------------|
| `GET` | `/users/me` | Bearer | — | `User` |
| `GET` | `/users/me/friends` | Bearer | — | `Friend[]` |
| `GET` | `/users/me/presence` | Bearer | — | `Presence` |
| `PATCH` | `/users/me/presence` | Bearer | `UpdatePresenceRequest` | `Presence` |
| `GET` | `/users/me/preferences` | Bearer | — | `PrivacyPreferences` |
| `PATCH` | `/users/me/preferences` | Bearer | `Partial<PrivacyPreferences>` | `PrivacyPreferences` |

### 3. Discovery (`discoveryService`)

| Method | Path | Auth | Query / Request | Response (`data`) |
|--------|------|------|-----------------|-------------------|
| `GET` | `/discovery/locations` | Public | — | `CityLocation[]` |
| `GET` | `/discovery/home` | Bearer | `?locationId=indiranagar` | `HomeFeedPayload` |
| `GET` | `/discovery/experiences` | Public/Bearer | `ExperienceQueryParams` (`q`, `platform`, `budget`, `timeWindow`, `neighborhood`, `page`, `pageSize`) | `PaginatedResponse<Experience>` |
| `GET` | `/discovery/experiences/:id` | Public/Bearer | — | `Experience` |

### 4. Shared Plans, RSVP & Voting (`planService`)

| Method | Path | Auth | Request | Response (`data`) |
|--------|------|------|---------|-------------------|
| `GET` | `/plans` | Bearer | — | `SharedPlan[]` |
| `GET` | `/plans/:planId` | Bearer | — | `SharedPlan` |
| `POST` | `/plans` | Bearer + `Idempotency-Key` | `CreatePlanDraft` | `SharedPlan` |
| `POST` | `/plans/:planId/votes` | Bearer | `{ optionId: string }` | `SharedPlan` |
| `PATCH` | `/plans/:planId/rsvp` | Bearer | `{ status: RsvpStatus }` | `SharedPlan` |
| `POST` | `/plans/:planId/invites` | Bearer | `{ friendIds: string[] }` | `SharedPlan` |
| `POST` | `/plans/:planId/lock` | Bearer | `{ winnerOptionId?: string }` | `SharedPlan` |

### 5. Plan Chat (`chatService`)

| Method | Path | Auth | Request | Response (`data`) |
|--------|------|------|---------|-------------------|
| `GET` | `/plans/:planId/messages` | Bearer | `?cursor=...&limit=50` | `ChatMessage[]` |
| `POST` | `/plans/:planId/messages` | Bearer + `Idempotency-Key` | `{ text: string, clientMessageId?: string }` | `ChatMessage` |

### 6. Payments (`paymentService`)

| Method | Path | Auth | Request | Response (`data`) |
|--------|------|------|---------|-------------------|
| `GET` | `/payments/methods` | Bearer | — | `PaymentMethodOption[]` |
| `POST` | `/payments/quote` | Bearer | `{ planId, basePrice, groupSize }` | `ShareBreakdown` |
| `POST` | `/payments/intent` | Bearer + `Idempotency-Key` | `{ planId, amount, methodId }` | `Payment` |

> Never handle raw card PAN/CVV or UPI PINs inside the React client — delegate to a PCI-compliant gateway SDK.

### 7. Bookings (`bookingService`)

| Method | Path | Auth | Request | Response (`data`) |
|--------|------|------|---------|-------------------|
| `GET` | `/bookings` | Bearer | — | `Booking[]` |
| `GET` | `/bookings/:reference` | Bearer | — | `Booking` |
| `POST` | `/bookings` | Bearer + `Idempotency-Key` | `{ planId, paymentTransactionId }` | `Booking` |
| `PATCH` | `/bookings/:reference/addon` | Bearer | `{ dinnerAddonAdded: boolean }` | `Booking` |

### 8. Admin Analytics (`analyticsService`)

| Method | Path | Auth | Query | Response (`data`) |
|--------|------|------|-------|-------------------|
| `GET` | `/admin/analytics` | Bearer (`role: admin` enforced server-side) | `?range=7d\|30d\|90d` | `Analytics` (`AdminAnalyticsSnapshot`) |

---

## Real-Time Channel & Event Schema

Channels:
- `plan:<planId>` — live room updates
- `presence:<neighborhood>` — friend availability changes

Envelope:
```json
{
  "channel": "plan:saturday-night-out",
  "event": "vote.updated",
  "payload": { "...": "updated entity" },
  "timestamp": "2026-12-19T11:30:00Z"
}
```

Supported events: `plan.updated`, `rsvp.updated`, `vote.updated`, `chat.message`, `booking.confirmed`, `presence.changed`.

## Type Definitions Source

All domain types and request/response DTOs live in:
- `src/types/index.ts`
- `src/types/domain.ts`
- `src/types/booking.ts`
- `src/types/analytics.ts`
