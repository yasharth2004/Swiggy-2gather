const crypto = require('node:crypto');
const express = require('express');
const { ok, fail, requireAuth } = require('./auth');
const {
  getExperiences,
  getFriends,
  getIdempotent,
  setIdempotent,
  listPlans,
  getPlanById,
  upsertPlan,
  recordLiveIntervention,
  recordLiveVoteEvent,
} = require('../data/store');
const { broadcast } = require('../ws/realtime');

const router = express.Router();

router.use(requireAuth);

function slugifyTitle(title) {
  const base = String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `${base || 'gather-plan'}-${crypto.randomBytes(2).toString('hex')}`;
}

function formatDateTimeLabel(dateStr, timeStr) {
  try {
    const [year, month, day] = String(dateStr || '').split('-').map(Number);
    const [hour = 19, minute = 30] = String(timeStr || '19:30').split(':').map(Number);
    const date = new Date(year || 2026, (month || 12) - 1, day || 19, hour, minute);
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

function formatCurrentTime() {
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(new Date())
    .toUpperCase();
}

function getWinningOption(plan) {
  if (plan.winnerOptionId) {
    const explicit = plan.voteOptions.find((opt) => opt.id === plan.winnerOptionId);
    if (explicit) return explicit;
  }
  return [...plan.voteOptions].sort((a, b) => b.voterIds.length - a.voterIds.length)[0];
}

router.get('/', (_req, res) => {
  return ok(res, listPlans());
});

router.post('/', (req, res) => {
  const idempotencyKey = req.header('Idempotency-Key');
  if (idempotencyKey) {
    const cached = getIdempotent('plans:create', idempotencyKey);
    if (cached) {
      return ok(res, cached, 200);
    }
  }

  const draft = req.body && typeof req.body === 'object' ? req.body : {};
  const title = typeof draft.title === 'string' ? draft.title.trim() : '';
  if (title.length < 3) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Plan title must be at least 3 characters.');
  }

  const allExperiences = getExperiences();
  const selectedExperience =
    draft.selectedExperience ||
    allExperiences.find((e) => e.id === draft.primaryExperienceId) ||
    allExperiences[0];

  const allFriends = getFriends();
  const invitedIds = Array.isArray(draft.invitedFriendIds) ? draft.invitedFriendIds : [];
  const invitedFriends = allFriends.filter(
    (friend) => invitedIds.includes(friend.id) && friend.id !== req.user.id
  );

  const now = new Date().toISOString();
  const planId = slugifyTitle(title);

  const alternatives = allExperiences
    .filter((exp) => exp.id !== selectedExperience.id)
    .slice(0, 2);

  const voteOptions = [selectedExperience, ...alternatives].map((exp, index) => ({
    id: `opt-${exp.id}`,
    experienceId: exp.id,
    title: exp.title,
    venue: exp.venue,
    pricePerPerson: exp.pricePerPerson,
    matchPercent: exp.matchPercent,
    voterIds: index === 0 ? [req.user.id] : [],
  }));

  const plan = {
    id: planId,
    title,
    date: draft.date || '2026-12-19',
    time: draft.time || '19:30',
    dateLabel: formatDateTimeLabel(draft.date || '2026-12-19', draft.time || '19:30'),
    budgetMin: Number(draft.budgetMin) || 300,
    budgetMax: Number(draft.budgetMax) || 700,
    status: 'voting',
    statusLabel: 'Voting open',
    primaryExperienceId: selectedExperience.id,
    participants: [
      {
        friendId: req.user.id,
        name: req.user.name,
        avatarUrl: req.user.avatarUrl,
        rsvp: 'going',
        isHost: true,
      },
      ...invitedFriends.map((friend) => ({
        friendId: friend.id,
        name: friend.name,
        avatarUrl: friend.avatarUrl,
        rsvp: 'pending',
      })),
    ],
    voteOptions,
    messages: [
      {
        id: `msg-${crypto.randomBytes(4).toString('hex')}`,
        senderId: req.user.id,
        senderName: req.user.name,
        senderAvatarUrl: req.user.avatarUrl,
        text: `Started "${title}"! Vote on your favorite spot below.`,
        timestamp: formatCurrentTime(),
      },
    ],
    inviteUrl: `http://localhost:5173/plans/${planId}`,
    createdAt: now,
    updatedAt: now,
  };

  const saved = upsertPlan(plan);
  if (idempotencyKey) {
    setIdempotent('plans:create', idempotencyKey, saved);
  }
  broadcast(`plan:${saved.id}`, 'plan.updated', saved);
  broadcast('analytics:admin', 'analytics.updated', { reason: 'plan.created', planId: saved.id });
  return ok(res, saved, 201);
});

router.get('/:planId', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }
  return ok(res, plan);
});

