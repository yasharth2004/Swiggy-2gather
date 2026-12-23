import {
  ChevronRight,
  LogIn,
  RotateCcw,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  EmptyState,
  ExperienceCard,
  FriendStatusCard,
  Modal,
  PlanCard,
  Select,
  useToast,
} from '@/components';
import { useDemoRole } from '@/context/DemoRoleContext';
import { useAvailability } from '@/hooks';
import { ROUTES, buildCreatePlanPath, buildPlanRoomPath } from '@/routes/paths';
import {
  bookingService,
  discoveryService,
  planService,
  profilePreferencesStorage,
  resetDemoBackend,
  savedExperiencesService,
  userService,
} from '@/services';
import { toPlanSummary } from '@/services/planEngine';
import type { Experience, Friend, PlanSummary } from '@/types';
import type { BookingRecord, PrivacyPreferences } from '@/types/booking';

type ProfileTab = 'upcoming' | 'past' | 'saved' | 'friends';

export function ProfilePage() {
  const navigate = useNavigate();
  const { user, demoUsers, backendStatus, loginAsDemoUser, isSwitching } = useDemoRole();
  const { showToast } = useToast();
  const { isDownTonight, toggleAvailability } = useAvailability(true);

  const [activeTab, setActiveTab] = useState<ProfileTab>('past');
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [upcomingPlans, setUpcomingPlans] = useState<PlanSummary[]>([]);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [savedExperiences, setSavedExperiences] = useState<Experience[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [recommendedNext, setRecommendedNext] = useState<Experience | null>(null);
  const [prefs, setPrefs] = useState<PrivacyPreferences>(() =>
    profilePreferencesStorage.load()
  );

  const loadProfileData = useCallback(async () => {
    try {
      const [currentUserRes, plansRes, bookingsRes, savedRes, friendsRes, expRes, prefsRes] =
        await Promise.all([
          userService.getCurrentUser().catch(() => null),
          planService.listPlans(),
          bookingService.listBookings(),
          savedExperiencesService.getSavedExperiences(),
          userService.getFriends(),
          discoveryService.getExperiences({ pageSize: 20 }),
          userService.getPrivacyPreferences(),
        ]);

      void currentUserRes;

      setUpcomingPlans(plansRes.map(toPlanSummary));
      setBookings(bookingsRes);
      setSavedExperiences(savedRes);
      setFriends(friendsRes);
      setRecommendedNext(expRes[6] ?? expRes[0] ?? null);
      setPrefs(prefsRes);
    } catch {
      // Keep current state on transient failure
    }
  }, []);

  useEffect(() => {
    void loadProfileData();
  }, [loadProfileData, user.id]);

  const handleResetDemoData = async () => {
    try {
      await resetDemoBackend();
      await planService.resetDemoPlans();
      await bookingService.resetDemoBookings();
      savedExperiencesService.resetSaved();
      const resetPrefs = profilePreferencesStorage.reset();
      setPrefs(resetPrefs);
      await loadProfileData();
      setPrivacyOpen(false);
      showToast({
        title: 'Demo data reset',
        description: 'Restored default plans, bookings, bookmarks, and preferences.',
        tone: 'success',
      });
    } catch {
      showToast({
        title: 'Could not reset demo data',
        tone: 'error',
      });
    }
  };

  const updatePrefs = (patch: Partial<PrivacyPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      void userService.savePrivacyPreferences(next);
      return next;
    });
  };

  const handlePlanExperience = (experience: Experience) => {
    navigate(buildCreatePlanPath(experience.id), {
      state: { experience },
    });
  };

  const getFriendsByIds = (ids: string[]) => {
    const selfFriend: Friend = {
      id: user.id,
      name: user.name,
      vibe: user.vibes[0] ?? 'Outings',
      avatarUrl: user.avatarUrl,
      availableTonight: isDownTonight,
      status: isDownTonight ? 'available' : 'busy',
    };
    const all = [selfFriend, ...friends];
    return ids
      .map((id) => all.find((person) => person.id === id))
      .filter((person): person is NonNullable<typeof person> => Boolean(person));
  };

  const visibilityLabel =
    prefs.visibility === 'friends'
      ? 'Friends only'
      : prefs.visibility === 'close-circle'
        ? 'Close circle'
        : 'Only me';

  return (
    <div className="planning-page">
      {/* Profile Hero Card */}
      <Card as="section" variant="sunset" padding="lg">
        <div className="profile-hero">
          <div className="profile-hero__identity">
            <Avatar
              src={user.avatarUrl}
              name={user.name}
              size="xl"
              ring="sunset"
              status={isDownTonight ? 'available' : 'busy'}
            />
            <div>
              <h1 className="planning-title">{user.name}</h1>
              <p className="planning-subtitle">
                {user.neighborhood} · {bookings.length + 11} outings completed
              </p>
              <div style={{ marginTop: '8px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="status-toggle"
                  aria-pressed={isDownTonight}
                  onClick={() => {
                    toggleAvailability();
                    showToast({
                      title: !isDownTonight ? 'You are down for tonight!' : 'Status set to busy',
                      tone: !isDownTonight ? 'success' : 'info',
                    });
                  }}
                >
                  <span
                    className={
                      isDownTonight
                        ? 'status-dot status-dot--online'
                        : 'status-dot status-dot--offline'
                    }
                    aria-hidden="true"
                  />
                  <span>{isDownTonight ? 'Down for tonight' : 'Busy tonight'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="profile-vibes">
            {user.vibes.map((vibe) => (
              <Badge key={vibe} tone="neutral" size="md">
                {vibe}
              </Badge>
            ))}
          </div>
        </div>
      </Card>

      {/* Segmented Profile Tabs */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className="profile-tabs no-scrollbar"
      >
        {(
          [
            { id: 'upcoming', label: `Upcoming (${upcomingPlans.length})` },
            { id: 'past', label: `Past bookings (${bookings.length})` },
            { id: 'saved', label: `Saved (${savedExperiences.length})` },
            { id: 'friends', label: `Friends (${friends.length})` },
          ] as Array<{ id: ProfileTab; label: string }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={isActive ? 'profile-tab profile-tab--active' : 'profile-tab'}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Main Content Grid */}
      <div className="planning-grid">
        {/* Left Column: Active Tab Panel */}
        <div className="planning-col">
          {activeTab === 'upcoming' && (
            <div className="plans-stack">
              {upcomingPlans.length > 0 ? (
                upcomingPlans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    participants={getFriendsByIds(plan.participantIds)}
                    onClick={(picked) => navigate(buildPlanRoomPath(picked.id))}
                  />
                ))
              ) : (
                <EmptyState
                  title="No upcoming plans"
                  description="Start a shared plan with friends for this weekend."
                  action={
                    <Button variant="primary" onClick={() => navigate(ROUTES.EXPLORE)}>
                      Explore experiences
                    </Button>
                  }
                />
              )}
            </div>
          )}

          {activeTab === 'past' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {bookings.map((booking) => (
                <Card key={booking.id} as="article" variant="elevated" padding="none" className="memory-card">
                  <div className="memory-card__media">
                    <img
                      src={booking.imageUrl}
                      alt={booking.experienceTitle}
                      className="memory-card__img"
                    />
                    <span className="g-exp-card__top-left">
                      <Badge tone="glass" size="sm">
                        Checked in · {booking.paidCount}/{booking.totalSpots}
                      </Badge>
                    </span>
                    <span className="g-exp-card__top-right">
                      <Badge tone="mint" size="sm">
                        <Star size={12} fill="currentColor" aria-hidden="true" />
                        <span>{booking.rating ? `${booking.rating} rating` : 'Confirmed'}</span>
                      </Badge>
                    </span>
                  </div>
                  <div className="memory-card__body">
                    <div>
                      <h2 className="section-title">{booking.planTitle}</h2>
                      <p className="planning-subtitle">
                        {booking.dateLabel} · {booking.platform} · Ref #{booking.reference}
                      </p>
                    </div>
                    <div className="memory-card__footer">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <AvatarGroup members={booking.members} size="xs" max={4} />
                        <span className="section-meta">{booking.members.length} friends</span>
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => navigate(`${ROUTES.CREATE_PLAN}?experience=${encodeURIComponent(booking.experienceId)}`)}
                      >
                        Plan again
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          {activeTab === 'saved' && (
            <div className="home-recs-grid" style={{ gridTemplateColumns: '1fr' }}>
              {savedExperiences.length > 0 ? (
                savedExperiences.map((experience) => (
                  <ExperienceCard
                    key={experience.id}
                    experience={experience}
                    interestedFriends={getFriendsByIds(experience.interestedFriendIds)}
                    actionLabel="Start plan"
                    onAction={handlePlanExperience}
                    onSelect={handlePlanExperience}
                  />
                ))
              ) : (
                <EmptyState
                  title="No saved experiences yet"
                  description="Bookmark dining spots or live events on the landing page to see them here."
                  action={
                    <Button variant="primary" onClick={() => navigate(ROUTES.EXPLORE)}>
                      Explore experiences
                    </Button>
                  }
                />
              )}
            </div>
          )}

          {activeTab === 'friends' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {friends.map((friend) => (
                <FriendStatusCard
                  key={friend.id}
                  friend={friend}
                  layout="row"
                  action={
                    <Button
                      size="sm"
                      variant="soft"
                      onClick={() =>
                        showToast({
                          title: `Pinged ${friend.name}`,
                          description: 'Asked if they want to grab dinner or catch a show.',
                          tone: 'success',
                        })
                      }
                    >
                      Ping
                    </Button>
                  }
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Column: Experience Loop Recommendation + Presence & Privacy Settings */}
        <aside className="planning-col">
          {recommendedNext && (
          <section className="section-block" aria-label="Next experience recommendation">
            <h2 className="section-title" style={{ fontSize: 'var(--text-title-sm)', color: 'var(--color-on-surface-muted)' }}>
              Based on your last outing
            </h2>
            <Card variant="elevated" padding="md">
              <div className="selected-exp">
                <img
                  src={recommendedNext.imageUrl}
                  alt={recommendedNext.title}
                  className="selected-exp__img"
                />
                <div className="selected-exp__info">
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <Badge tone="orange" size="sm">{recommendedNext.platform}</Badge>
                    <Badge tone="mint" size="sm">{recommendedNext.matchPercent}% match</Badge>
                  </div>
                  <h3 className="selected-exp__title">{recommendedNext.title}</h3>
                  <p className="selected-exp__meta">
                    {recommendedNext.neighborhood} · ₹{recommendedNext.pricePerPerson}/person
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() => handlePlanExperience(recommendedNext)}
                >
                  Start plan
                </Button>
              </div>
            </Card>
          </section>
          )}

          <button
            type="button"
            onClick={() => setPrivacyOpen(true)}
            className="g-card g-card--elevated g-card--pad-md g-card--interactive"
            style={{ width: '100%', textAlign: 'left' }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                <span className="method-option__icon" aria-hidden="true">
                  <ShieldCheck size={18} />
                </span>
                <div>
                  <p className="spot-row__name">Presence &amp; privacy settings</p>
                  <p className="spot-row__meta">
                    {visibilityLabel} · Auto-expire {prefs.autoExpireHours}h
                  </p>
                </div>
              </div>
              <ChevronRight size={20} style={{ color: 'var(--color-on-surface-muted)' }} aria-hidden="true" />
            </div>
          </button>

          <Card variant="elevated" padding="md" className="profile-switcher-card">
            <div className="profile-switcher-card__header">
              <div>
                <p className="spot-row__name">Switch user</p>
                <p className="spot-row__meta">Test permissions and live sync per tab</p>
              </div>
              <Badge
                tone={
                  backendStatus === 'live'
                    ? 'mint'
                    : backendStatus === 'mock'
                      ? 'orange'
                      : 'amber'
                }
                size="sm"
              >
                {backendStatus === 'live'
                  ? 'Backend connected'
                  : backendStatus === 'mock'
                    ? 'Mock mode'
                    : 'Offline'}
              </Badge>
            </div>

            <Select
              aria-label="Switch demo user"
              value={user.id}
              disabled={isSwitching}
              onChange={(event) => {
                const nextUserId = event.target.value;
                void loginAsDemoUser(nextUserId)
                  .then((session) => {
                    showToast({
                      title: `Switched to ${session.user.name.split(' ')[0]}`,
                      description: `Viewing as ${session.user.role === 'admin' ? 'Admin' : 'Member'}.`,
                      tone: 'success',
                    });
                  })
                  .catch((err) => {
                    showToast({
                      title: 'Could not switch user',
                      description:
                        err instanceof Error ? err.message : 'Backend session request failed.',
                      tone: 'error',
                    });
                  });
              }}
              options={demoUsers.map((person) => ({
                value: person.id,
                label:
                  person.label ||
                  `${person.name.split(' ')[0]} — ${
                    person.role === 'admin' ? 'Admin (Host)' : 'Member'
                  }`,
              }))}
            />

            <div className="profile-switcher-card__actions">
              <span className="section-meta">
                Active role: <strong>{user.role === 'admin' ? 'Admin' : 'Member'}</strong>
              </span>
              <Link to={ROUTES.LOGIN} className="login-back-link">
                <LogIn size={14} aria-hidden="true" />
                <span>Full login screen</span>
              </Link>
            </div>
          </Card>
        </aside>
      </div>

      {/* Privacy & Presence Preferences Modal */}
      <Modal
        isOpen={privacyOpen}
        onClose={() => setPrivacyOpen(false)}
        title="Presence & privacy settings"
        description="Control who can see when you are free and receive plan nudges."
        footer={
          <Button
            variant="primary"
            onClick={() => {
              setPrivacyOpen(false);
              showToast({ title: 'Preferences saved', tone: 'success' });
            }}
          >
            Done
          </Button>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Select
            label="Who can see my availability"
            value={prefs.visibility}
            onChange={(event) =>
              updatePrefs({ visibility: event.target.value as PrivacyPreferences['visibility'] })
            }
            options={[
              { value: 'friends', label: 'Friends only' },
              { value: 'close-circle', label: 'Close circle (4 friends)' },
              { value: 'only-me', label: 'Only me (hidden)' },
            ]}
          />

          <Select
            label="Auto-expire Down for tonight status"
            value={String(prefs.autoExpireHours)}
            onChange={(event) =>
              updatePrefs({
                autoExpireHours: Number(event.target.value) as PrivacyPreferences['autoExpireHours'],
              })
            }
            options={[
              { value: '2', label: 'After 2 hours' },
              { value: '4', label: 'After 4 hours' },
              { value: '8', label: 'After 8 hours' },
            ]}
          />

          <div>
            <div className="pref-row">
              <div>
                <p className="pref-row__title">Share saved spots</p>
                <p className="pref-row__desc">Appear in friends&apos; recent activity feed</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showActivityToFriends}
                aria-label="Share saved spots with friends"
                className="g-switch"
                onClick={() => updatePrefs({ showActivityToFriends: !prefs.showActivityToFriends })}
              >
                <span className="g-switch__thumb" />
              </button>
            </div>

            <div className="pref-row">
              <div>
                <p className="pref-row__title">Allow momentum nudges</p>
                <p className="pref-row__desc">Let friends ping you when a vote is closing</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.allowNudges}
                aria-label="Allow momentum nudges"
                className="g-switch"
                onClick={() => updatePrefs({ allowNudges: !prefs.allowNudges })}
              >
                <span className="g-switch__thumb" />
              </button>
            </div>

            <div className="pref-row">
              <div>
                <p className="pref-row__title">Nearby availability</p>
                <p className="pref-row__desc">Show your neighborhood tag on Discover</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={prefs.showNearbyAvailability}
                aria-label="Show nearby availability"
                className="g-switch"
                onClick={() => updatePrefs({ showNearbyAvailability: !prefs.showNearbyAvailability })}
              >
                <span className="g-switch__thumb" />
              </button>
            </div>
          </div>

          <div
            style={{
              paddingTop: '12px',
              borderTop: '1px solid var(--color-outline)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <p className="pref-row__desc">Restore seeded hackathon demo data in localStorage.</p>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<RotateCcw size={14} />}
              onClick={() => void handleResetDemoData()}
            >
              Reset Demo
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
