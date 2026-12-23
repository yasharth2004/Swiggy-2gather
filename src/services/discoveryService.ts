import {
  MOCK_ACTIVITIES,
  MOCK_EXPERIENCES,
  MOCK_FRIENDS,
  MOCK_LOCATIONS,
} from '@/mocks';
import type {
  CityLocation,
  Experience,
  ExperienceQueryParams,
  PaginatedResponse,
} from '@/types';
import { apiClient, shouldUseMockServices } from './apiClient';
import type { DiscoveryService, HomeFeedPayload } from './contracts';
import { toPlanSummary } from './planEngine';
import { planStorage } from './planStorage';

const delay = (ms: number) => new Promise((resolve) => globalThis.setTimeout(resolve, ms));

/**
 * DiscoveryService powering Home / Discover and Explore.
 * Uses GET /discovery/* endpoints when VITE_USE_MOCK_SERVICES=false.
 */
export const discoveryService: DiscoveryService = {
  async getLocations(): Promise<CityLocation[]> {
    if (!shouldUseMockServices()) {
      return apiClient.get<CityLocation[]>('/discovery/locations');
    }
    return MOCK_LOCATIONS;
  },

  async getHomeFeed(
    locationIdOrOptions?: string | { locationId?: string; simulateError?: boolean },
    options?: { simulateError?: boolean }
  ): Promise<HomeFeedPayload> {
    const locationId =
      typeof locationIdOrOptions === 'string'
        ? locationIdOrOptions
        : locationIdOrOptions?.locationId;
    const simulateError =
      typeof locationIdOrOptions === 'object'
        ? locationIdOrOptions?.simulateError
        : options?.simulateError;

    if (!shouldUseMockServices()) {
      return apiClient.get<HomeFeedPayload>('/discovery/home', {
        query: locationId ? { locationId } : undefined,
      });
    }

    await delay(140);
    if (simulateError) {
      throw new Error('Could not reach 2gather right now. Please try again.');
    }
    return {
      location: MOCK_LOCATIONS.find((l) => l.id === locationId) ?? MOCK_LOCATIONS[0],
      friends: MOCK_FRIENDS,
      friendsFreeTonight: MOCK_FRIENDS.filter((f) => f.availableTonight),
      plans: planStorage.loadAll().map(toPlanSummary),
      activePlans: planStorage.loadAll().map(toPlanSummary),
      activities: MOCK_ACTIVITIES,
      recommended: MOCK_EXPERIENCES.slice(0, 4),
      suggestedExperiences: MOCK_EXPERIENCES.slice(0, 4),
    };
  },

  async getExperiences(
    query?: ExperienceQueryParams,
    options?: { simulateError?: boolean }
  ): Promise<Experience[]> {
    if (!shouldUseMockServices()) {
      const response = await apiClient.get<PaginatedResponse<Experience> | Experience[]>(
        '/discovery/experiences',
        {
          query: query
            ? {
                q: query.q,
                platform: query.platform,
                budget: query.budget,
                timeWindow: query.timeWindow,
                neighborhood: query.neighborhood,
                page: query.page,
                pageSize: query.pageSize,
              }
            : undefined,
        }
      );
      if (Array.isArray(response)) return response;
      return response.items ?? [];
    }

    await delay(140);
    if (options?.simulateError) {
      throw new Error('Unable to load Dineout & Scenes experiences.');
    }

    if (!query) return MOCK_EXPERIENCES;

    const search = (query.q ?? '').trim().toLowerCase();
    return MOCK_EXPERIENCES.filter((item) => {
      if (query.platform && query.platform !== 'all' && item.platform !== query.platform) {
        return false;
      }
      if (query.budget === 'under500' && item.pricePerPerson >= 500) return false;
      if (query.budget === '500to800' && (item.pricePerPerson < 500 || item.pricePerPerson > 800)) {
        return false;
      }
      if (query.budget === 'over800' && item.pricePerPerson <= 800) return false;
      if (query.timeWindow && query.timeWindow !== 'all' && item.timeWindow !== query.timeWindow) {
        return false;
      }
      if (query.neighborhood && item.neighborhood !== query.neighborhood) return false;
      if (!search) return true;
      return [
        item.title,
        item.venue,
        item.neighborhood,
        item.cuisineOrGenre,
        item.category,
        item.platform,
      ]
        .join(' ')
        .toLowerCase()
        .includes(search);
    });
  },

  async getExperienceById(experienceId: string): Promise<Experience | undefined> {
    if (!shouldUseMockServices()) {
      try {
        return await apiClient.get<Experience>(
          `/discovery/experiences/${encodeURIComponent(experienceId)}`
        );
      } catch {
        return undefined;
      }
    }
    return MOCK_EXPERIENCES.find((exp) => exp.id === experienceId);
  },
};
