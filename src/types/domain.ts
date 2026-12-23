/**
 * Canonical Gather domain models for backend integration.
 * Keep REST DTOs and real-time payloads aligned with these interfaces.
 */

import type {
  AdminAnalyticsSnapshot,
  AnalyticsDateRange,
} from './analytics';
import type {
  BookingRecord,
  PaymentMethodId,
  PaymentResult,
  PrivacyPreferences,
} from './booking';
import type {
  Experience,
  ExperienceCategory,
  ExperiencePlatform,
  Friend,
  FriendStatus,
  Plan,
  PlanChatMessage,
  PlanParticipant,
  PlanVoteOption,
  RsvpStatus,
  TimeWindow,
} from './index';

export type UserRole = 'customer' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  avatarUrl: string;
  label?: string;
  neighborhood: string;
  city: string;
  vibes: string[];
  role: UserRole;
  createdAt?: string;
}

export type { Friend };

export interface Presence {
  userId: string;
  status: FriendStatus;
  availableTonight: boolean;
  neighborhood: string;
  note?: string;
  expiresAt?: string;
  updatedAt: string;
}

export type { Experience };

export interface ProviderExperienceMetadata {
  source?: 'LOCAL' | 'DINEOUT' | 'SCENES';
  externalId?: string;
  lastFetchedAt?: string;
  providerMetadata?: Record<string, unknown>;
}

export interface Restaurant extends Experience {
  platform: 'Dineout';
  category: 'dining';
  cuisines: string[];
  dineoutOfferPercent?: number;
  supportsTableHold: boolean;
}

export interface Event extends Experience {
  platform: 'Scenes';
  category: Exclude<ExperienceCategory, 'dining'>;
  performer?: string;
  venueCapacity?: number;
  seatsRemaining?: number;
  coverRedeemable?: boolean;
}

export type SharedPlan = Plan;

export type Participant = PlanParticipant;

export interface RSVP {
  planId: string;
  userId: string;
  status: RsvpStatus;
  updatedAt: string;
}

export interface Vote {
  id: string;
  planId: string;
  optionId: string;
  userId: string;
  createdAt: string;
}

export type ChatMessage = PlanChatMessage;

export type Booking = BookingRecord;

export interface Payment {
  id: string;
  transactionId: string;
  planId: string;
  userId: string;
  amount: number;
  currency: 'INR';
  methodId: PaymentMethodId;
  status: 'pending' | 'succeeded' | 'failed';
  simulated: boolean;
  paidAt?: string;
  idempotencyKey?: string;
}

export type Analytics = AdminAnalyticsSnapshot;

/* ---------- API Envelopes & Shared Query Shapes ---------- */

export interface ApiEnvelope<T> {
  data: T;
  requestId?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  requestId?: string;
}

export interface ExperienceQueryParams {
  q?: string;
  platform?: 'all' | ExperiencePlatform;
  budget?: 'all' | 'under500' | '500to800' | 'over800';
  timeWindow?: 'all' | TimeWindow;
  neighborhood?: string;
  page?: number;
  pageSize?: number;
}

export interface UpdatePresenceRequest {
  availableTonight: boolean;
  status: FriendStatus;
  neighborhood?: string;
  note?: string;
  autoExpireHours?: PrivacyPreferences['autoExpireHours'];
}

export interface CreateVoteRequest {
  planId: string;
  optionId: string;
  userId: string;
}

export interface SendMessageRequest {
  planId: string;
  text: string;
  clientMessageId?: string;
}

export interface AnalyticsQueryParams {
  range: AnalyticsDateRange;
}

export type { PaymentResult, PlanVoteOption, RsvpStatus, PrivacyPreferences };
