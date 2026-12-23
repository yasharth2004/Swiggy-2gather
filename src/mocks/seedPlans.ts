import { MOCK_CURRENT_USER, MOCK_FRIENDS } from '@/mocks';
import type { Plan } from '@/types';

const [rahul, ananya, kabir, sneha] = MOCK_FRIENDS;

export function createSeedPlans(): Plan[] {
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
          friendId: MOCK_CURRENT_USER.id,
          name: MOCK_CURRENT_USER.name,
          avatarUrl: MOCK_CURRENT_USER.avatarUrl,
          rsvp: 'going',
          isHost: true,
        },
        {
          friendId: rahul.id,
          name: rahul.name,
          avatarUrl: rahul.avatarUrl,
          rsvp: 'going',
        },
        {
          friendId: ananya.id,
          name: ananya.name,
          avatarUrl: ananya.avatarUrl,
          rsvp: 'going',
        },
        {
          friendId: kabir.id,
          name: kabir.name,
          avatarUrl: kabir.avatarUrl,
          rsvp: 'pending',
        },
        {
          friendId: sneha.id,
          name: sneha.name,
          avatarUrl: sneha.avatarUrl,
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
          voterIds: [MOCK_CURRENT_USER.id, rahul.id, ananya.id],
        },
        {
          id: 'opt-toit',
          experienceId: 'exp-toit',
          title: 'Toit Rooftop Bistro',
          venue: 'Toit Brewpub · Indiranagar',
          pricePerPerson: 600,
          matchPercent: 88,
          voterIds: [kabir.id],
        },
        {
          id: 'opt-standup',
          experienceId: 'exp-standup',
          title: 'Saturday Stand-up Special',
          venue: 'The Comedy Theatre',
          pricePerPerson: 399,
          matchPercent: 91,
          voterIds: [sneha.id],
        },
      ],
      messages: [
        {
          id: 'msg-seed-1',
          senderId: rahul.id,
          senderName: rahul.name,
          senderAvatarUrl: rahul.avatarUrl,
          text: 'Should we grab dinner nearby before the music starts?',
          timestamp: '8:14 PM',
        },
        {
          id: 'msg-seed-2',
          senderId: MOCK_CURRENT_USER.id,
          senderName: MOCK_CURRENT_USER.name,
          senderAvatarUrl: MOCK_CURRENT_USER.avatarUrl,
          text: "Yes! Let's lock the tickets first and add a Dineout spot.",
          timestamp: '8:16 PM',
        },
      ],
      inviteUrl: `${typeof window !== 'undefined' ? window.location.origin : 'https://gather.app'}/plans/saturday-night-out`,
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
          friendId: MOCK_CURRENT_USER.id,
          name: MOCK_CURRENT_USER.name,
          avatarUrl: MOCK_CURRENT_USER.avatarUrl,
          rsvp: 'going',
          isHost: true,
        },
        {
          friendId: ananya.id,
          name: ananya.name,
          avatarUrl: ananya.avatarUrl,
          rsvp: 'going',
        },
        {
          friendId: sneha.id,
          name: sneha.name,
          avatarUrl: sneha.avatarUrl,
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
          voterIds: [MOCK_CURRENT_USER.id, ananya.id, sneha.id],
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
          senderId: ananya.id,
          senderName: ananya.name,
          senderAvatarUrl: ananya.avatarUrl,
          text: 'Table reserved in the garden courtyard! Split pay is live.',
          timestamp: '10:02 AM',
        },
      ],
      inviteUrl: `${typeof window !== 'undefined' ? window.location.origin : 'https://gather.app'}/plans/sunday-brunch`,
      createdAt: now,
      updatedAt: now,
    },
  ];
}
