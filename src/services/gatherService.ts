import {
  MOCK_ACTIVITIES,
  MOCK_ANALYTICS_SUMMARY,
  MOCK_EXPERIENCES,
  MOCK_FRIENDS,
  MOCK_LOCATIONS,
} from '@/mocks';
import type {
  ActivityItem,
  AnalyticsSummary,
  CityLocation,
  Experience,
  Friend,
  PlanSummary,
} from '@/types';
import { toPlanSummary } from './planEngine';
import { planStorage } from './planStorage';

const delay = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

export interface HomeFeedPayload {
  friends: Friend[];
  plans: PlanSummary[];
  activities: ActivityItem[];
  recommended: Experience[];
}

/**
 * Service layer stubs.
 * Swap these mock implementations for real API calls during hackathon integration.
 */
export const gatherService = {
  async getLocations(): Promise<CityLocation[]> {
    return MOCK_LOCATIONS;
  },

  async getHomeFeed(options?: { simulateError?: boolean }): Promise<HomeFeedPayload> {
    await delay(140);
    if (options?.simulateError) {
      throw new Error('Could not reach 2gather right now. Please try again.');
    }
    return {
      friends: MOCK_FRIENDS,
      plans: planStorage.loadAll().map(toPlanSummary),
      activities: MOCK_ACTIVITIES,
      recommended: MOCK_EXPERIENCES.slice(0, 4),
    };
  },

  async getFriendsFreeTonight(): Promise<Friend[]> {
    return MOCK_FRIENDS;
  },

  async getExperiences(options?: { simulateError?: boolean }): Promise<Experience[]> {
    await delay(140);
    if (options?.simulateError) {
      throw new Error('Unable to load Dineout & Scenes experiences.');
    }
    return MOCK_EXPERIENCES;
  },

  async getExperienceById(experienceId: string): Promise<Experience | undefined> {
    return MOCK_EXPERIENCES.find((exp) => exp.id === experienceId);
  },

  async getActivePlans(): Promise<PlanSummary[]> {
    return planStorage.loadAll().map(toPlanSummary);
  },

  async getPlanById(planId: string): Promise<PlanSummary | undefined> {
    const plan = planStorage.getById(planId);
    return plan ? toPlanSummary(plan) : undefined;
  },

  async getAnalyticsSummary(): Promise<AnalyticsSummary> {
    return MOCK_ANALYTICS_SUMMARY;
  },
};
