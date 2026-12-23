import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Clock,
  HelpCircle,
  Link2,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  EmptyState,
  IconButton,
  LoadingSkeleton,
  Modal,
  useToast,
  type BadgeTone,
} from '@/components';
import { useDemoRole } from '@/context/DemoRoleContext';
import { usePlanRoom } from '@/hooks';
import { swiggyIntegrationService } from '@/services/swiggyIntegrationService';
import { ROUTES, buildCheckoutPath } from '@/routes/paths';
import { userService } from '@/services';
import { getRsvpCounts, getTotalVotes, getWinningOption } from '@/services/planEngine';
import type { Friend, RsvpStatus } from '@/types';
import { validateChatMessage } from '@/utils/validation';

const RSVP_OPTIONS: Array<{ value: RsvpStatus; label: string; tone: BadgeTone }> = [
  { value: 'going', label: 'Going', tone: 'mint' },
  { value: 'maybe', label: 'Maybe', tone: 'amber' },
  { value: 'pending', label: 'Pending', tone: 'neutral' },
  { value: 'declined', label: 'Declined', tone: 'danger' },
];

const QUICK_REPLIES = [
  'Dinner nearby first?',
  '7:30 PM works for me',
  'Let’s lock this!',
];

export function PlanRoomPage() {
  const { planId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { user } = useDemoRole();
  const {
    plan,
    isLoaded,
    voteForOption,
    changeRsvp,
    sendMessage,
    inviteFriends,
    nudgePlan,
    confirmAndLock,
  } = usePlanRoom(planId);

  const [friends, setFriends] = useState<Friend[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [pendingInviteIds, setPendingInviteIds] = useState<string[]>([]);
  const [isNudging, setIsNudging] = useState(false);
  const [localNudgedMap, setLocalNudgedMap] = useState<Record<string, number>>({});
  const [dineoutSlots, setDineoutSlots] = useState<string[]>([]);
  const [slotsSource, setSlotsSource] = useState<'live' | 'fallback'>('fallback');
  const [slotsPlatform, setSlotsPlatform] = useState<'Dineout' | 'Scenes'>('Dineout');
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const threadEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!plan) return;
    let active = true;
    const expId = plan.primaryExperienceId || 'exp-toit';
    const isScenes =
      expId.startsWith('scenes:') ||
      expId.includes('indie-music') ||
      expId.includes('comedy') ||
      expId.includes('concert') ||
      expId.includes('event');
    setSlotsPlatform(isScenes ? 'Scenes' : 'Dineout');
    setSlotsLoading(true);
    const req = isScenes
      ? swiggyIntegrationService.getScenesShows(expId).then((res) => ({
          list: Array.isArray(res.shows) ? res.shows : [],
          providerMode: res.providerMode,
        }))
      : swiggyIntegrationService
          .getDineoutSlots(expId, {
            date: plan.date,
            partySize: plan.participants.length,
          })
          .then((res) => ({
            list: Array.isArray(res.slots) ? res.slots : [],
            providerMode: res.providerMode,
          }));
    req
      .then(({ list, providerMode }) => {
        if (!active) return;
        setDineoutSlots(list);
        setSlotsSource(providerMode === 'mock' ? 'fallback' : 'live');
        if (list.length > 0) setSelectedSlot((prev) => prev || list[0]);
      })
      .catch(() => {
        if (active) setDineoutSlots([]);
      })
      .finally(() => {
        if (active) setSlotsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [plan?.id, plan?.primaryExperienceId, plan?.date, plan?.participants.length]);

  useEffect(() => {
    let active = true;
    void userService
      .getFriends()
      .then((list) => {
        if (active) setFriends(list);
      })
      .catch(() => {
        // Ignore friends load failure
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [plan?.messages.length]);

  if (!isLoaded) {
    return (
      <div className="planning-page" aria-label="Loading plan room">
        <LoadingSkeleton variant="card" height={76} />
        <div className="planning-grid">
          <LoadingSkeleton variant="card" height={340} />
          <LoadingSkeleton variant="card" height={340} />
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <EmptyState
        icon={<HelpCircle size={24} />}
        title="Plan not found"
        description="This shared plan may have been cleared from local demo storage or the link is invalid."
        action={
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button variant="secondary" onClick={() => navigate(ROUTES.HOME)}>
              Go Home
            </Button>
            <Button variant="primary" onClick={() => navigate(ROUTES.CREATE_PLAN)}>
              Create new plan
            </Button>
          </div>
        }
      />
    );
  }

  const rsvpCounts = getRsvpCounts(plan);
  const totalVotes = getTotalVotes(plan);
  const winningOption = getWinningOption(plan);
  const currentUserParticipant = plan.participants.find(
    (member) => member.friendId === user.id
  );
  const myRsvp: RsvpStatus = currentUserParticipant?.rsvp ?? 'going';
  const pendingMembers = plan.participants.filter((member) => member.rsvp === 'pending');
  const eligibleNudgeTargets = pendingMembers.filter((member) => member.friendId !== user.id);
  const serverNudgedTargets =
    (plan as unknown as { nudgedTargets?: Record<string, { nudgedAt?: string }> }).nudgedTargets || {};
  const isRecentlyNudged = (friendId: string) => {
    const serverTs = serverNudgedTargets[friendId]?.nudgedAt
      ? Date.parse(serverNudgedTargets[friendId].nudgedAt!)
      : 0;
    const localTs = localNudgedMap[friendId] || 0;
    const latest = Math.max(Number.isFinite(serverTs) ? serverTs : 0, localTs);
    return latest > 0 && Date.now() - latest < 10 * 60 * 1000;
  };
  const remainingNudgeTargets = eligibleNudgeTargets.filter((m) => !isRecentlyNudged(m.friendId));
  const nextNudgeTarget = remainingNudgeTargets[0] ?? null;
  const allOthersNudged = eligibleNudgeTargets.length > 0 && remainingNudgeTargets.length === 0;
  const isCurrentUserPending = myRsvp === 'pending';

  const existingMemberIds = new Set(plan.participants.map((member) => member.friendId));
  const invitableFriends = friends.filter((friend) => !existingMemberIds.has(friend.id));

  const getRsvpMeta = (status: RsvpStatus) =>
    RSVP_OPTIONS.find((item) => item.value === status) ?? RSVP_OPTIONS[2];

  const handleSendChat = (event: FormEvent) => {
    event.preventDefault();
    const validation = validateChatMessage(chatInput);
    if (!validation.valid) {
      if (chatInput.trim().length > 500) {
        showToast({
          title: 'Message too long',
          description: validation.fieldErrors.text,
          tone: 'error',
        });
      }
      return;
    }
    void sendMessage(chatInput);
    setChatInput('');
  };

  const handleNudgePending = async () => {
    if (!nextNudgeTarget || isNudging) return;
    setIsNudging(true);
    try {
      await nudgePlan({
        targetUserId: nextNudgeTarget.friendId,
        reason: 'Gentle reminder to RSVP and vote.',
      });
      setLocalNudgedMap((prev) => ({
        ...prev,
        [nextNudgeTarget.friendId]: Date.now(),
      }));
      showToast({
        title: `Nudged ${nextNudgeTarget.name}`,
        description: 'Sent a gentle reminder to RSVP and vote.',
        tone: 'success',
      });
    } catch {
      showToast({
        title: 'Could not send nudge',
        tone: 'error',
      });
    } finally {
      setIsNudging(false);
    }
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(plan.inviteUrl);
      showToast({ title: 'Invite link copied', tone: 'success' });
    } catch {
      showToast({ title: 'Share this link', description: plan.inviteUrl, tone: 'info' });
    }
  };

  const handleOpenInvite = () => {
    setPendingInviteIds(invitableFriends.map((friend) => friend.id));
    setInviteOpen(true);
  };

  const handleConfirmInvite = async () => {
    const friendsToAdd = invitableFriends.filter((friend) =>
      pendingInviteIds.includes(friend.id)
    );
    if (friendsToAdd.length > 0) {
      await inviteFriends(friendsToAdd);
      showToast({
        title: `Invited ${friendsToAdd.length} friend${friendsToAdd.length === 1 ? '' : 's'}`,
        tone: 'success',
      });
    }
    setInviteOpen(false);
  };

  const handleConfirmAndBook = async () => {
    const locked = await confirmAndLock(winningOption?.id);
    if (!locked) return;
    showToast({
      title: 'Winner locked!',
      description: `${winningOption?.title ?? 'Venue'} ready for group checkout.`,
      tone: 'success',
    });
    navigate(buildCheckoutPath(locked.id));
  };

  const getVoters = (voterIds: string[]) =>
    voterIds.map((id) => {
      const member = plan.participants.find((p) => p.friendId === id);
      return {
        id,
        name: member?.name ?? 'Member',
        avatarUrl: member?.avatarUrl,
      };
    });

  return (
    <div className="planning-page">
      {/* Plan Header */}
      <header className="planning-header">
        <div className="planning-header__left">
          <IconButton
            label="Back to Home"
            icon={<ArrowLeft size={18} />}
            variant="surface"
            onClick={() => navigate(ROUTES.HOME)}
          />
          <div>
            <div className="planning-title-row">
              <h1 className="planning-title">{plan.title}</h1>
              <Badge
                tone={plan.status === 'confirmed' ? 'mint' : plan.status === 'checkout' ? 'amber' : 'warning-gradient'}
                size="sm"
              >
                {plan.statusLabel ?? (plan.status === 'checkout' ? 'Payment open' : 'Planning')}
              </Badge>
            </div>
            <p className="planning-subtitle">
              {plan.dateLabel} · ₹{plan.budgetMin}–₹{plan.budgetMax}/person · {rsvpCounts.going} going,{' '}
              {rsvpCounts.pending} pending
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Link2 size={14} />}
            onClick={() => void handleCopyInvite()}
          >
            Copy link
          </Button>
          <Button
            variant="soft"
            size="sm"
            leftIcon={<UserPlus size={14} />}
            onClick={handleOpenInvite}
          >
            Invite
          </Button>
        </div>
      </header>

      {/* 2-Column Workspace */}
      <div className="planning-grid">
        {/* Left Column: Momentum + RSVP + Participants + Group Vote */}
        <div className="planning-col">
          {/* Momentum Banner (excludes current user from nudge targets) */}
          {(eligibleNudgeTargets.length > 0 || isCurrentUserPending || dineoutSlots.length > 0) && (
            <Card variant="default" padding="md" className="momentum-banner" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div className="momentum-banner__left">
                  <span className="momentum-banner__icon" aria-hidden="true">
                    <Sparkles size={18} />
                  </span>
                  <div>
                    <p style={{ fontSize: 'var(--text-title-sm)', fontWeight: 700 }}>
                      Plan momentum
                    </p>
                    <p className="planning-subtitle">
                      {eligibleNudgeTargets.length > 0
                        ? `Waiting on ${eligibleNudgeTargets.map((m) => m.name).join(', ')} to respond.`
                        : isCurrentUserPending
                          ? 'Your RSVP is pending.'
                          : 'Live table availability ready to lock.'}
                    </p>
                  </div>
                </div>
                {nextNudgeTarget ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => void handleNudgePending()}
                    disabled={isNudging}
                  >
                    {isNudging ? 'Nudging…' : `Nudge ${nextNudgeTarget.name}`}
                  </Button>
                ) : allOthersNudged ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled
                    title="All pending friends nudged. Cooldown active (10m)."
                  >
                    All nudged ✓
                  </Button>
                ) : isCurrentUserPending ? (
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => void changeRsvp('going')}
                  >
                    Mark Going
                  </Button>
                ) : null}
              </div>

              {/* Live Swiggy Dineout slots row */}
              <div
                style={{
                  borderTop: '1px solid rgba(251, 146, 60, 0.25)',
                  paddingTop: 10,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 8,
                    fontSize: '0.78rem',
                    fontWeight: 600,
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#047857' }}>
                    <span
                      style={{
                        width: 7,
                        height: 7,
                        borderRadius: 999,
                        backgroundColor: slotsSource === 'live' ? '#10b981' : '#f59e0b',
                      }}
                      aria-hidden="true"
                    />
                    {slotsPlatform === 'Scenes'
                      ? slotsSource === 'live'
                        ? 'Live Swiggy Scenes shows'
                        : 'Swiggy Scenes shows'
                      : slotsSource === 'live'
                        ? 'Live Swiggy Dineout slots'
                        : 'Swiggy Dineout slots'}
                  </span>
                  <span style={{ color: '#ea580c', fontWeight: 600 }}>
                    {slotsSource === 'live' ? 'Live MCP' : 'MCP sandbox'}
                  </span>
                </div>
                {slotsLoading ? (
                  <p className="planning-subtitle">Loading available slots…</p>
                ) : dineoutSlots.length === 0 ? (
                  <p className="planning-subtitle">No slots available right now.</p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    {dineoutSlots.map((slot) => {
                      const active = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setSelectedSlot(slot)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: 999,
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                            border: active ? '1px solid #ea580c' : '1px solid #e5e7eb',
                            backgroundColor: active ? '#ea580c' : '#ffffff',
                            color: active ? '#ffffff' : '#111827',
                          }}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </Card>
          )}

          {/* Your RSVP + Participants */}
          <Card as="section" variant="elevated" padding="md" aria-label="RSVP and participants">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="section-header">
                  <h2 className="section-title" style={{ fontSize: 'var(--text-title-md)' }}>
                    Your RSVP
                  </h2>
                  <Badge tone={getRsvpMeta(myRsvp).tone} size="sm">
                    {getRsvpMeta(myRsvp).label}
                  </Badge>
                </div>
                <div className="rsvp-pills" role="radiogroup" aria-label="Change your RSVP">
                  {RSVP_OPTIONS.map((option) => {
                    const isSelected = myRsvp === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => void changeRsvp(option.value)}
                        className={isSelected ? `rsvp-pill rsvp-pill--${option.value}` : 'rsvp-pill'}
                      >
                        {option.value === 'going' && <Check size={14} aria-hidden="true" />}
                        {option.value === 'maybe' && <HelpCircle size={14} aria-hidden="true" />}
                        {option.value === 'pending' && <Clock size={14} aria-hidden="true" />}
                        {option.value === 'declined' && <X size={14} aria-hidden="true" />}
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="section-header">
                  <h3 className="section-meta" style={{ fontWeight: 700, color: 'var(--color-on-surface)' }}>
                    Participants ({plan.participants.length})
                  </h3>
                  <span className="section-meta tabular-nums">
                    {rsvpCounts.going} Going · {rsvpCounts.maybe} Maybe · {rsvpCounts.pending} Pending ·{' '}
                    {rsvpCounts.declined} Declined
                  </span>
                </div>
                <div className="participants-grid">
                  {plan.participants.map((member) => {
                    const meta = getRsvpMeta(member.rsvp);
                    return (
                      <div key={member.friendId} className="participant-chip">
                        <div className="participant-chip__left">
                          <Avatar
                            src={member.avatarUrl}
                            name={member.name}
                            size="xs"
                            status={
                              member.rsvp === 'going'
                                ? 'available'
                                : member.rsvp === 'declined'
                                  ? 'busy'
                                  : 'pending'
                            }
                          />
                          <span className="participant-chip__name">
                            {member.friendId === user.id ? 'You' : member.name}
                          </span>
                        </div>
                        <Badge tone={meta.tone} size="sm">
                          {meta.label}
                        </Badge>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>

          {/* Group Venue Voting */}
          <Card as="section" variant="elevated" padding="lg" aria-label="Group venue vote">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="section-header">
                <h2 className="section-title">Group vote · Where to go?</h2>
                <Badge tone="amber" size="sm">
                  <span className="tabular-nums">{totalVotes} vote{totalVotes === 1 ? '' : 's'}</span>
                </Badge>
              </div>

              <div className="vote-list">
                {plan.voteOptions.map((option) => {
                  const count = option.voterIds.length;
                  const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                  const iVoted = option.voterIds.includes(user.id);
                  const isLeading = winningOption?.id === option.id && count > 0;

                  return (
                    <button
                      key={option.id}
                      type="button"
                      aria-pressed={iVoted}
                      onClick={() => void voteForOption(option.id)}
                      className={[
                        'vote-option',
                        iVoted && 'vote-option--selected',
                        isLeading && 'vote-option--leading',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      <span
                        className="vote-option__bar"
                        style={{ width: `${percent}%` }}
                        aria-hidden="true"
                      />
                      <div className="vote-option__content">
                        <div className="vote-option__info">
                          <span className="vote-option__title">
                            {option.title} · ₹{option.pricePerPerson}
                          </span>
                          <div className="vote-option__meta">
                            <span>{option.venue}</span>
                            <Badge tone="orange" size="sm">
                              {option.matchPercent}% match
                            </Badge>
                            {iVoted && (
                              <Badge tone="mint" size="sm">
                                Your vote
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="vote-option__tally">
                          {count > 0 && (
                            <AvatarGroup members={getVoters(option.voterIds)} size="xs" max={3} />
                          )}
                          <span className="vote-option__count">
                            {count} vote{count === 1 ? '' : 's'} ({percent}%)
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <Button
                variant="primary"
                size="lg"
                fullWidth
                rightIcon={<ArrowRight size={18} />}
                onClick={() => void handleConfirmAndBook()}
              >
                Confirm winner &amp; book
              </Button>
            </div>
          </Card>
        </div>

        {/* Right Column: Plan Chat */}
        <Card as="aside" variant="elevated" padding="none" className="chat-card" aria-label="Plan chat">
          <div className="chat-card__header">
            <h2 className="section-title" style={{ fontSize: 'var(--text-title-md)' }}>
              Plan chat
            </h2>
            <span className="section-meta tabular-nums">
              {plan.participants.length} members
            </span>
          </div>

          <div className="chat-thread">
            {plan.messages.map((message) => {
              if (message.isSystem) {
                return (
                  <p key={message.id} className="chat-msg--system">
                    {message.text}
                  </p>
                );
              }
              const isSelf = message.senderId === user.id;
              return (
                <div
                  key={message.id}
                  className={isSelf ? 'chat-msg chat-msg--self' : 'chat-msg'}
                >
                  {!isSelf && (
                    <Avatar
                      src={message.senderAvatarUrl}
                      name={message.senderName}
                      size="xs"
                    />
                  )}
                  <div className="chat-bubble-wrap">
                    <div className="chat-bubble">{message.text}</div>
                    <span className="chat-time">
                      {isSelf ? 'You' : message.senderName} · {message.timestamp}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={threadEndRef} />
          </div>

          <div className="chat-footer">
            <div className="chat-quick-chips">
              {QUICK_REPLIES.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  className="chat-quick-btn"
                  onClick={() => void sendMessage(reply)}
                >
                  {reply}
                </button>
              ))}
            </div>
            <form className="chat-form" onSubmit={handleSendChat}>
              <input
                type="text"
                className="chat-input"
                placeholder="Message the plan..."
                aria-label="Message the plan"
                value={chatInput}
                onChange={(event) => setChatInput(event.target.value)}
              />
              <IconButton
                type="submit"
                label="Send message"
                icon={<ArrowUp size={18} />}
                variant="primary"
                size="md"
                disabled={!chatInput.trim()}
              />
            </form>
          </div>
        </Card>
      </div>

      {/* Invite Friends Modal */}
      <Modal
        isOpen={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite friends"
        description={
          invitableFriends.length > 0
            ? 'Add more friends from your circle to vote and split pay.'
            : 'Everyone in your demo circle is already in this plan!'
        }
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Close
            </Button>
            {invitableFriends.length > 0 && (
              <Button variant="primary" onClick={() => void handleConfirmInvite()}>
                Add selected ({pendingInviteIds.length})
              </Button>
            )}
          </>
        }
      >
        {invitableFriends.length > 0 ? (
          <Card variant="default" padding="none" className="friend-select-list">
            {invitableFriends.map((friend) => {
              const checked = pendingInviteIds.includes(friend.id);
              return (
                <button
                  key={friend.id}
                  type="button"
                  aria-pressed={checked}
                  className="friend-select-row"
                  onClick={() =>
                    setPendingInviteIds((prev) =>
                      prev.includes(friend.id)
                        ? prev.filter((id) => id !== friend.id)
                        : [...prev, friend.id]
                    )
                  }
                >
                  <div className="friend-select-row__left">
                    <Avatar src={friend.avatarUrl} name={friend.name} size="sm" />
                    <div className="friend-select-row__text">
                      <span className="friend-select-row__name">{friend.name}</span>
                      <span className="friend-select-row__status">{friend.vibe}</span>
                    </div>
                  </div>
                  <span
                    className={checked ? 'friend-check friend-check--checked' : 'friend-check'}
                    aria-hidden="true"
                  >
                    {checked && <Check size={14} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </Card>
        ) : (
          <Button
            variant="soft"
            fullWidth
            leftIcon={<Link2 size={16} />}
            onClick={() => void handleCopyInvite()}
          >
            Copy shareable invite link
          </Button>
        )}
      </Modal>
    </div>
  );
}
