const crypto = require('node:crypto');

const SEEDED_USERS = [
  {
    id: 'u-aarav',
    name: 'Aarav Sharma',
    email: 'aarav.demo@gather.local',
    role: 'admin',
    avatar: '/assets/avatar-aarav.jpg',
    avatarUrl: '/assets/avatar-aarav.jpg',
    label: 'Aarav — Admin (Host)',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    vibes: ['Live music', 'Affordable dining', 'Stand-up comedy', 'Rooftops'],
  },
  {
    id: 'u-ananya',
    name: 'Ananya Rao',
    email: 'ananya.demo@gather.local',
    role: 'customer',
    avatar: '/assets/avatar-ananya.jpg',
    avatarUrl: '/assets/avatar-ananya.jpg',
    label: 'Ananya — Member',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    vibes: ['Dinner', 'Cocktails', 'Acoustic sets'],
  },
  {
    id: 'u-rahul',
    name: 'Rahul Verma',
    email: 'rahul.demo@gather.local',
    role: 'customer',
    avatar: '/assets/avatar-rahul.jpg',
    avatarUrl: '/assets/avatar-rahul.jpg',
    label: 'Rahul — Member',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    vibes: ['Live indie', 'Craft beer', 'Rooftops'],
  },
  {
    id: 'u-kabir',
    name: 'Kabir Mehta',
    email: 'kabir.demo@gather.local',
    role: 'customer',
    avatar: '/assets/avatar-kabir.jpg',
    avatarUrl: '/assets/avatar-kabir.jpg',
    label: 'Kabir — Member',
    neighborhood: 'Koramangala',
    city: 'Bengaluru',
    vibes: ['Comedy', 'Brewpubs', 'Late-night eats'],
  },
  {
    id: 'u-sneha',
    name: 'Sneha Nair',
    email: 'sneha.demo@gather.local',
    role: 'customer',
    avatar: '/assets/avatar-sneha.jpg',
    avatarUrl: '/assets/avatar-sneha.jpg',
    label: 'Sneha — Member',
    neighborhood: 'HSR Layout',
    city: 'Bengaluru',
    vibes: ['Stand-up comedy', 'Acoustic sets', 'Tapas'],
  },
];

const SEEDED_LOCATIONS = [
  {
    id: 'indiranagar',
    label: 'Indiranagar, Bengaluru',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    freeFriendsCount: 4,
  },
  {
    id: 'koramangala',
    label: 'Koramangala, Bengaluru',
    neighborhood: 'Koramangala',
    city: 'Bengaluru',
    freeFriendsCount: 2,
  },
  {
    id: 'mg-road',
    label: 'MG Road, Bengaluru',
    neighborhood: 'MG Road',
    city: 'Bengaluru',
    freeFriendsCount: 3,
  },
  {
    id: 'hsr',
    label: 'HSR Layout, Bengaluru',
    neighborhood: 'HSR Layout',
    city: 'Bengaluru',
    freeFriendsCount: 1,
  },
];

const SEEDED_FRIENDS = [
  {
    id: 'u-rahul',
    name: 'Rahul',
    vibe: 'Music',
    avatarUrl: '/assets/avatar-rahul.jpg',
    availableTonight: true,
    status: 'available',
    subtitle: 'Free after 7 PM · Indiranagar',
  },
  {
    id: 'u-ananya',
    name: 'Ananya',
    vibe: 'Dinner',
    avatarUrl: '/assets/avatar-ananya.jpg',
    availableTonight: true,
    status: 'available',
    subtitle: 'Craving wood-fired pizza',
  },
  {
    id: 'u-kabir',
    name: 'Kabir',
    vibe: 'Free',
    avatarUrl: '/assets/avatar-kabir.jpg',
    availableTonight: true,
    status: 'pending',
    subtitle: 'Wrapping work around 7:30 PM',
  },
  {
    id: 'u-sneha',
    name: 'Sneha',
    vibe: 'Comedy',
    avatarUrl: '/assets/avatar-sneha.jpg',
    availableTonight: true,
    status: 'available',
    subtitle: 'Looking for stand-up sets',
  },
];

