import { MOCK_EXPERIENCES } from '@/mocks';
import type { Experience } from '@/types';
import { apiClient, shouldUseMockServices } from './apiClient';
import { discoveryService } from './discoveryService';

const STORAGE_KEY = 'gather.demo.saved.v1';
const DEFAULT_SAVED_IDS = ['exp-indie-music', 'exp-toit', 'exp-standup'];

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

let memoryFallback: string[] | null = null;

function readIds(): string[] {
  if (!canUseStorage()) {
    if (!memoryFallback) memoryFallback = [...DEFAULT_SAVED_IDS];
    return memoryFallback;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SAVED_IDS));
      return [...DEFAULT_SAVED_IDS];
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...DEFAULT_SAVED_IDS];
    return parsed.filter((item): item is string => typeof item === 'string');
  } catch {
    return [...DEFAULT_SAVED_IDS];
  }
}

function writeIds(ids: string[]): void {
  if (!canUseStorage()) {
    memoryFallback = ids;
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    memoryFallback = ids;
  }
}

/**
 * Persists saved/bookmarked experience IDs across Landing, Explore, and Profile.
 * Keeps an optimistic local cache synced with GET/POST/DELETE /users/me/saved when live.
 */
export const savedExperiencesService = {
  getSavedIds(): string[] {
    return readIds();
  },

  async fetchSavedIds(): Promise<string[]> {
    if (!shouldUseMockServices()) {
      const response = await apiClient.get<{ ids: string[] }>('/users/me/saved');
      const ids = Array.isArray(response?.ids) ? response.ids : [];
      writeIds(ids);
      return ids;
    }
    return readIds();
  },

  isSaved(experienceId: string): boolean {
    return readIds().includes(experienceId);
  },

  toggleSaved(experienceId: string): { saved: boolean; ids: string[] } {
    const current = readIds();
    const exists = current.includes(experienceId);
    const next = exists
      ? current.filter((id) => id !== experienceId)
      : [experienceId, ...current];
    writeIds(next);

    if (!shouldUseMockServices()) {
      const promise = exists
        ? apiClient.delete<{ ids: string[] }>(
            `/users/me/saved/${encodeURIComponent(experienceId)}`
          )
        : apiClient.post<{ ids: string[] }>('/users/me/saved', { experienceId });
      void promise
        .then((res) => {
          if (Array.isArray(res?.ids)) writeIds(res.ids);
        })
        .catch(() => {
          // Retain local state if offline
        });
    }

    return { saved: !exists, ids: next };
  },

  async toggleSavedAsync(experienceId: string): Promise<{ saved: boolean; ids: string[] }> {
    const current = readIds();
    const exists = current.includes(experienceId);

    if (!shouldUseMockServices()) {
      const res = exists
        ? await apiClient.delete<{ saved: boolean; ids: string[] }>(
            `/users/me/saved/${encodeURIComponent(experienceId)}`
          )
        : await apiClient.post<{ saved: boolean; ids: string[] }>('/users/me/saved', {
            experienceId,
          });
      const ids = Array.isArray(res?.ids) ? res.ids : current;
      writeIds(ids);
      return { saved: !exists, ids };
    }

    return this.toggleSaved(experienceId);
  },

  async getSavedExperiences(): Promise<Experience[]> {
    if (!shouldUseMockServices()) {
      const [ids, catalog] = await Promise.all([
        this.fetchSavedIds(),
        discoveryService.getExperiences({ pageSize: 100 }),
      ]);
      const idSet = new Set(ids);
      return catalog.filter((exp) => idSet.has(exp.id));
    }

    const ids = new Set(readIds());
    return MOCK_EXPERIENCES.filter((exp) => ids.has(exp.id));
  },

  resetSaved(): string[] {
    writeIds([...DEFAULT_SAVED_IDS]);
    return [...DEFAULT_SAVED_IDS];
  },
};
