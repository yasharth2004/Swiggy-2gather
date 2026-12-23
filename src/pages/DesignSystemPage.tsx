import {
  Bell,
  CalendarPlus,
  Heart,
  MapPin,
  SearchX,
  Share2,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useState } from 'react';
import {
  Avatar,
  AvatarGroup,
  Badge,
  BottomSheet,
  Button,
  Card,
  EmptyState,
  ExperienceCard,
  FilterChips,
  FriendStatusCard,
  IconButton,
  Input,
  LoadingSkeleton,
  Modal,
  PlanCard,
  SearchBar,
  Select,
  useToast,
} from '@/components';
import { MOCK_ACTIVE_PLANS, MOCK_EXPERIENCES, MOCK_FRIENDS } from '@/mocks';

const FILTER_OPTIONS = [
  { id: 'all', label: 'All', count: 4 },
  { id: 'Dineout', label: 'Dineout', count: 2 },
  { id: 'Scenes', label: 'Scenes', count: 2 },
  { id: 'under500', label: 'Under ₹500', count: 2 },
];

export function DesignSystemPage() {
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [city, setCity] = useState('indiranagar');
  const [planName, setPlanName] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);

  const filteredExperiences = MOCK_EXPERIENCES.filter((exp) => {
    const matchesQuery =
      !search.trim() ||
      exp.title.toLowerCase().includes(search.toLowerCase()) ||
      exp.neighborhood.toLowerCase().includes(search.toLowerCase());
    if (!matchesQuery) return false;
    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'under500') return exp.pricePerPerson <= 500;
    return exp.platform === selectedFilter;
  });

  const getFriendsByIds = (ids: string[]) =>
    ids
      .map((id) => MOCK_FRIENDS.find((friend) => friend.id === id))
      .filter((friend): friend is NonNullable<typeof friend> => Boolean(friend));

  return (
    <div className="placeholder-page">
      <Card variant="sunset" padding="lg">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="placeholder-meta">
            <Badge tone="orange">Design System</Badge>
            <Badge tone="mint">21 components</Badge>
            <Badge tone="neutral">Responsive · Accessible</Badge>
          </div>
          <h1 className="placeholder-title">2gather UI Kit</h1>
          <p className="placeholder-subtitle">
            Reusable React + TypeScript components built from the Sunset and Swiggy Dineout reference screens. Resize between mobile (390px), tablet (768px), and desktop (1280px+) to verify responsive behavior.
          </p>
        </div>
      </Card>

      {/* Buttons & IconButtons */}
      <Card variant="elevated" padding="lg">
        <h2 className="placeholder-section-title">Buttons &amp; IconButtons</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center', marginBottom: '16px' }}>
          <Button variant="primary" leftIcon={<CalendarPlus size={16} />}>Start plan</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="soft">Soft peach</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Cancel spot</Button>
          <Button variant="primary" size="sm">Small</Button>
          <Button variant="primary" size="lg">Large</Button>
          <Button variant="primary" isLoading>Saving</Button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
          <IconButton label="Notifications" icon={<Bell size={18} />} showDot />
          <IconButton label="Favorite" icon={<Heart size={18} />} variant="soft" />
          <IconButton label="Share plan" icon={<Share2 size={18} />} variant="primary" />
          <IconButton label="Sparkle action" icon={<Sparkles size={18} />} variant="ghost" />
        </div>
      </Card>

      {/* Badges & Avatars */}
      <div className="placeholder-grid">
        <Card variant="elevated" padding="lg">
          <h2 className="placeholder-section-title">Badges</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <Badge tone="orange">89% group match</Badge>
            <Badge tone="warning-gradient">Voting ends in 2h</Badge>
            <Badge tone="mint">Spot locked</Badge>
            <Badge tone="amber">Few seats left</Badge>
            <Badge tone="danger">Cancelled</Badge>
            <Badge tone="glass">Scenes</Badge>
            <Badge tone="neutral">Indiranagar</Badge>
            <Badge tone="orange" variant="numeric" aria-label="2 active plans">2</Badge>
            <Badge tone="orange" variant="dot" aria-label="New activity" />
          </div>
        </Card>

        <Card variant="elevated" padding="lg">
          <h2 className="placeholder-section-title">Avatars &amp; AvatarGroup</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center' }}>
            <Avatar src={MOCK_FRIENDS[0].avatarUrl} name="Rahul" size="lg" ring="sunset" status="available" />
            <Avatar src={MOCK_FRIENDS[1].avatarUrl} name="Ananya" size="md" ring="emerald" status="available" />
            <Avatar src={MOCK_FRIENDS[2].avatarUrl} name="Kabir" size="md" status="pending" />
            <Avatar name="Dev Patel" size="md" />
            <AvatarGroup members={MOCK_FRIENDS} max={3} size="sm" />
          </div>
        </Card>
      </div>

      {/* FriendStatusCard */}
      <Card variant="elevated" padding="lg">
        <h2 className="placeholder-section-title">FriendStatusCard</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
            gap: '8px',
            marginBottom: '16px',
          }}
        >
          {MOCK_FRIENDS.map((friend) => (
            <FriendStatusCard
              key={friend.id}
              friend={friend}
              onClick={(selected) =>
                showToast({
                  title: `Invited ${selected.name}`,
                  description: `${selected.name} is ${selected.vibe.toLowerCase()} tonight.`,
                  tone: 'success',
                })
              }
            />
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {MOCK_FRIENDS.slice(0, 2).map((friend) => (
            <FriendStatusCard
              key={`row-${friend.id}`}
              friend={friend}
              layout="row"
              action={
                <Button
                  size="sm"
                  variant="soft"
                  onClick={() =>
                    showToast({ title: `Nudged ${friend.name}`, tone: 'info' })
                  }
                >
                  Nudge
                </Button>
              }
            />
          ))}
        </div>
      </Card>

      {/* PlanCard */}
      <section>
        <h2 className="placeholder-section-title">PlanCard</h2>
        <div className="placeholder-grid">
          {MOCK_ACTIVE_PLANS.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              participants={getFriendsByIds(plan.participantIds)}
              onClick={(selected) =>
                showToast({
                  title: selected.title,
                  description: selected.dateLabel,
                  tone: 'info',
                })
              }
            />
          ))}
        </div>
      </section>

      {/* SearchBar, FilterChips & ExperienceCard */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 className="placeholder-section-title" style={{ marginBottom: 0 }}>
            SearchBar, FilterChips &amp; ExperienceCard
          </h2>
          <div style={{ width: '100%', maxWidth: '400px' }}>
            <SearchBar
              value={search}
              onChange={setSearch}
              onFilterClick={() => setSheetOpen(true)}
            />
          </div>
        </div>

        <FilterChips
          options={FILTER_OPTIONS}
          selectedId={selectedFilter}
          onSelect={setSelectedFilter}
          label="Filter experiences"
        />

        {filteredExperiences.length > 0 ? (
          <div className="placeholder-grid placeholder-grid--3">
            {filteredExperiences.map((experience) => (
              <ExperienceCard
                key={experience.id}
                experience={experience}
                interestedFriends={getFriendsByIds(experience.interestedFriendIds ?? [])}
                onSelect={(exp) =>
                  showToast({ title: exp.title, description: `${exp.platform} · ₹${exp.pricePerPerson}/person`, tone: 'info' })
                }
                onAction={(exp) =>
                  showToast({
                    title: 'Plan draft started',
                    description: `${exp.title} added to Create Shared Plan.`,
                    tone: 'success',
                  })
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<SearchX size={24} />}
            title="No matching experiences"
            description="Try clearing your search or switching back to all categories."
            action={
              <Button variant="secondary" onClick={() => { setSearch(''); setSelectedFilter('all'); }}>
                Reset filters
              </Button>
            }
          />
        )}
      </section>

      {/* Form Controls & Overlays */}
      <div className="placeholder-grid">
        <Card variant="elevated" padding="lg">
          <h2 className="placeholder-section-title">Input &amp; Select</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Input
              label="Plan name"
              placeholder="e.g. Saturday rooftop dinner"
              value={planName}
              onChange={(event) => setPlanName(event.target.value)}
              leftIcon={<Utensils size={16} />}
              hint="Shown to everyone invited in the Plan Room."
            />
            <Select
              label="Neighborhood"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              options={[
                { value: 'indiranagar', label: 'Indiranagar, Bengaluru' },
                { value: 'koramangala', label: 'Koramangala, Bengaluru' },
                { value: 'hsr', label: 'HSR Layout, Bengaluru' },
              ]}
            />
            <Input
              label="Group budget"
              defaultValue="150"
              error="Minimum budget per person is ₹250."
              leftIcon={<MapPin size={16} />}
            />
          </div>
        </Card>

        <Card variant="elevated" padding="lg">
          <h2 className="placeholder-section-title">Overlays, Feedback &amp; Skeletons</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
            <Button variant="secondary" onClick={() => setModalOpen(true)}>
              Open Modal
            </Button>
            <Button variant="soft" onClick={() => setSheetOpen(true)}>
              Open BottomSheet
            </Button>
            <Button
              variant="primary"
              onClick={() =>
                showToast({
                  title: 'Spot locked!',
                  description: 'All 4 friends confirmed for Saturday night.',
                  tone: 'success',
                })
              }
            >
              Show Toast
            </Button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <LoadingSkeleton variant="circle" width={42} height={42} />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <LoadingSkeleton variant="text" width="55%" />
                <LoadingSkeleton variant="text" width="85%" />
              </div>
            </div>
            <LoadingSkeleton variant="card" height={72} />
          </div>
        </Card>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Invite friends to plan"
        description="Press Escape or click outside to close."
        footer={
          <>
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setModalOpen(false);
                showToast({ title: 'Invites sent', description: '4 friends notified.', tone: 'success' });
              }}
            >
              Send invites
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {MOCK_FRIENDS.slice(0, 3).map((friend) => (
            <FriendStatusCard key={`modal-${friend.id}`} friend={friend} layout="row" />
          ))}
        </div>
      </Modal>

      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="Refine experiences"
        description="Filter by vibe, neighborhood, or budget."
        footer={
          <>
            <Button variant="secondary" onClick={() => { setSelectedFilter('all'); setSheetOpen(false); }}>
              Reset
            </Button>
            <Button variant="primary" onClick={() => setSheetOpen(false)}>
              Apply filters
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <Select
            label="Area"
            value={city}
            onChange={(event) => setCity(event.target.value)}
            options={[
              { value: 'indiranagar', label: 'Indiranagar' },
              { value: 'koramangala', label: 'Koramangala' },
            ]}
          />
          <FilterChips
            options={FILTER_OPTIONS}
            selectedId={selectedFilter}
            onSelect={setSelectedFilter}
          />
        </div>
      </BottomSheet>
    </div>
  );
}