router.post('/:planId/votes', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }
  const optionId = typeof req.body?.optionId === 'string' ? req.body.optionId.trim() : '';
  if (!optionId || !plan.voteOptions.some((opt) => opt.id === optionId)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'A valid optionId is required.');
  }

  const userId = req.user.id;
  plan.voteOptions = plan.voteOptions.map((opt) => {
    const filtered = opt.voterIds.filter((id) => id !== userId);
    if (opt.id === optionId) {
      return { ...opt, voterIds: [...filtered, userId] };
    }
    return { ...opt, voterIds: filtered };
  });
  plan.updatedAt = new Date().toISOString();

  const saved = upsertPlan(plan);
  recordLiveVoteEvent();
  broadcast(`plan:${saved.id}`, 'vote.updated', saved);
  broadcast('analytics:admin', 'analytics.updated', { reason: 'vote.updated', planId: saved.id });
  return ok(res, saved);
});

router.patch('/:planId/rsvp', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }
  const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
  if (!['going', 'maybe', 'pending', 'declined'].includes(status)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Invalid RSVP status.');
  }

  const userId = req.user.id;
  const existing = plan.participants.find((p) => p.friendId === userId);
  if (existing) {
    existing.rsvp = status;
  } else {
    plan.participants.push({
      friendId: userId,
      name: req.user.name,
      avatarUrl: req.user.avatarUrl,
      rsvp: status,
    });
  }
  plan.updatedAt = new Date().toISOString();

  const saved = upsertPlan(plan);
  broadcast(`plan:${saved.id}`, 'rsvp.updated', saved);
  return ok(res, saved);
});

router.post('/:planId/invites', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }

  const providedFriends = Array.isArray(req.body?.friends) ? req.body.friends : [];
  const friendIds = Array.isArray(req.body?.friendIds) ? req.body.friendIds : [];
  const allFriends = getFriends();

  const toAdd =
    providedFriends.length > 0
      ? providedFriends
      : allFriends.filter((f) => friendIds.includes(f.id));

  const existingIds = new Set(plan.participants.map((p) => p.friendId));
  for (const friend of toAdd) {
    const id = friend.id || friend.friendId;
    if (id && !existingIds.has(id)) {
      plan.participants.push({
        friendId: id,
        name: friend.name || id,
        avatarUrl: friend.avatarUrl || '/assets/avatar-rahul.jpg',
        rsvp: 'pending',
      });
      existingIds.add(id);
    }
  }
  plan.updatedAt = new Date().toISOString();

  const saved = upsertPlan(plan);
  broadcast(`plan:${saved.id}`, 'plan.updated', saved);
  broadcast('analytics:admin', 'analytics.updated', { reason: 'plan.invited', planId: saved.id });
  return ok(res, saved);
});

router.get('/:planId/messages', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }
  const limit = Math.max(1, Math.min(200, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
  const items = plan.messages.slice(-limit);
  return ok(res, {
    items,
    nextCursor: null,
    hasMore: plan.messages.length > items.length,
    total: plan.messages.length,
  });
});

