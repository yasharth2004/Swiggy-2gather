import type {
  CreatePlanDraft,
  Experience,
  Friend,
  Plan,
  PlanChatMessage,
  PlanParticipant,
  PlanSummary,
  PlanVoteOption,
  RsvpStatus,
} from '@/types';

/**
 * Pure domain logic for Gather shared planning.
 * Kept free of React and storage concerns so it is easy to test and swap APIs.
 */

export function slugifyPlanTitle(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || 'gather-plan'}-${suffix}`;
}

export function formatDateTimeLabel(dateStr: string, timeStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const [hour = 19, minute = 30] = timeStr.split(':').map(Number);
    const date = new Date(year, (month || 1) - 1, day || 1, hour, minute);

    const datePart = new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);

    const timePart = new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(date);

    return `${datePart} · ${timePart.toUpperCase()}`;
  } catch {
    return `${dateStr} · ${timeStr}`;
  }
}

export function formatCurrentTime(): string {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date())
    .toUpperCase();
}

export function buildInviteUrl(planId: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://2gather.app';
  return `${origin}/plans/${planId}`;
}

export function createPlanFromDraft(
  draft: CreatePlanDraft,
  currentUser: Friend,
  allFriends: Friend[],
  allExperiences: Experience[]
): Plan {
  const now = new Date().toISOString();
  const planId = slugifyPlanTitle(draft.title);
  const invitedFriends = allFriends.filter((friend) =>
    draft.invitedFriendIds.includes(friend.id)
  );

  const participants: PlanParticipant[] = [
    {
      friendId: currentUser.id,
      name: currentUser.name,
      avatarUrl: currentUser.avatarUrl,
      rsvp: 'going',
      isHost: true,
    },
    ...invitedFriends.map((friend) => ({
      friendId: friend.id,
      name: friend.name,
      avatarUrl: friend.avatarUrl,
      rsvp: 'pending' as RsvpStatus,
    })),
  ];

  // Primary venue plus up to 2 alternative suggestions for group voting
  const alternatives = allExperiences
    .filter((exp) => exp.id !== draft.selectedExperience.id)
    .slice(0, 2);

  const voteOptions: PlanVoteOption[] = [
    {
      id: `opt-${draft.selectedExperience.id}`,
      experienceId: draft.selectedExperience.id,
      title: draft.selectedExperience.title,
      venue: draft.selectedExperience.venue,
      pricePerPerson: draft.selectedExperience.pricePerPerson,
      matchPercent: draft.selectedExperience.matchPercent,
      voterIds: [currentUser.id],
    },
    ...alternatives.map((exp) => ({
      id: `opt-${exp.id}`,
      experienceId: exp.id,
      title: exp.title,
      venue: exp.venue,
      pricePerPerson: exp.pricePerPerson,
      matchPercent: exp.matchPercent,
      voterIds: [],
    })),
  ];

  const messages: PlanChatMessage[] = [
    {
      id: `msg-sys-${Date.now()}`,
      senderId: 'system',
      senderName: '2gather',
      text: `${currentUser.name} created "${draft.title.trim()}" · Vote on your favorite spot!`,
      timestamp: formatCurrentTime(),
      isSystem: true,
    },
  ];

  return {
    id: planId,
    title: draft.title.trim() || 'Weekend hangout',
    date: draft.date,
    time: draft.time,
    dateLabel: formatDateTimeLabel(draft.date, draft.time),
    budgetMin: Math.min(draft.budgetMin, draft.budgetMax),
    budgetMax: Math.max(draft.budgetMin, draft.budgetMax),
    status: 'voting',
    statusLabel: 'Voting open',
    primaryExperienceId: draft.selectedExperience.id,
    participants,
    voteOptions,
    messages,
    inviteUrl: buildInviteUrl(planId),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Single-choice vote per user: clicking the currently selected option removes the vote,
 * clicking another option moves the user's vote there.
 */
export function toggleVenueVote(plan: Plan, optionId: string, userId: string): Plan {
  const target = plan.voteOptions.find((opt) => opt.id === optionId);
  if (!target) return plan;

  const alreadyVotedForTarget = target.voterIds.includes(userId);

  const voteOptions = plan.voteOptions.map((option) => {
    const withoutUser = option.voterIds.filter((id) => id !== userId);
    if (option.id === optionId && !alreadyVotedForTarget) {
      return { ...option, voterIds: [...withoutUser, userId] };
    }
    return { ...option, voterIds: withoutUser };
  });

  return {
    ...plan,
    voteOptions,
    updatedAt: new Date().toISOString(),
  };
}

export function updateParticipantRsvp(
  plan: Plan,
  userId: string,
  nextRsvp: RsvpStatus
): Plan {
  const existing = plan.participants.find((member) => member.friendId === userId);
  if (!existing || existing.rsvp === nextRsvp) return plan;

  const participants = plan.participants.map((member) =>
    member.friendId === userId ? { ...member, rsvp: nextRsvp } : member
  );

  const statusText = nextRsvp.charAt(0).toUpperCase() + nextRsvp.slice(1);
  const systemMessage: PlanChatMessage = {
    id: `msg-rsvp-${Date.now()}`,
    senderId: 'system',
    senderName: '2gather',
    text: `${existing.name} changed RSVP to ${statusText}.`,
    timestamp: formatCurrentTime(),
    isSystem: true,
  };

  return {
    ...plan,
    participants,
    messages: [...plan.messages, systemMessage],
    updatedAt: new Date().toISOString(),
  };
}

export function addChatMessage(plan: Plan, sender: Friend, text: string): Plan {
  const trimmed = text.trim();
  if (!trimmed) return plan;

  const message: PlanChatMessage = {
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    senderId: sender.id,
    senderName: sender.name,
    senderAvatarUrl: sender.avatarUrl,
    text: trimmed,
    timestamp: formatCurrentTime(),
  };

  return {
    ...plan,
    messages: [...plan.messages, message],
    updatedAt: new Date().toISOString(),
  };
}

export function inviteFriendsToPlan(plan: Plan, friendsToAdd: Friend[]): Plan {
  const existingIds = new Set(plan.participants.map((member) => member.friendId));
  const newMembers = friendsToAdd.filter((friend) => !existingIds.has(friend.id));
  if (newMembers.length === 0) return plan;

  const addedParticipants: PlanParticipant[] = newMembers.map((friend) => ({
    friendId: friend.id,
    name: friend.name,
    avatarUrl: friend.avatarUrl,
    rsvp: 'pending',
  }));

  const names = newMembers.map((friend) => friend.name).join(', ');
  const systemMessage: PlanChatMessage = {
    id: `msg-inv-${Date.now()}`,
    senderId: 'system',
    senderName: 'Swiggy 2gather',
    text: `Invited ${names} to the plan.`,
    timestamp: formatCurrentTime(),
    isSystem: true,
  };

  return {
    ...plan,
    participants: [...plan.participants, ...addedParticipants],
    messages: [...plan.messages, systemMessage],
    updatedAt: new Date().toISOString(),
  };
}

export function lockPlanForCheckout(plan: Plan, winnerOptionId?: string): Plan {
  const winner =
    plan.voteOptions.find((opt) => opt.id === winnerOptionId) ?? getWinningOption(plan);

  return {
    ...plan,
    status: 'checkout',
    statusLabel: 'Payment open',
    winnerOptionId: winner?.id,
    updatedAt: new Date().toISOString(),
  };
}

export function getWinningOption(plan: Plan): PlanVoteOption | undefined {
  if (plan.winnerOptionId) {
    const locked = plan.voteOptions.find((opt) => opt.id === plan.winnerOptionId);
    if (locked) return locked;
  }
  return [...plan.voteOptions].sort((a, b) => b.voterIds.length - a.voterIds.length)[0];
}

export function getTotalVotes(plan: Plan): number {
  return plan.voteOptions.reduce((sum, opt) => sum + opt.voterIds.length, 0);
}

export function getRsvpCounts(plan: Plan): Record<RsvpStatus, number> {
  return plan.participants.reduce<Record<RsvpStatus, number>>(
    (acc, member) => {
      acc[member.rsvp] += 1;
      return acc;
    },
    { going: 0, maybe: 0, pending: 0, declined: 0 }
  );
}

export function toPlanSummary(plan: Plan): PlanSummary {
  const winner = getWinningOption(plan);
  const counts = getRsvpCounts(plan);
  return {
    id: plan.id,
    title: plan.title,
    status: plan.status,
    statusLabel: plan.statusLabel,
    dateLabel: plan.dateLabel,
    venue: winner?.title,
    participantIds: plan.participants.map((member) => member.friendId),
    voteCount: counts.going,
    totalMembers: plan.participants.length,
  };
}
