import { AlertCircle, ChevronDown, MapPin, RefreshCw, SearchX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Badge,
  BottomSheet,
  Button,
  EmptyState,
  ExperienceCard,
  FilterChips,
  LoadingSkeleton,
  SearchBar,
  Select,
  type FilterChipOption,
} from '@/components';
import { useLocationContext } from '@/context/LocationContext';
import { buildCreatePlanPath } from '@/routes/paths';
import { discoveryService, userService } from '@/services';
import type { BudgetFilter, Experience, Friend, TimeWindow } from '@/types';

type PlatformFilter = 'all' | 'Dineout' | 'Scenes';
type TimeFilter = 'all' | TimeWindow;

const BUDGET_OPTIONS = [
  { value: 'all', label: 'Any budget' },
  { value: 'under500', label: 'Under ₹500' },
  { value: '500to800', label: '₹500 – ₹800' },
  { value: 'over800', label: '₹800+' },
];

const TIME_OPTIONS = [
  { value: 'all', label: 'Any time' },
  { value: 'tonight', label: 'Tonight' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'weekend', label: 'Weekend' },
];

function ExploreSkeleton() {
  return (
    <div className="explore-grid" aria-label="Loading experiences">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="skeleton-card-wrap">
          <LoadingSkeleton variant="card" height={200} />
          <LoadingSkeleton variant="text" width="65%" height={18} />
          <LoadingSkeleton variant="text" width="90%" height={13} />
          <LoadingSkeleton variant="text" width="45%" height={13} />
        </div>
      ))}
    </div>
  );
}