router.post('/:planId/messages', (req, res) => {
  const idempotencyKey = req.header('Idempotency-Key');
  const scope = `plans:${req.params.planId}:messages`;
  if (idempotencyKey) {
    const cached = getIdempotent(scope, idempotencyKey);
    if (cached) {
      return ok(res, cached, 200);
    }
  }

  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }
  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Message text is required.');
  }
  if (text.length > 500) {
    return fail(res, 400, 'VALIDATION_ERROR', 'Message must be 500 characters or fewer.');
  }

  const message = {
    id: `msg-${crypto.randomBytes(5).toString('hex')}`,
    senderId: req.user.id,
    senderName: req.user.name,
    senderAvatarUrl: req.user.avatarUrl,
    text,
    timestamp: formatCurrentTime(),
  };

  plan.messages.push(message);
  plan.updatedAt = new Date().toISOString();
  const savedPlan = upsertPlan(plan);

  const responsePayload = { message, plan: savedPlan };
  if (idempotencyKey) {
    setIdempotent(scope, idempotencyKey, responsePayload);
  }

  broadcast(`plan:${savedPlan.id}`, 'chat.message', message);
  return ok(res, responsePayload, 201);
});

const NUDGE_COOLDOWN_MS = 10 * 60 * 1000;

function isWithinNudgeCooldown(nudgedTargets, userId, nowMs = Date.now()) {
  const entry = nudgedTargets && typeof nudgedTargets === 'object' ? nudgedTargets[userId] : null;
  if (!entry || !entry.nudgedAt) return false;
  const ts = Date.parse(entry.nudgedAt);
  return Number.isFinite(ts) && nowMs - ts < NUDGE_COOLDOWN_MS;
}

router.get('/:planId/momentum', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }

  const currentUserId = req.user.id;
  const nowMs = Date.now();
  const isPendingOrMaybe = (p) => p.rsvp === 'pending' || p.rsvp === 'maybe';
  const pendingOthers = plan.participants.filter(
    (p) => isPendingOrMaybe(p) && p.friendId !== currentUserId
  );
  const eligibleTargets = pendingOthers
    .filter((p) => !isWithinNudgeCooldown(plan.nudgedTargets, p.friendId, nowMs))
    .map((p) => ({
      userId: p.friendId,
      name: p.name,
      rsvp: p.rsvp,
    }));
  const currentUserParticipant = plan.participants.find((p) => p.friendId === currentUserId);
  const currentUserPending = Boolean(currentUserParticipant && isPendingOrMaybe(currentUserParticipant));
  const pendingCount = pendingOthers.length + (currentUserPending ? 1 : 0);
  const allNudged = pendingOthers.length > 0 && eligibleTargets.length === 0;
  const isStalled = eligibleTargets.length > 0 && plan.status === 'voting';

  let action = null;
  let message = 'Everyone has weighed in — ready for group checkout.';
  let ctaLabel = null;

  if (eligibleTargets.length > 0) {
    action = 'send_nudge';
    message = `Waiting on ${pendingOthers.map((t) => t.name).join(', ')} to respond.`;
    ctaLabel = `Nudge ${eligibleTargets[0].name}`;
  } else if (allNudged) {
    action = 'all_nudged';
    message = `Waiting on ${pendingOthers.map((t) => t.name).join(', ')} to respond.`;
    ctaLabel = 'All nudged ✓';
  } else if (currentUserPending) {
    action = 'rsvp_required';
    message = 'Your RSVP is pending.';
    ctaLabel = 'Mark Going';
  }

  return ok(res, {
    isStalled,
    signal:
      pendingCount > 0
        ? `${pendingCount} pending RSVP${pendingCount > 1 ? 's' : ''} · poll open`
        : 'Plan moving smoothly',
    action,
    message,
    ctaLabel,
    eligibleTargets,
    nextTarget: eligibleTargets[0] || null,
    allNudged,
    cooldownMinutes: Math.round(NUDGE_COOLDOWN_MS / 60000),
    currentUserPending,
    alternatives: getExperiences().slice(0, 2),
  });
});