const SEEDED_EXPERIENCES = [
  {
    id: 'exp-indie-music',
    title: 'Indie Live Music Night',
    venue: 'Indiranagar Social',
    neighborhood: 'Indiranagar',
    cuisineOrGenre: 'Live indie bands & craft cocktails',
    category: 'music',
    platform: 'Scenes',
    dateLabel: 'Sat, 7:30 PM',
    timeWindow: 'tonight',
    distanceKm: 1.2,
    pricePerPerson: 499,
    rating: 4.7,
    matchPercent: 89,
    imageUrl: '/assets/venue-rooftop-live-music.jpg',
    timeSlots: ['7:30 PM', '8:30 PM', '9:30 PM'],
    availabilityLabel: 'Instant pass',
    interestedFriendIds: ['u-rahul', 'u-ananya', 'u-sneha'],
  },
  {
    id: 'exp-toit',
    title: 'Toit Brewpub · Indiranagar',
    venue: 'Toit Brewpub',
    neighborhood: 'Indiranagar',
    cuisineOrGenre: 'Craft beer & wood-fired pizza',
    category: 'dining',
    platform: 'Dineout',
    dateLabel: 'Tonight, 7:30 PM',
    timeWindow: 'tonight',
    distanceKm: 1.4,
    pricePerPerson: 600,
    rating: 4.6,
    matchPercent: 88,
    imageUrl: '/assets/venue-toit-brewpub.jpg',
    timeSlots: ['7:30 PM', '8:00 PM', '9:00 PM'],
    availabilityLabel: 'Tables open',
    interestedFriendIds: ['u-ananya', 'u-kabir'],
  },
  {
    id: 'exp-standup',
    title: 'Saturday Stand-up Special',
    venue: 'The Comedy Theatre',
    neighborhood: 'Koramangala',
    cuisineOrGenre: 'Stand-up comedy · Lineup show',
    category: 'comedy',
    platform: 'Scenes',
    dateLabel: 'Sat, 8:00 PM',
    timeWindow: 'tonight',
    distanceKm: 2.1,
    pricePerPerson: 399,
    rating: 4.8,
    matchPercent: 91,
    imageUrl: '/assets/venue-standup-comedy.jpg',
    timeSlots: ['8:00 PM', '10:00 PM'],
    availabilityLabel: 'Filling fast',
    urgencyNote: 'Few seats left',
    interestedFriendIds: ['u-rahul', 'u-kabir', 'u-sneha'],
  },
  {
    id: 'exp-courtyard',
    title: 'The Courtyard Bistro',
    venue: 'The Courtyard Bistro',
    neighborhood: 'Indiranagar',
    cuisineOrGenre: 'Mediterranean & tapas',
    category: 'dining',
    platform: 'Dineout',
    dateLabel: 'Tomorrow, 1:00 PM',
    timeWindow: 'tomorrow',
    distanceKm: 1.1,
    pricePerPerson: 550,
    rating: 4.5,
    matchPercent: 85,
    imageUrl: '/assets/venue-courtyard-bistro.jpg',
    timeSlots: ['12:30 PM', '1:00 PM', '2:00 PM'],
    availabilityLabel: '20% off Dineout',
    interestedFriendIds: ['u-ananya', 'u-sneha'],
  },
  {
    id: 'exp-byob-rooftop',
    title: 'Midnight Vinyl & Rooftop Bar',
    venue: 'Skydeck Lounge',
    neighborhood: 'MG Road',
    cuisineOrGenre: 'Nightlife · Vinyl DJ & small plates',
    category: 'nightlife',
    platform: 'Scenes',
    dateLabel: 'Tonight, 9:30 PM',
    timeWindow: 'tonight',
    distanceKm: 3.4,
    pricePerPerson: 950,
    rating: 4.6,
    matchPercent: 84,
    imageUrl: '/assets/venue-rooftop-live-music.jpg',
    timeSlots: ['9:30 PM', '10:30 PM'],
    availabilityLabel: 'Cover redeemable',
    urgencyNote: 'Guestlist closing',
    interestedFriendIds: ['u-rahul', 'u-kabir'],
  },
  {
    id: 'exp-truffle-spice',
    title: 'Bombay Brasserie Kitchen',
    venue: 'Bombay Brasserie',
    neighborhood: 'Indiranagar',
    cuisineOrGenre: 'Modern Indian & spiced cocktails',
    category: 'dining',
    platform: 'Dineout',
    dateLabel: 'Tomorrow, 8:00 PM',
    timeWindow: 'tomorrow',
    distanceKm: 0.9,
    pricePerPerson: 850,
    rating: 4.7,
    matchPercent: 90,
    imageUrl: '/assets/venue-rooftop-dining.jpg',
    timeSlots: ['7:00 PM', '8:00 PM', '9:15 PM'],
    availabilityLabel: 'Tables open',
    interestedFriendIds: ['u-ananya', 'u-rahul', 'u-kabir'],
  },
  {
    id: 'exp-acoustic-sunday',
    title: 'Sunday Acoustic Unplugged',
    venue: 'The Courtyard Stage',
    neighborhood: 'HSR Layout',
    cuisineOrGenre: 'Live acoustic duo & chai-tapas',
    category: 'music',
    platform: 'Scenes',
    dateLabel: 'Sun, 6:00 PM',
    timeWindow: 'weekend',
    distanceKm: 4.2,
    pricePerPerson: 449,
    rating: 4.6,
    matchPercent: 87,
    imageUrl: '/assets/venue-courtyard-bistro.jpg',
    timeSlots: ['6:00 PM', '7:30 PM'],
    availabilityLabel: 'Open seating',
    interestedFriendIds: ['u-sneha', 'u-ananya'],
  },
  {
    id: 'exp-open-mic',
    title: 'Late Night Crowd Work Comedy',
    venue: 'HSR Laugh Club',
    neighborhood: 'Koramangala',
    cuisineOrGenre: 'Comedy · Interactive crowd work',
    category: 'comedy',
    platform: 'Scenes',
    dateLabel: 'Sun, 9:00 PM',
    timeWindow: 'weekend',
    distanceKm: 2.8,
    pricePerPerson: 349,
    rating: 4.4,
    matchPercent: 82,
    imageUrl: '/assets/venue-standup-comedy.jpg',
    timeSlots: ['9:00 PM', '10:30 PM'],
    availabilityLabel: 'Seats available',
    interestedFriendIds: ['u-kabir', 'u-sneha'],
  },
];

