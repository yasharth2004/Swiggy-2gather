import { ANALYTICS_RANGE_OPTIONS, MOCK_ANALYTICS_BY_RANGE } from '@/mocks/analyticsData';
import type {
  AdminAnalyticsSnapshot,
  AnalyticsDateRange,
  AnalyticsRangeOption,
} from '@/types/analytics';
import type { UserRole } from '@/types';
import { ApiError, apiClient, shouldUseMockServices } from './apiClient';
import { waitForPendingAuth } from './authService';
import type { AnalyticsService } from './contracts';

const delay = (ms: number) => new Promise((resolve) => globalThis.setTimeout(resolve, ms));

/**
 * AnalyticsService backed by GET /admin/analytics?range=... when live.
 * Server enforces RBAC and returns 403 FORBIDDEN for non-admin users.
 */
export const analyticsService: AnalyticsService = {
  getDateRangeOptions(): AnalyticsRangeOption[] {
    return ANALYTICS_RANGE_OPTIONS;
  },

  async getDashboardSnapshot(
    range: AnalyticsDateRange,
    options?: { role?: UserRole }
  ): Promise<AdminAnalyticsSnapshot> {
    if (!shouldUseMockServices()) {
      await waitForPendingAuth();
      return apiClient.get<AdminAnalyticsSnapshot>('/admin/analytics', {
        query: { range },
      });
    }

    await delay(120);
    if (options?.role && options.role !== 'admin') {
      throw new ApiError(403, {
        code: 'FORBIDDEN',
        message: 'Admin role is required to view business intelligence metrics.',
      });
    }
    return MOCK_ANALYTICS_BY_RANGE[range];
  },
};

export async function resetDemoBackend(): Promise<void> {
  if (!shouldUseMockServices()) {
    await apiClient.post('/demo/reset');
  }
}
