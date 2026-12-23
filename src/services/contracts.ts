import type {
  AdminAnalyticsSnapshot,
  AnalyticsDateRange,
  AnalyticsRangeOption,
} from '@/types/analytics';
import type {
  BookingRecord,
  PaymentMethodOption,
  PaymentRequest,
  PaymentResult,
  PrivacyPreferences,
  ShareBreakdown,
} from '@/types/booking';
import type {
  ActivityItem,
  CityLocation,
  CreatePlanDraft,
  Experience,
  ExperienceQueryParams,
  Friend,
  Plan,
  PlanChatMessage,
  PlanSummary,
  Presence,
  RsvpStatus,
  UpdatePresenceRequest,
  User,
  UserRole,
} from '@/types';

export type AuthBackendStatus = 'live' | 'mock' | 'offline';

export interface AuthSession {
  user: User;
  accessToken: string;
  simulated: boolean;
}

export interface AuthService {
  getCurrentSession(): AuthSession | null;
  getCachedDemoUsers(): User[];
  getDemoUsers(): Promise<User[]>;
  getBackendStatus(): AuthBackendStatus;
  loginAsDemoUser(userId: string): Promise<AuthSession>;
  restoreSession(): Promise<AuthSession | null>;
  switchDemoUser(userId: string): AuthSession;
  switchRole(role: UserRole): AuthSession;
  signOut(): void;
}

export interface UserService {
  getCurrentUser(): Promise<User>;
  getFriends(): Promise<Friend[]>;
  getPresence(): Promise<Presence>;
  updatePresence(patch: UpdatePresenceRequest): Promise<Presence>;
  getPrivacyPreferences(): Promise<PrivacyPreferences>;
  savePrivacyPreferences(prefs: PrivacyPreferences): Promise<PrivacyPreferences>;
}

export interface HomeFeedPayload {
  location?: CityLocation;
  friends: Friend[];
  friendsFreeTonight?: Friend[];
  plans: PlanSummary[];
  activePlans?: PlanSummary[];
  activities: ActivityItem[];
  recommended: Experience[];
  suggestedExperiences?: Experience[];
}

export interface DiscoveryService {
  getLocations(): Promise<CityLocation[]>;
  getHomeFeed(
    locationIdOrOptions?: string | { locationId?: string; simulateError?: boolean },
    options?: { simulateError?: boolean }
  ): Promise<HomeFeedPayload>;
  getExperiences(
    query?: ExperienceQueryParams,
    options?: { simulateError?: boolean }
  ): Promise<Experience[]>;
  getExperienceById(experienceId: string): Promise<Experience | undefined>;
}

export interface MomentumAssessment {
  isStalled: boolean;
  signal: string;
  action: string | null;
  message: string;
  ctaLabel: string | null;
  alternatives?: Experience[];
}

export interface PlanService {
  listPlans(): Promise<Plan[]>;
  getPlanById(planId: string): Promise<Plan | undefined>;
  createPlan(draft: CreatePlanDraft, idempotencyKey?: string): Promise<Plan>;
  vote(planId: string, optionId: string, userId?: string): Promise<Plan | undefined>;
  changeRsvp(planId: string, rsvp: RsvpStatus, userId?: string): Promise<Plan | undefined>;
  sendMessage(planId: string, text: string, sender?: Friend): Promise<Plan | undefined>;
  inviteFriends(planId: string, friendsToAdd: Friend[]): Promise<Plan | undefined>;
  confirmForCheckout(planId: string, winnerOptionId?: string): Promise<Plan | undefined>;
  markPlanConfirmed(planId: string): Promise<Plan | undefined>;
  getMomentum(planId: string): Promise<MomentumAssessment | undefined>;
  nudgePlan(
    planId: string,
    params?: { targetUserId?: string; reason?: string }
  ): Promise<{ nudged: boolean; targetUserId: string | null; timestamp: string }>;
  resetDemoPlans(): Promise<Plan[]>;
}

export interface ChatService {
  listMessages(planId: string, options?: { cursor?: string; limit?: number }): Promise<PlanChatMessage[]>;
  sendMessage(
    planId: string,
    text: string,
    sender?: Friend,
    idempotencyKey?: string
  ): Promise<PlanChatMessage | undefined>;
}

export interface BookingService {
  listBookings(): Promise<BookingRecord[]>;
  getBookingByReference(reference: string): Promise<BookingRecord | undefined>;
  createConfirmedBooking(
    params: {
      planId: string;
      planTitle: string;
      experienceId: string;
      experienceTitle: string;
      venue: string;
      platform: Experience['platform'];
      dateLabel: string;
      imageUrl: string;
      amountPaid: number;
      paymentMethodLabel: string;
      paymentTransactionId?: string;
      members: Array<Pick<Friend, 'id' | 'name' | 'avatarUrl'> & { paid: boolean }>;
    },
    idempotencyKey?: string
  ): Promise<BookingRecord>;
  toggleDinnerAddon(reference: string, dinnerAddonAdded?: boolean): Promise<BookingRecord | undefined>;
  resetDemoBookings(): Promise<BookingRecord[]>;
}

export interface PaymentService {
  getPaymentMethods(): PaymentMethodOption[];
  fetchPaymentMethods(): Promise<PaymentMethodOption[]>;
  calculateShare(basePrice: number, groupSize: number): ShareBreakdown;
  getQuote(params: {
    planId?: string;
    experienceId?: string;
    baseAmount?: number;
    groupSize?: number;
  }): Promise<ShareBreakdown>;
  processSimulatedPayment(
    request: PaymentRequest & { idempotencyKey?: string }
  ): Promise<PaymentResult>;
}

export interface AnalyticsService {
  getDateRangeOptions(): AnalyticsRangeOption[];
  getDashboardSnapshot(
    range: AnalyticsDateRange,
    options?: { role?: UserRole }
  ): Promise<AdminAnalyticsSnapshot>;
}