router.post('/:planId/nudge', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }

  const currentUserId = req.user.id;
  const callerIsParticipant = plan.participants.some((p) => p.friendId === currentUserId);
  if (!callerIsParticipant) {
    return fail(res, 403, 'FORBIDDEN', 'Only plan participants can send nudges.');
  }

  const isPendingOrMaybe = (p) => p.rsvp === 'pending' || p.rsvp === 'maybe';
  const requestedTargetId =
    typeof req.body?.targetUserId === 'string' && req.body.targetUserId.trim()
      ? req.body.targetUserId.trim()
      : null;

  if (requestedTargetId === currentUserId) {
    return fail(res, 400, 'VALIDATION_ERROR', 'You cannot nudge yourself.');
  }

  const nowMs = Date.now();
  const eligibleParticipants = plan.participants.filter(
    (p) =>
      isPendingOrMaybe(p) &&
      p.friendId !== currentUserId &&
      !isWithinNudgeCooldown(plan.nudgedTargets, p.friendId, nowMs)
  );

  let target = null;
  if (requestedTargetId) {
    target = eligibleParticipants.find((p) => p.friendId === requestedTargetId) || null;
    if (!target) {
      return fail(
        res,
        400,
        'VALIDATION_ERROR',
        `Target user ${requestedTargetId} is not an eligible pending participant or was recently nudged.`
      );
    }
  } else {
    target = eligibleParticipants[0] || null;
    if (!target) {
      return fail(res, 400, 'VALIDATION_ERROR', 'No eligible pending participants to nudge.');
    }
  }

  const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';
  const pendingCount = plan.participants.filter(isPendingOrMaybe).length;
  const timestamp = new Date(nowMs).toISOString();

  plan.nudgedTargets = {
    ...(plan.nudgedTargets && typeof plan.nudgedTargets === 'object' ? plan.nudgedTargets : {}),
    [target.friendId]: {
      nudgedAt: timestamp,
      nudgedBy: currentUserId,
    },
  };
  plan.updatedAt = timestamp;
  const savedPlan = upsertPlan(plan);

  recordLiveIntervention({
    planName: plan.title,
    groupSize: plan.participants.length,
    detectedSignal: reason || `${pendingCount} pending · nudge sent`,
    recommendedAction: `Nudged ${target.name} (${target.friendId})`,
    outcomeLabel: 'Nudge sent · live',
    outcomeTone: 'amber',
  });
  broadcast(`plan:${savedPlan.id}`, 'plan.updated', savedPlan);
  broadcast('analytics:admin', 'analytics.updated', { reason: 'plan.nudged', planId: savedPlan.id });

  return ok(res, {
    nudged: true,
    targetUserId: target.friendId,
    targetName: target.name,
    timestamp,
    plan: savedPlan,
  });
});

router.post('/:planId/lock', (req, res) => {
  const plan = getPlanById(req.params.planId);
  if (!plan) {
    return fail(res, 404, 'NOT_FOUND', `Plan not found: ${req.params.planId}`);
  }
  const winnerOptionId = typeof req.body?.winnerOptionId === 'string' ? req.body.winnerOptionId.trim() : '';
  const chosen =
    (winnerOptionId && plan.voteOptions.find((opt) => opt.id === winnerOptionId)) ||
    getWinningOption(plan);

  plan.status = 'checkout';
  plan.statusLabel = 'Payment open';
  plan.winnerOptionId = chosen ? chosen.id : plan.winnerOptionId;
  plan.updatedAt = new Date().toISOString();

  const saved = upsertPlan(plan);
  broadcast(`plan:${saved.id}`, 'plan.updated', saved);
  broadcast('analytics:admin', 'analytics.updated', { reason: 'plan.locked', planId: saved.id });
  return ok(res, saved);
});

module.exports = router;
