import type { PrivacyPreferences } from '@/types/booking';

const STORAGE_KEY = 'gather.demo.privacy.v1';

const DEFAULT_PREFERENCES: PrivacyPreferences = {
  visibility: 'friends',
  autoExpireHours: 4,
  showActivityToFriends: true,
  allowNudges: true,
  showNearbyAvailability: true,
};

export const profilePreferencesStorage = {
  load(): PrivacyPreferences {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_PREFERENCES;
      return { ...DEFAULT_PREFERENCES, ...(JSON.parse(raw) as Partial<PrivacyPreferences>) };
    } catch {
      return DEFAULT_PREFERENCES;
    }
  },

  save(prefs: PrivacyPreferences): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota issues in demo mode
    }
  },

  reset(): PrivacyPreferences {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PREFERENCES));
    } catch {
      // Ignore storage quota issues in demo mode
    }
    return DEFAULT_PREFERENCES;
  },
};
