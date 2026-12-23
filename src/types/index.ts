export type NavTabId = 'home' | 'explore' | 'plans' | 'profile';

export type FriendStatus = 'available' | 'busy' | 'pending';

export interface Friend {
  id: string;
  name: string;
  vibe: string;
  avatarUrl: string;
  availableTonight: boolean;
  status?: FriendStatus;
  subtitle?: string;
}

export type ExperiencePlatform = 'Dineout' | 'Scenes';
export type ExperienceCategory = 'dining' | 'music' | 'comedy' | 'nightlife';
export type TimeWindow = 'tonight' | 'tomorrow' | 'weekend';
export type BudgetFilter = 'all' | 'under500' | '500to800' | 'over800';

export interface Experience {
  id: string;
  title: string;
  venue: string;
  neighborhood: string;
  cuisineOrGenre: string;
  category: ExperienceCategory;
  platform: ExperiencePlatform;
  dateLabel: string;
  timeWindow: TimeWindow;
  distanceKm: number;
  pricePerPerson: number;
  rating: number;
  matchPercent: number;
  imageUrl: string;
  timeSlots: string[];
  availabilityLabel: string;
  urgencyNote?: string;
  interestedFriendIds: string[];
}

export interface ActivityItem {
  id: string;
  actorNames: string;
  actionText: string;
  experienceId: string;
  experienceTitle: string;
  venueName: string;
  timeAgo: string;
  friendIds: string[];
}

export interface CityLocation {
  id: string;
  label: string;
  neighborhood: string;
  city: string;
  freeFriendsCount: number;
}

export type RsvpStatus = 'going' | 'maybe' | 'pending' | 'declined';

export interface PlanParticipant {
  friendId: string;
  name: string;
  avatarUrl: string;
  rsvp: RsvpStatus;
  isHost?: boolean;
}

export interface PlanVoteOption {
  id: string;
  experienceId: string;
  title: string;
  venue: string;
  pricePerPerson: number;
  matchPercent: number;
  voterIds: string[];
}

export interface PlanChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string;
  text: string;
  timestamp: string;
  isSystem?: boolean;
}

export interface Plan {
  id: string;
  title: string;
  date: string;
  time: string;
  dateLabel: string;
  budgetMin: number;
  budgetMax: number;
  status: 'voting' | 'checkout' | 'confirmed';
  statusLabel?: string;
  primaryExperienceId: string;
  participants: PlanParticipant[];
  voteOptions: PlanVoteOption[];
  messages: PlanChatMessage[];
  inviteUrl: string;
  winnerOptionId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePlanDraft {
  title: string;
  date: string;
  time: string;
  budgetMin: number;
  budgetMax: number;
  selectedExperience: Experience;
  invitedFriendIds: string[];
}

export interface PlanSummary {
  id: string;
  title: string;
  status: 'voting' | 'checkout' | 'confirmed';
  statusLabel?: string;
  dateLabel: string;
  venue?: string;
  participantIds: string[];
  voteCount: number;
  totalMembers: number;
  highlight?: string;
}

export interface ScreenMeta {
  title: string;
  subtitle: string;
  route: string;
  badge: string;
  desktopRef: string;
  mobileRef: string;
  plannedSections: string[];
  nextLinks?: Array<{ label: string; to: string }>;
}

export interface AnalyticsSummary {
  gbvFormatted: string;
  conversionRate: string;
  activePlans: number;
  momentumInterventions: number;
}

export type {
  Analytics,
  AnalyticsQueryParams,
  ApiEnvelope,
  ApiErrorPayload,
  Booking,
  ChatMessage,
  CreateVoteRequest,
  Event,
  ExperienceQueryParams,
  PaginatedResponse,
  Participant,
  Payment,
  Presence,
  PrivacyPreferences,
  Restaurant,
  RSVP,
  SendMessageRequest,
  SharedPlan,
  UpdatePresenceRequest,
  User,
  UserRole,
  Vote,
} from './domain';
