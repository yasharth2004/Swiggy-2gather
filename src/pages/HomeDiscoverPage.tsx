import { AlertCircle, ChevronDown, MapPin, RefreshCw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AvatarGroup,
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ExperienceCard,
  FriendStatusCard,
  LoadingSkeleton,
  PlanCard,
  useToast,
} from '@/components';
import { useDemoRole } from '@/context/DemoRoleContext';
import { useLocationContext } from '@/context/LocationContext';
import { discoveryService, type HomeFeedPayload } from '@/services';
import { ROUTES, buildCreatePlanPath, buildPlanRoomPath } from '@/routes/paths';
import type { Experience, Friend } from '@/types';

function HomeSkeleton() {
  return (
    <div className="home-page" aria-label="Loading home feed">
      <div className="home-grid">
        <div className="home-col">
          <Card variant="default" padding="md">
            <LoadingSkeleton variant="text" width="40%" height={18} />
            <div className="friends-rail" style={{ marginTop: '16px' }}>
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}
                >
                  <LoadingSkeleton variant="circle" width={56} height={56} />
                  <LoadingSkeleton variant="text" width="75%" height={12} />
                </div>
              ))}
            </div>
          </Card>
          <LoadingSkeleton variant="card" height={96} />
          <LoadingSkeleton variant="card" height={96} />
        </div>
        <div className="home-col">
          <LoadingSkeleton variant="card" height={340} />
        </div>
      </div>
    </div>
  );
}

