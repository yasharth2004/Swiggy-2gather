import { AlertCircle, RefreshCw, ShieldAlert } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  LoadingSkeleton,
  Select,
} from '@/components';
import {
  ConversionFunnelChart,
  DonutBreakdownChart,
  InterventionsTable,
  MetricCard,
  RecentOutcomesList,
} from '@/components/analytics';
import { useDemoRole } from '@/context/DemoRoleContext';
import { ROUTES } from '@/routes/paths';
import { analyticsService, isUnauthorizedError, realtimeClient } from '@/services';
import type { AdminAnalyticsSnapshot, AnalyticsDateRange } from '@/types/analytics';

function DashboardSkeleton() {
  return (
    <div className="analytics-page" aria-label="Loading analytics dashboard">
      <div className="kpi-grid">
        {Array.from({ length: 4 }).map((_, index) => (
          <LoadingSkeleton key={index} variant="card" height={116} />
        ))}
      </div>
      <div className="analytics-grid">
        <LoadingSkeleton variant="card" height={320} />
        <LoadingSkeleton variant="card" height={320} />
      </div>
      <LoadingSkeleton variant="card" height={240} />
    </div>
  );
}

export function AdminAnalyticsPage() {
  const { isAdmin, setRole } = useDemoRole();
  const navigate = useNavigate();

  const rangeOptions = analyticsService.getDateRangeOptions();
  const [dateRange, setDateRange] = useState<AnalyticsDateRange>('30d');
  const [snapshot, setSnapshot] = useState<AdminAnalyticsSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async (range: AnalyticsDateRange) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await analyticsService.getDashboardSnapshot(range, {
        role: isAdmin ? 'admin' : 'customer',
      });
      setSnapshot(data);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        setError('Unauthorized: Admin role required to access analytics.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to load analytics.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!isAdmin) return;
    void loadSnapshot(dateRange);

    const unsubscribe = realtimeClient.subscribe('analytics:admin', () => {
      void loadSnapshot(dateRange);
    });
    return unsubscribe;
  }, [dateRange, isAdmin, loadSnapshot]);

  // Demonstration-only client-side role gate.
  // Real RBAC authorization MUST be enforced server-side by the backend API.
  if (!isAdmin) {
    return (
      <EmptyState
        icon={<ShieldAlert size={26} />}
        title="Admin access required (demo check)"
        description="You are currently viewing as a Customer role. In production, real authorization must be enforced by the backend."
        action={
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <Button variant="secondary" onClick={() => navigate(ROUTES.HOME)}>
              Return to app
            </Button>
            <Button variant="primary" onClick={() => setRole('admin')}>
              Switch to Demo Admin
            </Button>
          </div>
        }
      />
    );
  }

  return (
    <div className="analytics-page" id="bi-overview">
      {/* Top Toolbar */}
      <header className="analytics-toolbar">
        <div className="analytics-toolbar__left">
          <h1 className="planning-title">2gather business intelligence</h1>
          <p className="planning-subtitle">
            Group booking funnel, Dineout + Scenes lift, and live momentum outcomes
          </p>
        </div>

        <div className="analytics-toolbar__right">
          <Badge tone="amber" size="md">
            Baseline + live session data
          </Badge>
          <Button
            size="sm"
            variant="secondary"
            leftIcon={<RefreshCw size={14} />}
            onClick={() => void loadSnapshot(dateRange)}
            disabled={isLoading}
          >
            Refresh
          </Button>
          <div className="analytics-range-select">
            <Select
              aria-label="Analytics date range"
              value={dateRange}
              onChange={(event) => setDateRange(event.target.value as AnalyticsDateRange)}
              options={rangeOptions}
            />
          </div>
        </div>
      </header>

      {/* Mock Authorization Transparency Banner */}
      <div className="role-notice" role="note">
        <span>
          <strong>Demo role check active:</strong> Access control on this screen is mocked in the
          frontend for demonstration only. Real authorization must be enforced by the backend.
        </span>
        <Badge tone="mint" size="sm">
          Role: Demo Admin
        </Badge>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : error || !snapshot ? (
        <EmptyState
          icon={<AlertCircle size={24} />}
          title="Couldn't load analytics snapshot"
          description={error ?? 'Please try refreshing the dashboard.'}
          action={
            <Button variant="primary" onClick={() => void loadSnapshot(dateRange)}>
              Retry
            </Button>
          }
        />
      ) : (
        <>
          {/* KPI Row */}
          <section className="kpi-grid" aria-label="Key performance indicators">
            {snapshot.kpis.map((metric) => (
              <MetricCard key={metric.id} metric={metric} />
            ))}
          </section>

          {/* Main 60/40 Analytics Grid */}
          <div className="analytics-grid">
            <div id="bi-funnel">
              <ConversionFunnelChart
                title="Group booking conversion funnel"
                subtitle="End-to-end progression from discovery to locked group payment"
                liftLabel={snapshot.funnelLiftLabel}
                stages={snapshot.funnel}
              />
            </div>

            <Card
              as="article"
              id="bi-crossplatform"
              variant="elevated"
              padding="lg"
              className="analytics-panel"
            >
              <header className="analytics-panel__header">
                <h2 className="section-title">Cross-platform &amp; revenue impact</h2>
              </header>

              <div className="gbv-box">
                <span className="gbv-box__label">{snapshot.revenueImpact.headlineLabel}</span>
                <p className="gbv-box__value tabular-nums">
                  {snapshot.revenueImpact.headlineValue}
                </p>
                <p className="section-meta tabular-nums">{snapshot.revenueImpact.detailNote}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h3 className="section-title" style={{ fontSize: 'var(--text-title-sm)' }}>
                  Dineout vs Scenes activity
                </h3>
                <DonutBreakdownChart
                  centerValue={`${snapshot.revenueImpact.dualBookingPercent}%`}
                  centerLabel="Dual"
                  segments={snapshot.platformBreakdown}
                  ariaLabel={`Dineout versus Scenes breakdown with ${snapshot.revenueImpact.dualBookingPercent} percent dual bookings`}
                />
              </div>
            </Card>
          </div>

          {/* Live Plan Interventions + Recent Booking Outcomes */}
          <div id="bi-momentum" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <InterventionsTable
              title="Live plan momentum interventions"
              statusLabel="Auto-intervention active"
              rows={snapshot.interventions}
            />

            <RecentOutcomesList
              title="Recent booking outcomes"
              subtitle={`Latest confirmed and pending group bookings (${snapshot.rangeLabel})`}
              outcomes={snapshot.recentOutcomes}
            />
          </div>
        </>
      )}
    </div>
  );
}
