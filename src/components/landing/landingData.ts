import { ASSETS } from '@/assets';

export interface LandingExperience {
  id: string;
  experienceId: string;
  title: string;
  tag: string;
  accentTag?: boolean;
  location: string;
  priceLabel: string;
  rating: string;
  imageUrl: string;
  friendAvatars: string[];
}

export interface LandingFriend {
  name: string;
  avatarUrl: string;
}

export interface LandingActivityItem {
  id: string;
  name: string;
  avatarUrl: string;
  title: string;
  meta: string;
  highlight?: boolean;
  badgeLabel?: string;
  actionLabel?: string;
  actionType?: 'create-plan' | 'open-demo-plan';
  experienceId?: string;
  planId?: string;
}

export const LANDING_DEMO_PLAN_ID = 'saturday-night-out';
export const LANDING_HERO_EXPERIENCE_ID = 'exp-indie-music';

export const LANDING_FRIENDS: LandingFriend[] = [
  { name: 'Ananya', avatarUrl: ASSETS.avatars.ananya },
  { name: 'Rahul', avatarUrl: ASSETS.avatars.rahul },
  { name: 'Sneha', avatarUrl: ASSETS.avatars.sneha },
  { name: 'Vikram', avatarUrl: ASSETS.avatars.aarav },
  { name: 'Kabir', avatarUrl: ASSETS.avatars.kabir },
];

export const LANDING_EXPERIENCES: LandingExperience[] = [
  {
    id: 'rooftop-dining',
    experienceId: 'exp-truffle-spice',
    title: 'Rooftop Dining',
    tag: 'Dining',
    location: 'Indiranagar, Bengaluru',
    priceLabel: 'From ₹799 per person',
    rating: '4.8',
    imageUrl: ASSETS.venues.rooftopDining,
    friendAvatars: [ASSETS.avatars.ananya, ASSETS.avatars.rahul],
  },
  {
    id: 'indie-live-music',
    experienceId: 'exp-indie-music',
    title: 'Indie Live Music Night',
    tag: 'Live Music',
    accentTag: true,
    location: 'Koramangala, Bengaluru',
    priceLabel: 'From ₹499',
    rating: '4.7',
    imageUrl: ASSETS.venues.rooftopLiveMusic,
    friendAvatars: [ASSETS.avatars.sneha, ASSETS.avatars.kabir],
  },
  {
    id: 'saturday-standup',
    experienceId: 'exp-standup',
    title: 'Saturday Stand-up Special',
    tag: 'Comedy',
    location: 'HSR Layout, Bengaluru',
    priceLabel: 'From ₹399',
    rating: '4.6',
    imageUrl: ASSETS.venues.standupComedy,
    friendAvatars: [ASSETS.avatars.aarav, ASSETS.avatars.ananya],
  },
  {
    id: 'courtyard-social',
    experienceId: 'exp-courtyard',
    title: 'The Courtyard Social',
    tag: 'Outdoor Dining',
    location: 'Whitefield, Bengaluru',
    priceLabel: 'From ₹999 per person',
    rating: '4.8',
    imageUrl: ASSETS.venues.courtyardBistro,
    friendAvatars: [ASSETS.avatars.rahul, ASSETS.avatars.sneha],
  },
];

export const LANDING_SOCIAL_FEED: LandingActivityItem[] = [
  {
    id: 'act-1',
    name: 'Ananya',
    avatarUrl: ASSETS.avatars.ananya,
    title: 'Ananya is free tonight',
    meta: 'Indiranagar · 2m ago',
    highlight: true,
    badgeLabel: 'Free now',
    actionLabel: 'Invite',
    actionType: 'create-plan',
    experienceId: 'exp-toit',
  },
  {
    id: 'act-2',
    name: 'Rahul',
    avatarUrl: ASSETS.avatars.rahul,
    title: 'Rahul saved Indie Live Music Night',
    meta: 'Koramangala · 14m ago',
    actionLabel: 'Start Plan',
    actionType: 'create-plan',
    experienceId: 'exp-indie-music',
  },
  {
    id: 'act-3',
    name: 'Sneha',
    avatarUrl: ASSETS.avatars.sneha,
    title: 'Sneha and 3 friends are planning dinner',
    meta: 'Saturday, 8:30 PM · 28m ago',
    actionLabel: 'Join Room',
    actionType: 'open-demo-plan',
    planId: LANDING_DEMO_PLAN_ID,
  },
  {
    id: 'act-4',
    name: 'Arnav',
    avatarUrl: ASSETS.avatars.kabir,
    title: 'Arnav voted for The Courtyard Social',
    meta: 'Whitefield · 42m ago',
    badgeLabel: 'Voted',
  },
];

export const LANDING_NAV_LINKS = [
  { label: 'Discover', href: '#discover' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Features', href: '#features' },
  { label: 'For Groups', href: '#for-groups' },
] as const;