const SEEDED_ACTIVITIES = [
  {
    id: 'act-1',
    actorNames: 'Rahul & 2 others',
    actionText: 'saved',
    experienceId: 'exp-indie-music',
    experienceTitle: 'Indie Live Music Night',
    venueName: 'Indiranagar Social',
    timeAgo: '14m ago',
    friendIds: ['u-rahul', 'u-kabir', 'u-sneha'],
  },
  {
    id: 'act-2',
    actorNames: 'Ananya & Kabir',
    actionText: 'shortlisted',
    experienceId: 'exp-toit',
    experienceTitle: 'Toit Brewpub · Indiranagar',
    venueName: '100 Feet Road',
    timeAgo: '48m ago',
    friendIds: ['u-ananya', 'u-kabir'],
  },
];

const PAYMENT_METHODS = [
  {
    id: 'upi-demo',
    label: 'UPI · Demo Sandbox',
    subtitle: 'Simulated Google Pay / PhonePe flow',
    badge: 'No real charge',
  },
  {
    id: 'card-demo',
    label: 'Card · Demo Sandbox',
    subtitle: 'Simulated debit or credit confirmation',
    badge: 'No card needed',
  },
  {
    id: 'wallet-demo',
    label: 'Swiggy Money · Demo',
    subtitle: 'Simulated wallet balance deduction',
    badge: 'Demo balance',
  },
];

const DEFAULT_PREFERENCES = {
  visibility: 'friends',
  autoExpireHours: 4,
  showActivityToFriends: true,
  allowNudges: true,
  showNearbyAvailability: true,
};

const DEFAULT_SAVED_IDS = ['exp-indie-music', 'exp-toit', 'exp-standup'];