export function ExplorePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { location, openLocationPicker } = useLocationContext();

  const cityParam = searchParams.get('city');
  const queryParam = searchParams.get('q') ?? '';

  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [allExperiences, setAllExperiences] = useState<Experience[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState(queryParam);
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>('all');
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  useEffect(() => {
    setSearchQuery(queryParam);
  }, [queryParam]);

  useEffect(() => {
    let active = true;
    void userService
      .getFriends()
      .then((list) => {
        if (active) setFriends(list);
      })
      .catch(() => {
        // Ignore friends fetch error
      });
    void discoveryService
      .getExperiences({ pageSize: 100 })
      .then((list) => {
        if (active) setAllExperiences(list);
      })
      .catch(() => {
        // Counts will fall back to filtered list
      });
    return () => {
      active = false;
    };
  }, []);

  const loadExperiences = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await discoveryService.getExperiences({
        q: searchQuery.trim() || undefined,
        platform: platformFilter,
        budget: budgetFilter,
        timeWindow: timeFilter,
        pageSize: 50,
      });
      setExperiences(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load experiences.');
    } finally {
      setIsLoading(false);
    }
  }, [searchQuery, platformFilter, budgetFilter, timeFilter]);

  useEffect(() => {
    void loadExperiences();
  }, [loadExperiences]);

  const countSource = allExperiences.length > 0 ? allExperiences : experiences;
  const chipOptions: FilterChipOption[] = useMemo(
    () => [
      { id: 'all', label: 'All', count: countSource.length },
      {
        id: 'Dineout',
        label: 'Dineout',
        count: countSource.filter((item) => item.platform === 'Dineout').length,
      },
      {
        id: 'Scenes',
        label: 'Scenes',
        count: countSource.filter((item) => item.platform === 'Scenes').length,
      },
    ],
    [countSource]
  );

  const filteredExperiences = experiences;

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    platformFilter !== 'all' ||
    budgetFilter !== 'all' ||
    timeFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setPlatformFilter('all');
    setBudgetFilter('all');
    setTimeFilter('all');
  };

  const handleCreatePlan = (experience: Experience) => {
    navigate(buildCreatePlanPath(experience.id), {
      state: { experience },
    });
  };

  const getFriendsByIds = (ids: string[]) =>
    friends.filter((friend) => ids.includes(friend.id));

  return (
    <div className="explore-page">
      {/* Inline location bar for mobile/tablet widths */}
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

      {/* Heading + Search */}
      <section className="explore-header">
        <div className="explore-heading">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <h1 className="explore-title">Explore experiences</h1>
            {cityParam && <Badge tone="orange" size="sm">{cityParam}</Badge>}
          </div>
          <p className="explore-subtitle">
            Curated Dineout &amp; Scenes spots matched to your group around{' '}
            {cityParam ? `${cityParam} (${location.neighborhood})` : location.neighborhood}
          </p>
        </div>

        <div className="explore-search-wrap">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onFilterClick={() => setFilterSheetOpen(true)}
            filterLabel="Open budget and time filters"
          />
        </div>
      </section>

      {/* Primary platform chips + budget/time dropdowns */}
      <section className="explore-toolbar" aria-label="Experience filters">
        <FilterChips
          options={chipOptions}
          selectedId={platformFilter}
          onSelect={(id) => setPlatformFilter(id as PlatformFilter)}
          label="Platform filters"
        />

        <div className="explore-selects">
          <div className="explore-select-compact">
            <Select
              aria-label="Filter by budget"
              value={budgetFilter}
              onChange={(event) => setBudgetFilter(event.target.value as BudgetFilter)}
              options={BUDGET_OPTIONS}
            />
          </div>
          <div className="explore-select-compact">
            <Select
              aria-label="Filter by time"
              value={timeFilter}
              onChange={(event) => setTimeFilter(event.target.value as TimeFilter)}
              options={TIME_OPTIONS}
            />
          </div>
        </div>
      </section>

      {/* Results count / clear */}
      {!isLoading && !error && (
        <div className="explore-results-bar">
          <span className="tabular-nums">
            Showing {filteredExperiences.length} of {countSource.length} experience
            {countSource.length === 1 ? '' : 's'}
          </span>
          {hasActiveFilters && (
            <Button size="sm" variant="ghost" onClick={resetFilters}>
              Clear filters
            </Button>
          )}
        </div>
      )}

      {/* Feed states: Loading / Error / Empty / Results */}
      {isLoading ? (
        <ExploreSkeleton />
      ) : error ? (
        <EmptyState
          icon={<AlertCircle size={24} />}
          title="Unable to load experiences"
          description={error}
          action={
            <Button
              variant="primary"
              leftIcon={<RefreshCw size={16} />}
              onClick={() => void loadExperiences()}
            >
              Retry
            </Button>
          }
        />
      ) : filteredExperiences.length === 0 ? (
        <EmptyState
          icon={<SearchX size={24} />}
          title="No spots match those filters"
          description="Try broadening your search, budget, or time window to see more Dineout and Scenes picks."
          action={
            <Button variant="primary" onClick={resetFilters}>
              Reset all filters
            </Button>
          }
        />
      ) : (
        <section className="explore-grid" aria-label="Experience listings">
          {filteredExperiences.map((experience) => (
            <ExperienceCard
              key={experience.id}
              experience={experience}
              interestedFriends={getFriendsByIds(experience.interestedFriendIds)}
              actionLabel="Create plan"
              onAction={handleCreatePlan}
              onSelect={handleCreatePlan}
            />
          ))}
        </section>
      )}

      {/* Advanced Filters Bottom Sheet */}
      <BottomSheet
        isOpen={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        title="Filter experiences"
        description="Narrow down by platform, budget per person, or timing."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                resetFilters();
                setFilterSheetOpen(false);
              }}
            >
              Reset
            </Button>
            <Button variant="primary" onClick={() => setFilterSheetOpen(false)}>
              Show {filteredExperiences.length} results
            </Button>
          </>
        }
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <FilterChips
            options={chipOptions}
            selectedId={platformFilter}
            onSelect={(id) => setPlatformFilter(id as PlatformFilter)}
            label="Platform"
          />
          <Select
            label="Budget per person"
            value={budgetFilter}
            onChange={(event) => setBudgetFilter(event.target.value as BudgetFilter)}
            options={BUDGET_OPTIONS}
          />
          <Select
            label="When"
            value={timeFilter}
            onChange={(event) => setTimeFilter(event.target.value as TimeFilter)}
            options={TIME_OPTIONS}
          />
        </div>
      </BottomSheet>
    </div>
  );
}