export function HomeDiscoverPage() {
  const navigate = useNavigate();
  const { user } = useDemoRole();
  const { location, openLocationPicker } = useLocationContext();
  const { showToast } = useToast();

  const [feed, setFeed] = useState<HomeFeedPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null);

  const loadFeed = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await discoveryService.getHomeFeed(location.id);
      setFeed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setIsLoading(false);
    }
  }, [location.id]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const handleCreatePlan = (experience: Experience) => {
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
      availableTonight: true,
      status: 'available',
    };
    const directory = [selfFriend, ...(feed?.friends ?? [])];
    return ids
      .map((id) => directory.find((person) => person.id === id))
      .filter((person): person is NonNullable<typeof person> => Boolean(person));
  };

  if (isLoading) {
    return <HomeSkeleton />;
  }

  if (error || !feed) {
    return (
      <EmptyState
        icon={<AlertCircle size={24} />}
        title="Couldn't load your Discover feed"
        description={error ?? 'Please check your connection and try again.'}
        action={
          <Button variant="primary" leftIcon={<RefreshCw size={16} />} onClick={() => void loadFeed()}>
            Try again
          </Button>
        }
      />
    );
  }

  const featuredExperience = feed.recommended[0];
  const moreRecommendations = feed.recommended.slice(1);
  const freeCount = location.freeFriendsCount;

  return (
    <div className="home-page">
      {/* Inline location selector for mobile/tablet widths where header pill hides */}
      <div className="screen-location-bar">
        <button
          type="button"
          className="screen-location-btn"
          onClick={openLocationPicker}
          aria-label={`Change location, currently ${location.label}`}
        >
          <MapPin size={16} style={{ color: 'var(--color-primary)' }} aria-hidden="true" />
          <span>{location.label}</span>
          <ChevronDown size={16} style={{ color: 'var(--color-on-surface-muted)' }} aria-hidden="true" />
        </button>
      </div>

      {/* Main 2-column Desktop / Stacked Mobile layout */}
      <div className="home-grid">
        {/* Left Column: Friends free tonight + Active plans + Friends' activity */}
        <div className="home-col">
          {/* Friends Free Tonight */}
          <section className="section-block" aria-labelledby="friends-free-heading">
            <div className="section-header">
              <h1 id="friends-free-heading" className="section-title">
                Friends free tonight
              </h1>
              <span className="section-meta tabular-nums">
                {freeCount} free in {location.neighborhood}
              </span>
            </div>

            <Card variant="sunset" padding="sm">
              {feed.friends.length > 0 ? (
                <div className="friends-rail">
                  {feed.friends.map((friend) => (
                    <FriendStatusCard
                      key={friend.id}
                      friend={friend}
                      onClick={(picked) => setSelectedFriend(picked)}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No friends online yet"
                  description="Toggle Down for tonight to let your circle know you're free."
                />
              )}
            </Card>
          </section>

          {/* Active Shared Plans */}
          <section className="section-block" aria-labelledby="active-plans-heading">
            <div className="section-header">
              <div className="section-title-row">
                <h2 id="active-plans-heading" className="section-title">
                  Active plans
                </h2>
                <Badge tone="orange" variant="numeric" aria-label={`${feed.plans.length} active plans`}>
                  {feed.plans.length}
                </Badge>
              </div>
              <Link to={ROUTES.CREATE_PLAN} className="section-link">
                + New plan
              </Link>
            </div>

            {feed.plans.length > 0 ? (
              <div className="plans-stack">
                {feed.plans.map((plan) => (
                  <PlanCard
                    key={plan.id}
                    plan={plan}
                    participants={getFriendsByIds(plan.participantIds)}
                    onClick={(picked) => navigate(buildPlanRoomPath(picked.id))}
                  />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={<Sparkles size={22} />}
                title="No active plans yet"
                description="Pick a restaurant or live event and invite your friends to vote."
                action={
                  <Button variant="primary" onClick={() => navigate(ROUTES.EXPLORE)}>
                    Explore spots
                  </Button>
                }
              />
            )}
          </section>

          {/* Friends' Recent Activity */}
          <section className="section-block" aria-labelledby="friends-activity-heading">
            <h2 id="friends-activity-heading" className="section-title">
              Friends&apos; activity
            </h2>

            <div className="activity-list">
              {feed.activities.map((item) => {
                const relatedExperience = feed.recommended.find(
                  (exp) => exp.id === item.experienceId
                );
                return (
                  <Card key={item.id} as="article" variant="sunset" padding="md">
                    <div className="activity-card">
                      <div className="activity-card__left">
                        <AvatarGroup
                          members={getFriendsByIds(item.friendIds)}
                          size="sm"
                          max={3}
                        />
                        <p className="activity-card__text">
                          {item.actorNames} {item.actionText}{' '}
                          <strong>{item.experienceTitle}</strong> at {item.venueName}
                          <span className="activity-card__time">{item.timeAgo}</span>
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          if (relatedExperience) {
                            handleCreatePlan(relatedExperience);
                          } else {
                            navigate(
                              `${ROUTES.CREATE_PLAN}?experience=${encodeURIComponent(item.experienceId)}`
                            );
                          }
                        }}
                      >
                        Start plan
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Featured Group Match Card */}
        {featuredExperience && (
          <aside className="section-block" aria-labelledby="suggested-heading">
            <div className="section-header">
              <h2 id="suggested-heading" className="section-title">
                Suggested for your group
              </h2>
              <Link to={ROUTES.EXPLORE} className="section-link">
                View all
              </Link>
            </div>

            <ExperienceCard
              experience={featuredExperience}
              interestedFriends={getFriendsByIds(featuredExperience.interestedFriendIds)}
              actionLabel="Plan"
              showCuisine={false}
              onAction={handleCreatePlan}
              onSelect={handleCreatePlan}
            />
          </aside>
        )}
      </div>

      {/* More Recommended Restaurants & Events */}
      {moreRecommendations.length > 0 && (
        <section className="section-block" aria-labelledby="more-picks-heading">
          <div className="section-header">
            <h2 id="more-picks-heading" className="section-title">
              Recommended around {location.neighborhood}
            </h2>
            <Link to={ROUTES.EXPLORE} className="section-link">
              Explore all
            </Link>
          </div>
          <div className="home-recs-grid">
            {moreRecommendations.map((experience) => (
              <ExperienceCard
                key={experience.id}
                experience={experience}
                interestedFriends={getFriendsByIds(experience.interestedFriendIds)}
                actionLabel="Plan"
                onAction={handleCreatePlan}
                onSelect={handleCreatePlan}
              />
            ))}
          </div>
        </section>
      )}

      {/* Friend Quick Action Bottom Sheet */}
      <BottomSheet
        isOpen={Boolean(selectedFriend)}
        onClose={() => setSelectedFriend(null)}
        title={selectedFriend ? selectedFriend.name : ''}
        description={
          selectedFriend
            ? `${selectedFriend.vibe} · ${selectedFriend.subtitle ?? 'Available tonight'}`
            : undefined
        }
        footer={
          selectedFriend && (
            <>
              <Button variant="secondary" onClick={() => setSelectedFriend(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const name = selectedFriend.name;
                  setSelectedFriend(null);
                  showToast({
                    title: `Pinged ${name}`,
                    description: 'Asked if they want to join tonight’s plan.',
                    tone: 'success',
                  });
                }}
              >
                Invite to plan
              </Button>
            </>
          )
        }
      >
        {selectedFriend && (
          <FriendStatusCard friend={selectedFriend} layout="row" />
        )}
      </BottomSheet>
    </div>
  );
}