function createSeedPlans() {
  const now = new Date().toISOString();
  return [
    {
      id: 'saturday-night-out',
      title: 'Saturday night out',
      date: '2026-12-19',
      time: '19:30',
      dateLabel: 'Sat, 19 Dec · 7:30 PM',
      budgetMin: 300,
      budgetMax: 650,
      status: 'voting',
      statusLabel: 'Voting ends in 2h',
      primaryExperienceId: 'exp-indie-music',
      participants: [
        {
          friendId: 'u-aarav',
          name: 'Aarav Sharma',
          avatarUrl: '/assets/avatar-aarav.jpg',
          rsvp: 'going',
          isHost: true,
        },
        {
          friendId: 'u-rahul',
          name: 'Rahul',
          avatarUrl: '/assets/avatar-rahul.jpg',
          rsvp: 'going',
        },
        {
          friendId: 'u-ananya',
          name: 'Ananya',
          avatarUrl: '/assets/avatar-ananya.jpg',
          rsvp: 'going',
        },
        {
          friendId: 'u-kabir',
          name: 'Kabir',
          avatarUrl: '/assets/avatar-kabir.jpg',
          rsvp: 'pending',
        },
        {
          friendId: 'u-sneha',
          name: 'Sneha',
          avatarUrl: '/assets/avatar-sneha.jpg',
          rsvp: 'maybe',
        },
      ],
      voteOptions: [
        {
          id: 'opt-indie-music',
          experienceId: 'exp-indie-music',
          title: 'Indie Live Music Night',
          venue: 'Indiranagar Social',
          pricePerPerson: 499,
          matchPercent: 89,
          voterIds: ['u-aarav', 'u-rahul', 'u-ananya'],
        },
        {
          id: 'opt-toit',
          experienceId: 'exp-toit',
          title: 'Toit Rooftop Bistro',
          venue: 'Toit Brewpub · Indiranagar',
          pricePerPerson: 600,
          matchPercent: 88,
          voterIds: ['u-kabir'],
        },
        {
          id: 'opt-standup',
          experienceId: 'exp-standup',
          title: 'Saturday Stand-up Special',
          venue: 'The Comedy Theatre',
          pricePerPerson: 399,
          matchPercent: 91,
          voterIds: ['u-sneha'],
        },
      ],
      messages: [
        {
          id: 'msg-seed-1',
          senderId: 'u-rahul',
          senderName: 'Rahul',
          senderAvatarUrl: '/assets/avatar-rahul.jpg',
          text: 'Should we grab dinner nearby before the music starts?',
          timestamp: '8:14 PM',
        },
        {
          id: 'msg-seed-2',
          senderId: 'u-aarav',
          senderName: 'Aarav Sharma',
          senderAvatarUrl: '/assets/avatar-aarav.jpg',
          text: "Yes! Let's lock the tickets first and add a Dineout spot.",
          timestamp: '8:16 PM',
        },
      ],
      inviteUrl: 'http://localhost:5173/plans/saturday-night-out',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'sunday-brunch',
      title: 'Sunday courtyard brunch',
      date: '2026-12-20',
      time: '13:00',
      dateLabel: 'Sun, 20 Dec · 1:00 PM',
      budgetMin: 400,
      budgetMax: 800,
      status: 'checkout',
      statusLabel: 'Payment open',
      primaryExperienceId: 'exp-courtyard',
      winnerOptionId: 'opt-courtyard',
      participants: [
        {
          friendId: 'u-aarav',
          name: 'Aarav Sharma',
          avatarUrl: '/assets/avatar-aarav.jpg',
          rsvp: 'going',
          isHost: true,
        },
        {
          friendId: 'u-ananya',
          name: 'Ananya',
          avatarUrl: '/assets/avatar-ananya.jpg',
          rsvp: 'going',
        },
        {
          friendId: 'u-sneha',
          name: 'Sneha',
          avatarUrl: '/assets/avatar-sneha.jpg',
          rsvp: 'going',
        },
      ],
      voteOptions: [
        {
          id: 'opt-courtyard',
          experienceId: 'exp-courtyard',
          title: 'The Courtyard Bistro',
          venue: 'Indiranagar',
          pricePerPerson: 550,
          matchPercent: 85,
          voterIds: ['u-aarav', 'u-ananya', 'u-sneha'],
        },
        {
          id: 'opt-acoustic',
          experienceId: 'exp-acoustic-sunday',
          title: 'Sunday Acoustic Unplugged',
          venue: 'The Courtyard Stage',
          pricePerPerson: 449,
          matchPercent: 87,
          voterIds: [],
        },
      ],
      messages: [
        {
          id: 'msg-brunch-1',
          senderId: 'u-ananya',
          senderName: 'Ananya',
          senderAvatarUrl: '/assets/avatar-ananya.jpg',
          text: 'Table reserved in the garden courtyard! Split pay is live.',
          timestamp: '10:02 AM',
        },
      ],
      inviteUrl: 'http://localhost:5173/plans/sunday-brunch',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function createSeedBookings() {
  return [
    {
      id: 'bk-past-1',
      reference: 'GTH-7314',
      planId: 'past-indiranagar-social',
      planTitle: 'Saturday night out · Indiranagar Social',
      experienceId: 'exp-indie-music',
      experienceTitle: 'Indie Live Music Night',
      venue: 'Indiranagar Social',
      platform: 'Scenes',
      dateLabel: '12 Dec · 7:30 PM',
      imageUrl: '/assets/venue-rooftop-live-music.jpg',
      amountPaid: 449,
      paymentMethodLabel: 'UPI · Demo Sandbox',
      paidCount: 4,
      totalSpots: 4,
      members: [
        { id: 'u-aarav', name: 'You', avatarUrl: '/assets/avatar-aarav.jpg', paid: true },
        { id: 'u-rahul', name: 'Rahul', avatarUrl: '/assets/avatar-rahul.jpg', paid: true },
        { id: 'u-ananya', name: 'Ananya', avatarUrl: '/assets/avatar-ananya.jpg', paid: true },
        { id: 'u-kabir', name: 'Kabir', avatarUrl: '/assets/avatar-kabir.jpg', paid: true },
      ],
      rating: 4.8,
      status: 'completed',
      dinnerAddonAdded: false,
      createdAt: '2026-12-12T14:00:00.000Z',
      simulatedPayment: true,
    },
  ];
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

const sessions = new Map();
const idempotencyCache = new Map();
const presenceByUserId = new Map();
const preferencesByUserId = new Map();
const savedByUserId = new Map();
const paymentsByTxnId = new Map();
let plans = [];
let bookings = [];
let liveInterventions = [];
let liveVoteEventCount = 0;
let seededPlanIds = new Set();
let seededBookingRefs = new Set();

function seedMutableState() {
  presenceByUserId.clear();
  preferencesByUserId.clear();
  savedByUserId.clear();
  idempotencyCache.clear();
  paymentsByTxnId.clear();

  const now = new Date().toISOString();
  for (const user of SEEDED_USERS) {
    presenceByUserId.set(user.id, {
      userId: user.id,
      status: 'available',
      availableTonight: true,
      neighborhood: user.neighborhood,
      note: 'Down for tonight',
      updatedAt: now,
    });
    preferencesByUserId.set(user.id, { ...DEFAULT_PREFERENCES });
    savedByUserId.set(user.id, [...DEFAULT_SAVED_IDS]);
  }

  plans = createSeedPlans();
  bookings = createSeedBookings();
  liveInterventions = [];
  liveVoteEventCount = 0;
  seededPlanIds = new Set(plans.map((p) => p.id));
  seededBookingRefs = new Set(bookings.map((b) => b.reference));
}

seedMutableState();

function resetDemoStore() {
  seedMutableState();
  return {
    plansCount: plans.length,
    bookingsCount: bookings.length,
    experiencesCount: SEEDED_EXPERIENCES.length,
  };
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatar: user.avatar,
    avatarUrl: user.avatarUrl,
    label: user.label,
    neighborhood: user.neighborhood,
    city: user.city,
    vibes: [...user.vibes],
  };
}

function listDemoUsers() {
  return SEEDED_USERS.map(toPublicUser);
}

function findUserById(userId) {
  return SEEDED_USERS.find((user) => user.id === userId) || null;
}

function createSession(userId) {
  const user = findUserById(userId);
  if (!user) return null;
  const token = `gth_${user.id}_${crypto.randomBytes(18).toString('hex')}`;
  sessions.set(token, user.id);
  return {
    token,
    user: toPublicUser(user),
  };
}

function getSessionUser(token) {
  if (!token) return null;
  const userId = sessions.get(token);
  if (!userId) return null;
  const user = findUserById(userId);
  return user ? toPublicUser(user) : null;
}

function deleteSession(token) {
  if (!token) return false;
  return sessions.delete(token);
}

function getIdempotent(scope, key) {
  if (!key) return null;
  return idempotencyCache.get(`${scope}:${key}`) || null;
}

function setIdempotent(scope, key, value) {
  if (!key) return;
  idempotencyCache.set(`${scope}:${key}`, clone(value));
}

function toPlanSummary(plan) {
  const winningOption =
    plan.voteOptions.find((opt) => opt.id === plan.winnerOptionId) ||
    [...plan.voteOptions].sort((a, b) => b.voterIds.length - a.voterIds.length)[0];
  const voteCount = plan.voteOptions.reduce((sum, opt) => sum + opt.voterIds.length, 0);
  return {
    id: plan.id,
    title: plan.title,
    status: plan.status,
    statusLabel: plan.statusLabel,
    dateLabel: plan.dateLabel,
    venue: winningOption ? winningOption.title : 'TBD',
    participantIds: plan.participants.map((p) => p.friendId),
    voteCount,
    totalMembers: plan.participants.length,
  };
}

function getFriends() {
  return clone(SEEDED_FRIENDS);
}

function getLocations() {
  return clone(SEEDED_LOCATIONS);
}

function getExperiences() {
  return clone(SEEDED_EXPERIENCES);
}

function getActivities() {
  return clone(SEEDED_ACTIVITIES);
}

function getPresence(userId) {
  if (!presenceByUserId.has(userId)) {
    const user = findUserById(userId);
    presenceByUserId.set(userId, {
      userId,
      status: 'available',
      availableTonight: true,
      neighborhood: user ? user.neighborhood : 'Indiranagar',
      note: 'Down for tonight',
      updatedAt: new Date().toISOString(),
    });
  }
  return clone(presenceByUserId.get(userId));
}

function updatePresence(userId, patch) {
  const current = getPresence(userId);
  const availableTonight =
    typeof patch.availableTonight === 'boolean' ? patch.availableTonight : current.availableTonight;
  const expiresAt = patch.autoExpireHours
    ? new Date(Date.now() + Number(patch.autoExpireHours) * 3_600_000).toISOString()
    : current.expiresAt;
  const next = {
    ...current,
    availableTonight,
    status: patch.status || (availableTonight ? 'available' : 'busy'),
    neighborhood: patch.neighborhood || current.neighborhood,
    note: patch.note || (availableTonight ? 'Down for tonight' : 'Busy tonight'),
    expiresAt,
    updatedAt: new Date().toISOString(),
  };
  presenceByUserId.set(userId, next);
  return clone(next);
}

function getPreferences(userId) {
  if (!preferencesByUserId.has(userId)) {
    preferencesByUserId.set(userId, { ...DEFAULT_PREFERENCES });
  }
  return clone(preferencesByUserId.get(userId));
}

function updatePreferences(userId, patch) {
  const current = getPreferences(userId);
  const next = {
    ...current,
    ...patch,
  };
  preferencesByUserId.set(userId, next);
  return clone(next);
}

function getSavedIds(userId) {
  if (!savedByUserId.has(userId)) {
    savedByUserId.set(userId, [...DEFAULT_SAVED_IDS]);
  }
  return [...savedByUserId.get(userId)];
}

function addSavedId(userId, experienceId) {
  const current = getSavedIds(userId);
  if (!current.includes(experienceId)) {
    current.unshift(experienceId);
    savedByUserId.set(userId, current);
  }
  return [...current];
}

function removeSavedId(userId, experienceId) {
  const next = getSavedIds(userId).filter((id) => id !== experienceId);
  savedByUserId.set(userId, next);
  return [...next];
}

function listPlans() {
  return clone(plans);
}

function getPlanById(planId) {
  const found = plans.find((p) => p.id === planId);
  return found ? clone(found) : null;
}

function upsertPlan(plan) {
  const idx = plans.findIndex((p) => p.id === plan.id);
  if (idx === -1) {
    plans.unshift(clone(plan));
  } else {
    plans[idx] = clone(plan);
  }
  return clone(plan);
}

function getPaymentMethods() {
  return clone(PAYMENT_METHODS);
}

function calculateShare(basePrice, groupSize) {
  const safeBase = Math.max(0, Number(basePrice) || 0);
  const safeSize = Math.max(1, Number(groupSize) || 1);
  const groupDiscount = safeSize >= 3 ? 50 : safeSize >= 2 ? 25 : 0;
  const convenienceFee = 0;
  const totalAmount = Math.max(0, safeBase - groupDiscount + convenienceFee);
  return {
    basePrice: safeBase,
    groupDiscount,
    convenienceFee,
    totalAmount,
  };
}

function savePayment(payment) {
  paymentsByTxnId.set(payment.transactionId, clone(payment));
  return clone(payment);
}

function listBookings() {
  return clone(bookings);
}

function getBookingByReference(reference) {
  const found = bookings.find((b) => b.reference === reference);
  return found ? clone(found) : null;
}

function upsertBooking(booking) {
  const idx = bookings.findIndex((b) => b.reference === booking.reference);
  if (idx === -1) {
    bookings.unshift(clone(booking));
  } else {
    bookings[idx] = clone(booking);
  }
  return clone(booking);
}

function recordLiveIntervention(entry) {
  liveInterventions.unshift({
    id: `int-live-${crypto.randomBytes(3).toString('hex')}`,
    planName: entry.planName || 'Shared plan',
    groupSize: Math.max(1, Number(entry.groupSize) || 1),
    detectedSignal: entry.detectedSignal || 'Host nudge triggered',
    recommendedAction: entry.recommendedAction || 'Contextual nudge sent',
    outcomeLabel: entry.outcomeLabel || 'Nudge sent · live',
    outcomeTone: entry.outcomeTone || 'amber',
  });
  if (liveInterventions.length > 20) {
    liveInterventions = liveInterventions.slice(0, 20);
  }
}

function recordLiveVoteEvent() {
  liveVoteEventCount += 1;
}

function formatInrCompact(amount) {
  const safe = Math.max(0, Number(amount) || 0);
  if (safe >= 100000) {
    return `₹${(safe / 100000).toFixed(2).replace(/\.00$/, '')}L`;
  }
  return `₹${Math.round(safe).toLocaleString('en-IN')}`;
}

function formatRelativeTime(isoString) {
  const diffMs = Date.now() - new Date(isoString).getTime();
  const mins = Math.max(0, Math.floor(diffMs / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function createAnalyticsSnapshot(range = '30d') {
  const validRange = ['7d', '30d', '90d'].includes(range) ? range : '30d';
  const labels = {
    '7d': 'Last 7 days',
    '30d': 'Last 30 days',
    '90d': 'Last 90 days',
  };
  const scale = validRange === '7d' ? 0.3 : validRange === '90d' ? 2.6 : 1;

  // Live deltas computed from actions performed during this server session
  const newPlans = plans.filter((p) => !seededPlanIds.has(p.id));
  const newBookings = bookings.filter((b) => !seededBookingRefs.has(b.reference));
  const livePlanCount = newPlans.length;
  const liveBookingCount = newBookings.length;
  const liveLockedPlans = plans.filter(
    (p) => !seededPlanIds.has(p.id) && (p.status === 'checkout' || p.status === 'confirmed')
  ).length;
  const liveDecidedCount = liveLockedPlans + liveVoteEventCount;
  const liveGbv = newBookings.reduce(
    (sum, b) => sum + (Number(b.amountPaid) || 0) * Math.max(1, Number(b.totalSpots) || 1),
    0
  );

  // Live Dineout / Scenes / Dual breakdown deltas
  const liveDual = newBookings.filter((b) => b.dinnerAddonAdded).length;
  const liveDineout = newBookings.filter(
    (b) => !b.dinnerAddonAdded && b.platform === 'Dineout'
  ).length;
  const liveScenes = newBookings.filter(
    (b) => !b.dinnerAddonAdded && b.platform === 'Scenes'
  ).length;

  // Baseline seeded figures + live session deltas
  const baseCreated = Math.round(460 * scale);
  const baseBooked = Math.round(331 * scale);
  const baseDiscovered = Math.round(1140 * scale);
  const baseDecided = Math.round(382 * scale);

  const created = baseCreated + livePlanCount;
  const booked = baseBooked + liveBookingCount;
  const discovered = baseDiscovered + livePlanCount;
  const decided = baseDecided + liveDecidedCount;

  const conversionPct = created > 0 ? Math.min(100, Math.round((booked / created) * 100)) : 72;
  const baseGbvAmount = validRange === '7d' ? 210000 : validRange === '90d' ? 1840000 : 720000;
  const totalGbvAmount = baseGbvAmount + liveGbv;
  const gbvCompact = `+₹${(totalGbvAmount / 100000).toFixed(liveGbv > 0 ? 2 : 1)}L`;
  const gbvHeadline = `+₹${(totalGbvAmount / 100000).toFixed(liveGbv > 0 ? 2 : 1)} Lakh`;

  const baseGroupTotal = 4.1 * baseCreated;
  const liveGroupTotal = newPlans.reduce((sum, p) => sum + p.participants.length, 0);
  const avgGroupSize = (baseGroupTotal + liveGroupTotal) / Math.max(1, created);

  const dineoutCount = Math.round(baseBooked * 0.42) + liveDineout;
  const scenesCount = Math.round(baseBooked * 0.22) + liveScenes;
  const dualCount = Math.round(baseBooked * 0.36) + liveDual;
  const breakdownTotal = Math.max(1, dineoutCount + scenesCount + dualCount);
  const dineoutPct = Math.round((dineoutCount / breakdownTotal) * 100);
  const scenesPct = Math.round((scenesCount / breakdownTotal) * 100);
  const dualPct = Math.max(0, 100 - dineoutPct - scenesPct);

  const liveOutcomeRows = newBookings.map((booking) => {
    const groupSize = Math.max(1, Number(booking.totalSpots) || 1);
    const totalAmount = (Number(booking.amountPaid) || 0) * groupSize;
    return {
      id: `live-${booking.reference}`,
      planName: booking.planTitle,
      venue: booking.venue,
      platform: booking.dinnerAddonAdded ? 'Dineout + Scenes' : booking.platform,
      groupSize,
      amountLabel: formatInrCompact(totalAmount),
      status: booking.status || 'confirmed',
      timestampLabel: formatRelativeTime(booking.createdAt),
    };
  });

  const seededInterventions = [
    {
      id: 'int-1',
      planName: 'Saturday night out',
      groupSize: 4,
      detectedSignal: '12h inactive · 1 pending',
      recommendedAction: 'Contextual nudge sent',
      outcomeLabel: 'Recovered · booked',
      outcomeTone: 'mint',
    },
    {
      id: 'int-2',
      planName: 'Sunday brunch crew',
      groupSize: 3,
      detectedSignal: 'Split-pay reminder due',
      recommendedAction: '1-tap UPI link shared',
      outcomeLabel: 'In progress',
      outcomeTone: 'amber',
    },
  ];

  const seededOutcomes = [
    {
      id: 'out-1',
      planName: 'Indie Live Music Night',
      venue: 'Indiranagar Social',
      platform: 'Scenes',
      groupSize: 4,
      amountLabel: '₹1,796',
      status: 'confirmed',
      timestampLabel: '14m ago',
    },
    {
      id: 'out-2',
      planName: 'Toit Brewpub · Indiranagar',
      venue: 'Toit Brewpub',
      platform: 'Dineout',
      groupSize: 4,
      amountLabel: '₹2,400',
      status: 'confirmed',
      timestampLabel: '1h ago',
    },
  ];

  const hasLiveChanges =
    livePlanCount > 0 ||
    liveBookingCount > 0 ||
    liveInterventions.length > 0 ||
    liveVoteEventCount > 0;

  return {
    range: validRange,
    rangeLabel: hasLiveChanges ? `${labels[validRange]} · live updated` : labels[validRange],
    kpis: [
      {
        id: 'plans-created',
        label: 'Plans created',
        value: String(created),
        footnote: livePlanCount > 0 ? `+${livePlanCount} new this session` : 'vs. prior period',
        footnoteTone: livePlanCount > 0 ? 'positive' : undefined,
        badge: { label: livePlanCount > 0 ? `+${livePlanCount} live` : '+18%', tone: 'mint' },
      },
      {
        id: 'conversion-rate',
        label: 'Group booking conversion',
        value: `${conversionPct}%`,
        footnote: `${booked} confirmed bookings`,
        footnoteTone: 'positive',
      },
      {
        id: 'avg-group-size',
        label: 'Avg. group size',
        value: avgGroupSize.toFixed(1),
        footnote: 'participants per plan',
      },
      {
        id: 'revenue-impact',
        label: 'Revenue impact (GBV)',
        value: gbvCompact,
        footnote: `${Math.round(78 * scale) + liveInterventions.length} stalled plans recovered`,
        badge: { label: liveBookingCount > 0 ? 'Live GBV' : 'Momentum', tone: 'orange' },
      },
    ],
    funnelLiftLabel: hasLiveChanges
      ? `+6% lift · +${livePlanCount} plan${livePlanCount === 1 ? '' : 's'}, +${liveBookingCount} booking${liveBookingCount === 1 ? '' : 's'}`
      : '+6% lift vs baseline',
    funnel: [
      { id: 'f1', label: '1. Experience discovered', count: discovered, percentOfTop: 100, note: '100%' },
      {
        id: 'f2',
        label: '2. Shared plan created',
        count: created,
        percentOfTop: Number(((created / Math.max(1, discovered)) * 100).toFixed(1)),
        note: `${((created / Math.max(1, discovered)) * 100).toFixed(1)}%`,
      },
      {
        id: 'f3',
        label: '3. Poll / decision completed',
        count: decided,
        percentOfTop: Number(((decided / Math.max(1, discovered)) * 100).toFixed(1)),
        note: `${Math.round((decided / Math.max(1, created)) * 100)}% of plans`,
      },
      {
        id: 'f4',
        label: '4. Group booking confirmed',
        count: booked,
        percentOfTop: Number(((booked / Math.max(1, discovered)) * 100).toFixed(1)),
        note: `${conversionPct}% conversion`,
        highlight: true,
      },
    ],
    revenueImpact: {
      headlineLabel: 'Simulated incremental GBV',
      headlineValue: gbvHeadline,
      detailNote:
        liveBookingCount > 0
          ? `Includes +${formatInrCompact(liveGbv)} from ${liveBookingCount} live booking${liveBookingCount === 1 ? '' : 's'}`
          : 'Conversion lift: 31% → 37% (₹1,540 avg. booking)',
      dualBookingPercent: dualPct,
      dualBookingCount: dualCount,
      singleCategoryCount: dineoutCount + scenesCount,
    },
    platformBreakdown: [
      {
        id: 'dineout',
        label: 'Dineout bookings',
        description: 'Tables, brewpubs & brunch',
        count: dineoutCount,
        percent: dineoutPct,
        color: '#FF5200',
      },
      {
        id: 'scenes',
        label: 'Scenes bookings',
        description: 'Live music, comedy & gigs',
        count: scenesCount,
        percent: scenesPct,
        color: '#FC8019',
      },
      {
        id: 'dual',
        label: 'Dineout + Scenes',
        description: 'Event → dinner cross-sell',
        count: dualCount,
        percent: dualPct,
        color: '#FFE4CC',
      },
    ],
    interventions: [...liveInterventions, ...seededInterventions],
    recentOutcomes: [...liveOutcomeRows, ...seededOutcomes],
  };
}

module.exports = {
  SEEDED_USERS,
  listDemoUsers,
  findUserById,
  createSession,
  getSessionUser,
  deleteSession,
  getIdempotent,
  setIdempotent,
  resetDemoStore,
  toPlanSummary,
  getFriends,
  getLocations,
  getExperiences,
  getActivities,
  getPresence,
  updatePresence,
  getPreferences,
  updatePreferences,
  getSavedIds,
  addSavedId,
  removeSavedId,
  listPlans,
  getPlanById,
  upsertPlan,
  getPaymentMethods,
  calculateShare,
  savePayment,
  listBookings,
  getBookingByReference,
  upsertBooking,
  recordLiveIntervention,
  recordLiveVoteEvent,
  createAnalyticsSnapshot,
};
