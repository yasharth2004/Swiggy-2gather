import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Link2,
  QrCode,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Avatar,
  Badge,
  Button,
  Card,
  IconButton,
  Input,
  LoadingSkeleton,
  Modal,
  useToast,
} from '@/components';
import { ROUTES } from '@/routes/paths';
import { discoveryService, planService, userService } from '@/services';
import type { Experience, Friend } from '@/types';
import { createIdempotencyKey } from '@/utils/submissionGuard';
import { validatePlanDraft } from '@/utils/validation';

interface CreatePlanLocationState {
  experience?: Experience;
}

const MIN_BUDGET = 100;
const MAX_BUDGET = 1500;
const DEFAULT_DATE = '2026-12-19';
const DEFAULT_TIME = '19:30';

export function CreateSharedPlanPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { showToast } = useToast();

  const state = (location.state as CreatePlanLocationState | null) ?? null;
  const experienceId = searchParams.get('experience');

  const [friends, setFriends] = useState<Friend[]>([]);
  const [selectedExperience, setSelectedExperience] = useState<Experience | null>(
    state?.experience ?? null
  );
  const [hasMissingExperienceParam, setHasMissingExperienceParam] = useState(false);
  const [isLoaded, setIsLoaded] = useState(Boolean(state?.experience));

  const [planTitle, setPlanTitle] = useState('Saturday night out');
  const [titleError, setTitleError] = useState<string | undefined>();
  const [date, setDate] = useState(DEFAULT_DATE);
  const [time, setTime] = useState(DEFAULT_TIME);
  const [budgetMin, setBudgetMin] = useState(300);
  const [budgetMax, setBudgetMax] = useState(650);
  const [selectedFriendIds, setSelectedFriendIds] = useState<string[]>([]);
  const [qrOpen, setQrOpen] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const idempotencyKeyRef = useRef<string>(createIdempotencyKey('plan'));

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [friendList, expList] = await Promise.all([
          userService.getFriends(),
          discoveryService.getExperiences({ pageSize: 50 }),
        ]);
        if (!active) return;
        setFriends(friendList);

        let chosen = state?.experience ?? null;
        if (!chosen && experienceId) {
          const match = expList.find((item) => item.id === experienceId) ?? null;
          if (match) {
            chosen = match;
            setHasMissingExperienceParam(false);
          } else {
            setHasMissingExperienceParam(true);
            chosen = expList[0] ?? null;
          }
        } else if (!chosen) {
          chosen = expList[0] ?? null;
        }

        if (chosen) {
          setSelectedExperience(chosen);
          setBudgetMin(Math.max(MIN_BUDGET, Math.floor((chosen.pricePerPerson * 0.6) / 50) * 50));
          setBudgetMax(Math.min(MAX_BUDGET, Math.ceil((chosen.pricePerPerson + 200) / 50) * 50));
          setSelectedFriendIds(
            chosen.interestedFriendIds.length > 0
              ? chosen.interestedFriendIds
              : friendList.slice(0, 3).map((friend) => friend.id)
          );
        } else {
          setSelectedFriendIds(friendList.slice(0, 3).map((friend) => friend.id));
        }
      } finally {
        if (active) setIsLoaded(true);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [experienceId, state?.experience]);

  const previewInviteUrl = `${typeof window !== 'undefined' ? window.location.origin : 'https://gather.app'}/plans/new?experience=${encodeURIComponent(selectedExperience?.id ?? '')}`;

  const toggleFriend = (friendId: string) => {
    setSelectedFriendIds((prev) =>
      prev.includes(friendId)
        ? prev.filter((id) => id !== friendId)
        : [...prev, friendId]
    );
  };

  const handleMinBudgetChange = (value: number) => {
    setBudgetMin(Math.min(value, budgetMax - 50));
  };

  const handleMaxBudgetChange = (value: number) => {
    setBudgetMax(Math.max(value, budgetMin + 50));
  };

  const handleReset = () => {
    setPlanTitle('Saturday night out');
    setTitleError(undefined);
    setDate(DEFAULT_DATE);
    setTime(DEFAULT_TIME);
    setBudgetMin(300);
    setBudgetMax(650);
    setSelectedFriendIds(friends.slice(0, 3).map((friend) => friend.id));
    showToast({ title: 'Draft reset', tone: 'info' });
  };

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(previewInviteUrl);
      showToast({
        title: 'Invite link copied',
        description: 'Share it in WhatsApp or group chat.',
        tone: 'success',
      });
    } catch {
      showToast({
        title: 'Invite link ready',
        description: previewInviteUrl,
        tone: 'info',
      });
    }
  };

  const handleLaunchPlan = async () => {
    if (isLaunching || !selectedExperience) return;

    const validation = validatePlanDraft({
      title: planTitle,
      date,
      time,
      budgetMin,
      budgetMax,
    });
    if (!validation.valid) {
      setTitleError(validation.fieldErrors.title);
      showToast({
        title: 'Check plan details',
        description: Object.values(validation.fieldErrors)[0],
        tone: 'error',
      });
      return;
    }

    setIsLaunching(true);
    try {
      const created = await planService.createPlan(
        {
          title: planTitle,
          date,
          time,
          budgetMin,
          budgetMax,
          selectedExperience,
          invitedFriendIds: selectedFriendIds,
        },
        idempotencyKeyRef.current
      );

      showToast({
        title: 'Plan room launched!',
        description: `Invited ${selectedFriendIds.length} friend${selectedFriendIds.length === 1 ? '' : 's'} to ${created.title}.`,
        tone: 'success',
      });

      navigate(`/plans/${created.id}`);
    } catch (err) {
      showToast({
        title: 'Could not launch plan',
        description: err instanceof Error ? err.message : 'Please try again.',
        tone: 'error',
      });
    } finally {
      setIsLaunching(false);
    }
  };

  if (!isLoaded || !selectedExperience) {
    return (
      <div className="planning-page" aria-label="Loading plan builder">
        <LoadingSkeleton variant="card" height={76} />
        <div className="planning-grid">
          <LoadingSkeleton variant="card" height={340} />
          <LoadingSkeleton variant="card" height={340} />
        </div>
      </div>
    );
  }

  const rangeLeftPercent = ((budgetMin - MIN_BUDGET) / (MAX_BUDGET - MIN_BUDGET)) * 100;
  const rangeRightPercent = 100 - ((budgetMax - MIN_BUDGET) / (MAX_BUDGET - MIN_BUDGET)) * 100;

  return (
    <div className="planning-page">
      <header className="planning-header">
        <div className="planning-header__left">
          <IconButton
            label="Go back"
            icon={<ArrowLeft size={18} />}
            variant="surface"
            onClick={() => navigate(-1)}
          />
          <div>
            <h1 className="planning-title">Create shared plan</h1>
            <p className="planning-subtitle">
              Set your group budget, pick a time, and invite friends
            </p>
          </div>
        </div>

        <Button
          variant="soft"
          size="sm"
          leftIcon={<RotateCcw size={14} />}
          onClick={handleReset}
        >
          Reset
        </Button>
      </header>

      <div className="planning-grid">
        {/* Left Column: Selected Experience + Plan Details */}
        <div className="planning-col">
          {hasMissingExperienceParam && (
            <div className="sim-notice" role="status">
              <span>
                The experience link you opened wasn&apos;t found in the demo catalog, so we loaded{' '}
                <strong>{selectedExperience.title}</strong> instead. You can change it anytime.
              </span>
            </div>
          )}
          <Card as="section" variant="sunset" padding="md" aria-label="Selected experience">
            <div className="selected-exp">
              <img
                src={selectedExperience.imageUrl}
                alt={selectedExperience.title}
                className="selected-exp__img"
              />
              <div className="selected-exp__info">
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <Badge tone="orange" size="sm">{selectedExperience.platform}</Badge>
                  <Badge tone="mint" size="sm">{selectedExperience.matchPercent}% match</Badge>
                </div>
                <h2 className="selected-exp__title">{selectedExperience.title}</h2>
                <p className="selected-exp__meta">
                  {selectedExperience.venue} · ₹{selectedExperience.pricePerPerson}/person
                </p>
              </div>
              <Link to={ROUTES.EXPLORE} className="section-link">
                Change
              </Link>
            </div>
          </Card>

          <Card as="section" variant="elevated" padding="lg" aria-label="Plan details">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <Input
                label="Plan name"
                value={planTitle}
                onChange={(event) => {
                  setPlanTitle(event.target.value);
                  if (titleError) setTitleError(undefined);
                }}
                placeholder="e.g. Saturday night out"
                error={titleError}
              />

              <div className="form-grid-2">
                <Input
                  label="Date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  leftIcon={<Calendar size={16} />}
                />
                <Input
                  label="Time"
                  type="time"
                  value={time}
                  onChange={(event) => setTime(event.target.value)}
                  leftIcon={<Clock size={16} />}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div className="budget-head">
                  <span className="g-field__label">Budget / person</span>
                  <span className="budget-value">
                    ₹{budgetMin} – ₹{budgetMax}
                  </span>
                </div>
                <div className="budget-slider">
                  <div className="budget-slider__track">
                    <div
                      className="budget-slider__fill"
                      style={{ left: `${rangeLeftPercent}%`, right: `${rangeRightPercent}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={MIN_BUDGET}
                    max={MAX_BUDGET}
                    step={50}
                    value={budgetMin}
                    onChange={(event) => handleMinBudgetChange(Number(event.target.value))}
                    aria-label="Minimum budget per person"
                    className="budget-slider__input"
                  />
                  <input
                    type="range"
                    min={MIN_BUDGET}
                    max={MAX_BUDGET}
                    step={50}
                    value={budgetMax}
                    onChange={(event) => handleMaxBudgetChange(Number(event.target.value))}
                    aria-label="Maximum budget per person"
                    className="budget-slider__input"
                  />
                </div>
                <p className="g-field__hint">
                  Drag sliders to set your group comfort range (₹{MIN_BUDGET} – ₹{MAX_BUDGET}).
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Invite Friends + Actions */}
        <aside className="planning-col" aria-label="Invite friends">
          <div className="section-header">
            <h2 className="section-title">Invite friends</h2>
            <Badge tone="orange" size="sm">
              <span className="tabular-nums">{selectedFriendIds.length} selected</span>
            </Badge>
          </div>

          <Card variant="elevated" padding="none" className="friend-select-list">
            {friends.map((friend) => {
              const isSelected = selectedFriendIds.includes(friend.id);
              const status = friend.status ?? (friend.availableTonight ? 'available' : 'busy');
              return (
                <button
                  key={friend.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleFriend(friend.id)}
                  className="friend-select-row"
                >
                  <div className="friend-select-row__left">
                    <Avatar
                      src={friend.avatarUrl}
                      name={friend.name}
                      size="md"
                      status={status}
                    />
                    <div className="friend-select-row__text">
                      <span className="friend-select-row__name">{friend.name}</span>
                      <span
                        className={
                          status === 'available'
                            ? 'friend-select-row__status friend-select-row__status--ok'
                            : 'friend-select-row__status'
                        }
                      >
                        {friend.subtitle ?? friend.vibe}
                      </span>
                    </div>
                  </div>
                  <span
                    className={
                      isSelected ? 'friend-check friend-check--checked' : 'friend-check'
                    }
                    aria-hidden="true"
                  >
                    {isSelected && <Check size={14} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </Card>

          <div className="invite-actions-row">
            <Button
              variant="soft"
              leftIcon={<Link2 size={16} />}
              onClick={() => void handleCopyInvite()}
            >
              Copy invite link
            </Button>
            <Button
              variant="soft"
              leftIcon={<QrCode size={16} />}
              onClick={() => setQrOpen(true)}
            >
              Share QR code
            </Button>
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            isLoading={isLaunching}
            rightIcon={<ArrowRight size={18} />}
            onClick={() => void handleLaunchPlan()}
          >
            Launch plan room
          </Button>
        </aside>
      </div>

      <Modal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Share invite link"
        description="Send this link directly to your group chat so friends can join and vote."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setQrOpen(false)}>Close</Button>
            <Button variant="primary" onClick={() => void handleCopyInvite()}>
              Copy link
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'center', textAlign: 'center' }}>
          <div
            style={{
              width: 148,
              height: 148,
              borderRadius: 'var(--radius-card)',
              background: 'var(--color-peach-wash)',
              border: '1px solid var(--color-peach-border)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-primary)',
            }}
            aria-label="QR invite code placeholder"
          >
            <QrCode size={96} strokeWidth={1.6} />
          </div>
          <code className="placeholder-list__code">{previewInviteUrl}</code>
        </div>
      </Modal>
    </div>
  );
}
